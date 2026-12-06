import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { firstValueFrom } from 'rxjs';
import { MoreThan, Repository } from 'typeorm';
import {
  PaymentMethod,
  PaymentStatus,
  PaymentType,
  SubscriptionStatus,
} from '@/common/enums';
import { Account } from '@/entities/account.entity';
import { Payment } from '@/entities/payment.entity';
import { Subscription } from '@/entities/subscription.entity';
import { UserProfile } from '@/entities/user-profile.entity';
import { WorkoutPlan } from '@/entities/workout-plan.entity';
import { AiPlansService } from '@/modules/ai-plans/ai-plans.service';
import { EnrollmentsService } from '@/modules/enrollments/enrollments.service';
import { MailsService } from '@/modules/mail/mails.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class BillingService {
  private readonly baseUrl =
    process.env.PAYPAL_BASE_URL ?? 'https://api-m.sandbox.paypal.com';
  private readonly clientId = process.env.PAYPAL_CLIENT_ID ?? '';
  private readonly clientSecret = process.env.PAYPAL_SECRET ?? '';
  private readonly logger = new Logger(BillingService.name);

  constructor(
    private readonly httpService: HttpService,
    @InjectRepository(Subscription)
    private readonly subscriptionRepository: Repository<Subscription>,
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @InjectRepository(WorkoutPlan)
    private readonly workoutPlanRepository: Repository<WorkoutPlan>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @InjectRepository(UserProfile)
    private readonly userProfileRepository: Repository<UserProfile>,
    private readonly enrollmentsService: EnrollmentsService,
    private readonly aiPlansService: AiPlansService,
    private readonly mailsService: MailsService,
  ) {}

  /* ------------------------------ Subscription ----------------------------- */

  /**
   * Gói đang dùng = subscription active còn hạn xa nhất.
   * Tránh trường hợp một order pending (chưa trả tiền) che mất gói đang có.
   */
  private findActiveSubscription(accountId: string) {
    return this.subscriptionRepository.findOne({
      where: {
        accountId,
        isActive: true,
        status: SubscriptionStatus.ACTIVE,
        endDate: MoreThan(new Date()),
      },
      order: { endDate: 'DESC' },
    });
  }

  async getSubscription(accountId: string) {
    const now = new Date();
    const activeSubscription = await this.subscriptionRepository.findOne({
      where: {
        accountId,
        isActive: true,
        status: SubscriptionStatus.ACTIVE,
        endDate: MoreThan(now),
      },
      relations: { payment: true },
      order: { endDate: 'DESC' },
    });

    const subscription =
      activeSubscription ??
      (await this.subscriptionRepository.findOne({
        where: { accountId },
        relations: { payment: true },
        order: { createdAt: 'DESC' },
      }));

    if (!subscription) {
      return {
        status: true,
        message: 'No AI monitoring subscription found',
        data: {
          hasSubscription: false,
          isActive: false,
          isValid: false,
          isExpired: false,
          remainingDays: 0,
          subscriptionDetails: null,
        },
      };
    }

    const endDate = subscription.endDate;
    const isExpired = Boolean(endDate && new Date(endDate) < now);
    const remainingDays = endDate
      ? Math.ceil((new Date(endDate).getTime() - now.getTime()) / 86_400_000)
      : 0;
    const isValid =
      subscription.isActive &&
      subscription.status === SubscriptionStatus.ACTIVE &&
      !isExpired;

    return {
      status: true,
      message: isValid
        ? 'AI monitoring subscription is active'
        : 'AI monitoring subscription is not active',
      data: {
        hasSubscription: true,
        isActive: isValid,
        isValid,
        isExpired,
        remainingDays: Math.max(0, remainingDays),
        subscriptionStatus: subscription.status,
        startDate: subscription.startDate,
        endDate: subscription.endDate,
        subscriptionId: subscription.id,
        subscriptionDetails: subscription.payment
          ? {
              currency: subscription.payment.currency,
              amount: subscription.payment.amount,
              paymentId: subscription.payment.id,
              paymentStatus: subscription.payment.status,
            }
          : null,
      },
    };
  }

  async getSubscriptionHistory(accountId: string) {
    const subscriptions = await this.subscriptionRepository.find({
      where: { accountId },
      relations: { payment: true },
      order: { createdAt: 'DESC' },
    });

    const now = new Date();
    const data = subscriptions.map((subscription) => {
      const isExpired = Boolean(
        subscription.endDate && new Date(subscription.endDate) < now,
      );
      const remainingDays = subscription.endDate
        ? Math.ceil(
            (new Date(subscription.endDate).getTime() - now.getTime()) /
              86_400_000,
          )
        : 0;

      return {
        id: subscription.id,
        status: subscription.status,
        startDate: subscription.startDate,
        endDate: subscription.endDate,
        isActive: subscription.isActive,
        isExpired,
        remainingDays: Math.max(0, remainingDays),
        payment: subscription.payment
          ? {
              id: subscription.payment.id,
              amount: subscription.payment.amount,
              currency: subscription.payment.currency,
              paymentStatus: subscription.payment.status,
              paymentMethod: subscription.payment.paymentMethod,
            }
          : null,
        createdAt: subscription.createdAt,
        updatedAt: subscription.updatedAt,
      };
    });

    return {
      status: true,
      message: data.length
        ? 'Get subscription history successfully'
        : 'No subscription history found',
      data,
    };
  }

  /** Chỉ trả về true/false, dùng cho guard/kiểm tra nhanh ở FE. */
  async hasValidSubscription(accountId: string): Promise<boolean> {
    const activeSubscription = await this.findActiveSubscription(accountId);
    return Boolean(activeSubscription);
  }

  /* -------------------------------- PayPal -------------------------------- */

  async startTrial(accountId: string) {
    // Mỗi tài khoản chỉ được dùng thử AI Monitoring một lần duy nhất.
    const usedTrial = await this.paymentRepository
      .createQueryBuilder('payment')
      .where('payment.accountId = :accountId', { accountId })
      .andWhere("payment.metadata ->> 'trial' = 'true'")
      .getExists();
    if (usedTrial) {
      throw new ConflictException({
        message: 'AI Monitoring trial has already been used',
        code: 'TRIAL_ALREADY_USED',
      });
    }

    const startDate = new Date();
    const activeSubscription = await this.findActiveSubscription(accountId);

    // Cộng dồn từ gói còn hạn xa nhất để dùng thử không rút ngắn gói đang có.
    const baseDate =
      activeSubscription?.endDate &&
      new Date(activeSubscription.endDate) > startDate
        ? new Date(activeSubscription.endDate)
        : startDate;
    const endDate = new Date(baseDate);
    endDate.setDate(endDate.getDate() + 7);

    const payment = await this.paymentRepository.save({
      accountId,
      amount: 0,
      currency: 'USD',
      status: PaymentStatus.COMPLETED,
      paymentMethod: PaymentMethod.OTHER,
      paymentType: PaymentType.AI_MONITORING,
      description: 'AI Monitoring Trial (7 days)',
      metadata: { trial: true, durationDays: 7 },
    });

    const subscription = await this.subscriptionRepository.save({
      accountId,
      paymentId: payment.id,
      status: SubscriptionStatus.ACTIVE,
      startDate,
      endDate,
      isActive: true,
    });

    this.logger.log(`Trial activated for account ${accountId} (7 days)`);

    return {
      status: true,
      message: 'Trial activated successfully for 7 days',
      subscriptionId: subscription.id,
      paymentId: payment.id,
      endDate,
      isTrial: true,
    };
  }

  async createOrder(accountId: string, dto: CreateOrderDto) {
    const paymentType = dto.paymentType ?? PaymentType.AI_MONITORING;
    const currency = dto.currency ?? 'USD';

    // Server tự tra DB để lấy giá + thời hạn; không tin amount/endDate từ client.
    const resolved = await this.resolveOrder(paymentType, dto);

    const accessToken = await this.getAccessToken();
    const itemTotal = resolved.amount.toFixed(2);

    const itemNames: Record<PaymentType, string> = {
      [PaymentType.AI_MONITORING]: 'AI Monitoring Subscription',
      [PaymentType.COURSE]: 'Course',
      [PaymentType.SUBSCRIPTION]: 'Subscription',
      [PaymentType.OTHER]: 'Item',
    };
    const itemDescriptions: Record<PaymentType, string> = {
      [PaymentType.AI_MONITORING]: resolved.courseId
        ? `AI Monitoring + Course (ID: ${resolved.courseId}) - FitVision`
        : `AI Monitoring Subscription${resolved.planCode ? ` (${resolved.planCode})` : ''} - FitVision`,
      [PaymentType.COURSE]: `Course Purchase (ID: ${resolved.courseId}) - FitVision`,
      [PaymentType.SUBSCRIPTION]: 'Subscription - FitVision',
      [PaymentType.OTHER]: 'Purchase - FitVision',
    };

    const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3000';

    const orderPayload = {
      intent: 'CAPTURE',
      purchase_units: [
        {
          amount: {
            currency_code: currency,
            value: itemTotal,
            breakdown: {
              item_total: { currency_code: currency, value: itemTotal },
            },
          },
          items: [
            {
              name: itemNames[paymentType],
              description: itemDescriptions[paymentType],
              quantity: '1',
              unit_amount: { currency_code: currency, value: itemTotal },
              category: 'DIGITAL_GOODS',
            },
          ],
        },
      ],
      application_context: {
        brand_name: 'FitVision',
        return_url: `${process.env.BASE_URL}/api/billing/paypal/capture?accountId=${accountId}`,
        cancel_url: `${frontendUrl}/payment-cancelled?reason=cancelled`,
        shipping_preference: 'NO_SHIPPING',
        user_action: 'PAY_NOW',
      },
    };

    const response = await firstValueFrom(
      this.httpService.post(`${this.baseUrl}/v2/checkout/orders`, orderPayload, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
      }),
    );

    const approveLink = response.data.links?.find(
      (link: { rel: string; href: string }) => link.rel === 'approve',
    );

    const metadata: Record<string, any> = {};
    if (resolved.courseId) metadata.courseId = resolved.courseId;
    if (resolved.planCode) metadata.planCode = resolved.planCode;
    if (resolved.durationMonths > 0) {
      metadata.durationMonths = resolved.durationMonths;
    }

    const payment = await this.paymentRepository.save({
      accountId,
      amount: Number(itemTotal),
      currency,
      paypalOrderId: response.data.id,
      status: PaymentStatus.PENDING,
      paymentMethod: PaymentMethod.PAYPAL,
      paymentType,
      description: itemDescriptions[paymentType],
      relatedId: resolved.courseId,
      metadata: Object.keys(metadata).length ? metadata : null,
    });

    if (paymentType === PaymentType.AI_MONITORING) {
      const subscription = await this.subscriptionRepository.save({
        accountId,
        paymentId: payment.id,
        status: SubscriptionStatus.PENDING,
        endDate: null,
        isActive: false,
      });

      return {
        status: true,
        approveUrl: approveLink?.href,
        paymentId: payment.id,
        subscriptionId: subscription.id,
        paymentType,
        amount: Number(itemTotal),
        durationMonths: resolved.durationMonths,
        message: 'AI Monitoring order created. Please approve payment.',
      };
    }

    return {
      status: true,
      approveUrl: approveLink?.href,
      paymentId: payment.id,
      paymentType,
      courseId: resolved.courseId,
      amount: Number(itemTotal),
      message: `${paymentType} order created. Please approve payment.`,
    };
  }

  async capturePayment(orderId: string, accountId: string) {
    if (!orderId) {
      throw new BadRequestException('Missing PayPal order id');
    }

    const payment = await this.paymentRepository.findOne({
      where: { paypalOrderId: orderId, accountId },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    // Capture idempotent: PayPal đã capture trước đó thì không gọi lại.
    if (payment.status === PaymentStatus.COMPLETED) {
      return this.buildCaptureResult(payment);
    }

    const accessToken = await this.getAccessToken();

    let captureData: any;
    try {
      const captureResponse = await firstValueFrom(
        this.httpService.post(
          `${this.baseUrl}/v2/checkout/orders/${orderId}/capture`,
          {},
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );
      captureData = captureResponse.data;
    } catch (error: any) {
      const issue = error?.response?.data?.details?.[0]?.issue;
      if (issue !== 'ORDER_ALREADY_CAPTURED') {
        throw error;
      }

      // Lần capture trước đã thành công nhưng DB chưa kịp cập nhật.
      const orderResponse = await firstValueFrom(
        this.httpService.get(
          `${this.baseUrl}/v2/checkout/orders/${orderId}`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          },
        ),
      );
      captureData = orderResponse.data;
    }

    const paypalCaptureId =
      captureData?.purchase_units?.[0]?.payments?.captures?.[0]?.id ??
      captureData?.id ??
      null;

    await this.paymentRepository.update(payment.id, {
      status: PaymentStatus.COMPLETED,
      paypalCaptureId,
    });

    await this.fulfillPayment(payment, accountId);

    return this.buildCaptureResult(payment);
  }

  /**
   * Kích hoạt quyền lợi sau khi thanh toán chắc chắn thành công.
   * Dùng chung cho capture qua redirect và PayPal webhook.
   */
  private async fulfillPayment(payment: Payment, accountId: string) {
    if (payment.paymentType === PaymentType.AI_MONITORING) {
      const durationMonths =
        Number(payment.metadata?.durationMonths) > 0
          ? Number(payment.metadata?.durationMonths)
          : 1;

      const now = new Date();
      const activeSubscription = await this.findActiveSubscription(accountId);
      const baseDate =
        activeSubscription?.endDate &&
        new Date(activeSubscription.endDate) > now
          ? new Date(activeSubscription.endDate)
          : now;
      const finalEndDate = this.addMonths(baseDate, durationMonths);

      await this.subscriptionRepository.update(
        { paymentId: payment.id },
        {
          status: SubscriptionStatus.ACTIVE,
          startDate: now,
          endDate: finalEndDate,
          isActive: true,
        },
      );

      this.logger.log(
        `AI Monitoring subscription activated for account ${accountId} (${durationMonths} month(s), until ${finalEndDate.toISOString()})`,
      );

      await this.sendPurchaseConfirmationEmail(
        accountId,
        finalEndDate,
        Number(payment.amount),
      );
    }

    // COURSE (hoặc AI Monitoring mua kèm chương trình): tự tạo enrollment
    if (payment.relatedId) {
      try {
        await this.enrollmentsService.enroll(
          { planId: payment.relatedId },
          accountId,
          { paid: true },
        );
        this.logger.log(
          `Enrollment created for account ${accountId} in plan ${payment.relatedId}`,
        );
      } catch (error) {
        if (error instanceof ConflictException) {
          this.logger.log(
            `Account ${accountId} already enrolled in plan ${payment.relatedId}`,
          );
        } else {
          this.logger.error(
            `Failed to enroll account ${accountId} in plan ${payment.relatedId}: ${error.message}`,
            error.stack,
          );
        }
      }
    }
  }

  private async sendPurchaseConfirmationEmail(
    accountId: string,
    expiryDate: Date,
    amount: number,
  ) {
    try {
      const account = await this.accountRepository.findOne({
        where: { id: accountId },
        select: ['id', 'email'],
      });
      if (!account) return;

      const profile = await this.userProfileRepository.findOne({
        where: { accountId },
        select: ['fullName'],
      });

      await this.mailsService.sendAiMonitoringPurchaseSuccessEmail({
        email: account.email,
        fullName: profile?.fullName || account.email,
        expiryDate,
        amount,
      });
    } catch (error) {
      // Lỗi gửi mail không được làm hỏng giao dịch đã thanh toán.
      this.logger.error(
        `Failed to send purchase confirmation email: ${error.message}`,
        error.stack,
      );
    }
  }

  /* ------------------------------ PayPal webhook --------------------------- */

  /**
   * Xử lý webhook PayPal. Xác thực chữ ký với PayPal trước khi tin dữ liệu,
   * sau đó kích hoạt quyền lợi idempotent (nếu redirect capture chưa chạy).
   */
  async handlePaypalWebhook(headers: Record<string, any>, body: any) {
    const webhookId = process.env.PAYPAL_WEBHOOK_ID;
    if (!webhookId) {
      throw new BadRequestException('PayPal webhook is not configured');
    }

    const verified = await this.verifyWebhookSignature(webhookId, headers, body);
    if (!verified) {
      throw new BadRequestException('Invalid PayPal webhook signature');
    }

    const eventType = body?.event_type;
    if (eventType === 'PAYMENT.CAPTURE.COMPLETED') {
      await this.handleCaptureCompleted(body?.resource);
    } else if (eventType === 'PAYMENT.CAPTURE.DENIED') {
      await this.markPaymentStatus(body?.resource, PaymentStatus.FAILED);
    } else if (eventType === 'PAYMENT.CAPTURE.REFUNDED') {
      await this.markPaymentStatus(body?.resource, PaymentStatus.REFUNDED);
    }

    return { status: true };
  }

  private async verifyWebhookSignature(
    webhookId: string,
    headers: Record<string, any>,
    body: any,
  ): Promise<boolean> {
    try {
      const accessToken = await this.getAccessToken();
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.baseUrl}/v1/notifications/verify-webhook-signature`,
          {
            auth_algo: headers['paypal-auth-algo'],
            cert_url: headers['paypal-cert-url'],
            transmission_id: headers['paypal-transmission-id'],
            transmission_sig: headers['paypal-transmission-sig'],
            transmission_time: headers['paypal-transmission-time'],
            webhook_id: webhookId,
            webhook_event: body,
          },
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );
      return response.data?.verification_status === 'SUCCESS';
    } catch (error) {
      this.logger.error(
        `PayPal webhook verification failed: ${error.message}`,
        error.stack,
      );
      return false;
    }
  }

  private async handleCaptureCompleted(resource: any) {
    const orderId =
      resource?.supplementary_data?.related_ids?.order_id ??
      resource?.custom_id ??
      null;
    if (!orderId) {
      this.logger.warn('PayPal webhook capture missing order id');
      return;
    }

    const payment = await this.paymentRepository.findOne({
      where: { paypalOrderId: orderId },
    });
    if (!payment) {
      this.logger.warn(`PayPal webhook: payment not found for order ${orderId}`);
      return;
    }

    // Capture qua redirect có thể đã xử lý xong → bỏ qua.
    if (payment.status === PaymentStatus.COMPLETED) {
      return;
    }

    await this.paymentRepository.update(payment.id, {
      status: PaymentStatus.COMPLETED,
      paypalCaptureId: resource?.id ?? payment.paypalCaptureId ?? null,
    });

    await this.fulfillPayment(payment, payment.accountId);
  }

  private async markPaymentStatus(resource: any, status: PaymentStatus) {
    const orderId =
      resource?.supplementary_data?.related_ids?.order_id ?? null;
    if (!orderId) return;

    const payment = await this.paymentRepository.findOne({
      where: { paypalOrderId: orderId },
    });
    if (!payment || payment.status === PaymentStatus.COMPLETED) return;

    await this.paymentRepository.update(payment.id, { status });
  }

  private buildCaptureResult(payment: Payment) {
    return {
      status: true,
      message: `Payment completed successfully for ${payment.paymentType}`,
      data: {
        paymentId: payment.id,
        paymentType: payment.paymentType,
        courseId: payment.relatedId,
      },
    };
  }

  /**
   * Tra DB để quyết định số tiền và số tháng AI.
   * - AI lẻ: planCode → ai_plans (giá + duration_months).
   * - Chương trình: courseId → workout_plans.price.
   * - Chương trình + AI: giá chương trình + phí AI của chương trình
   *   (fallback giá gói monthly trong ai_plans), tặng 1 tháng AI.
   */
  private async resolveOrder(
    paymentType: PaymentType,
    dto: CreateOrderDto,
  ): Promise<{
    amount: number;
    durationMonths: number;
    planCode: string | null;
    courseId: string | null;
  }> {
    if (paymentType === PaymentType.AI_MONITORING) {
      if (dto.courseId) {
        const workoutPlan = await this.getWorkoutPlan(dto.courseId);
        const programPrice = Number(workoutPlan.price ?? 0);
        if (!Number.isFinite(programPrice) || programPrice <= 0) {
          throw new BadRequestException(
            'Program does not require a purchase payment',
          );
        }

        const monthlyPlan = await this.aiPlansService.findActiveByCode('monthly');
        const aiFee =
          Number(workoutPlan.aiMonitoringFee) ||
          Number(monthlyPlan?.totalPrice ?? 0);

        if (!Number.isFinite(aiFee) || aiFee <= 0) {
          throw new BadRequestException(
            'AI monitoring price is not configured',
          );
        }

        return {
          amount: programPrice + aiFee,
          durationMonths: 1,
          planCode: monthlyPlan?.code ?? null,
          courseId: dto.courseId,
        };
      }

      if (!dto.planCode) {
        throw new BadRequestException(
          'planCode is required for AI monitoring payments',
        );
      }

      const plan = await this.aiPlansService.findActiveByCode(dto.planCode);
      if (!plan) {
        throw new NotFoundException('AI plan not found or inactive');
      }

      const amount = Number(plan.totalPrice);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new BadRequestException('AI plan price is invalid');
      }
      if (!Number.isInteger(plan.durationMonths) || plan.durationMonths <= 0) {
        throw new BadRequestException('AI plan duration is invalid');
      }

      return {
        amount,
        durationMonths: plan.durationMonths,
        planCode: plan.code,
        courseId: null,
      };
    }

    if (paymentType === PaymentType.COURSE) {
      if (!dto.courseId) {
        throw new BadRequestException(
          'courseId is required for course payments',
        );
      }

      const workoutPlan = await this.getWorkoutPlan(dto.courseId);
      const amount = Number(workoutPlan.price ?? 0);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new BadRequestException(
          'Program is free; no payment is required',
        );
      }

      return {
        amount,
        durationMonths: 0,
        planCode: null,
        courseId: dto.courseId,
      };
    }

    // SUBSCRIPTION / OTHER: chưa có nguồn giá trong DB, giữ amount từ client.
    const amount = Number(dto.amount ?? 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Payment amount must be greater than 0');
    }

    return {
      amount,
      durationMonths: 0,
      planCode: null,
      courseId: dto.courseId ?? null,
    };
  }

  private async getWorkoutPlan(id: string) {
    const plan = await this.workoutPlanRepository.findOne({ where: { id } });
    if (!plan) {
      throw new NotFoundException('Program not found');
    }
    return plan;
  }

  private async getAccessToken() {
    try {
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.baseUrl}/v1/oauth2/token`,
          'grant_type=client_credentials',
          {
            auth: { username: this.clientId, password: this.clientSecret },
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
          },
        ),
      );
      return response.data.access_token;
    } catch (error) {
      this.logger.error('Failed to get PayPal access token', {
        error: error.response?.data || error.message,
      });
      throw new BadRequestException('PayPal authentication failed');
    }
  }

  /** Cộng tháng, giữ ngày gốc nhưng không tràn sang tháng sau (31/01 + 1 = 28/02). */
  private addMonths(date: Date, months: number) {
    const result = new Date(date);
    const day = result.getDate();
    result.setDate(1);
    result.setMonth(result.getMonth() + months);
    const daysInMonth = new Date(
      result.getFullYear(),
      result.getMonth() + 1,
      0,
    ).getDate();
    result.setDate(Math.min(day, daysInMonth));
    return result;
  }
}
