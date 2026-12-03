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
import { Repository } from 'typeorm';
import {
  PaymentMethod,
  PaymentStatus,
  PaymentType,
  SubscriptionStatus,
} from '@/common/enums';
import { Payment } from '@/entities/payment.entity';
import { Subscription } from '@/entities/subscription.entity';
import { EnrollmentsService } from '@/modules/enrollments/enrollments.service';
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
    private readonly enrollmentsService: EnrollmentsService,
  ) {}

  /* ------------------------------ Subscription ----------------------------- */

  async getSubscription(accountId: string) {
    const subscription = await this.subscriptionRepository.findOne({
      where: { accountId },
      relations: { payment: true },
      order: { createdAt: 'DESC' },
    });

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

    const now = new Date();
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
    const subscription = await this.subscriptionRepository.findOne({
      where: { accountId },
      order: { createdAt: 'DESC' },
    });
    if (!subscription) {
      return false;
    }

    const isExpired =
      subscription.endDate && new Date(subscription.endDate) < new Date();
    return (
      subscription.isActive &&
      subscription.status === SubscriptionStatus.ACTIVE &&
      !isExpired
    );
  }

  /* -------------------------------- PayPal -------------------------------- */

  async startTrial(accountId: string) {
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 7);

    const payment = await this.paymentRepository.save({
      accountId,
      amount: 0,
      currency: 'USD',
      status: PaymentStatus.COMPLETED,
      paymentMethod: PaymentMethod.OTHER,
      paymentType: PaymentType.AI_MONITORING,
      description: 'AI Monitoring Trial (7 days)',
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
    const amount = dto.amount ?? 0;
    const currency = dto.currency ?? 'USD';
    const endDate = dto.endDate ? new Date(dto.endDate) : undefined;
    const courseId = dto.courseId;

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Payment amount must be greater than 0');
    }

    if (paymentType === PaymentType.COURSE && !courseId) {
      throw new BadRequestException('courseId is required for course payments');
    }

    const accessToken = await this.getAccessToken();
    const itemTotal = amount.toFixed(2);

    const itemNames: Record<PaymentType, string> = {
      [PaymentType.AI_MONITORING]: 'AI Monitoring Subscription',
      [PaymentType.COURSE]: 'Course',
      [PaymentType.SUBSCRIPTION]: 'Subscription',
      [PaymentType.OTHER]: 'Item',
    };
    const itemDescriptions: Record<PaymentType, string> = {
      [PaymentType.AI_MONITORING]: 'AI Monitoring Subscription - FitVision',
      [PaymentType.COURSE]: `Course Purchase (ID: ${courseId}) - FitVision`,
      [PaymentType.SUBSCRIPTION]: 'Subscription - FitVision',
      [PaymentType.OTHER]: 'Purchase - FitVision',
    };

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
        cancel_url: `${process.env.FRONTEND_URL}/payment-cancelled`,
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

    const payment = await this.paymentRepository.save({
      accountId,
      amount: Number(itemTotal),
      currency,
      paypalOrderId: response.data.id,
      status: PaymentStatus.PENDING,
      paymentMethod: PaymentMethod.PAYPAL,
      paymentType,
      description: itemDescriptions[paymentType],
      relatedId: courseId ?? null,
      metadata: courseId ? { courseId } : null,
    });

    if (paymentType === PaymentType.AI_MONITORING) {
      const subscription = await this.subscriptionRepository.save({
        accountId,
        paymentId: payment.id,
        status: SubscriptionStatus.PENDING,
        endDate: endDate ?? null,
        isActive: false,
      });

      return {
        status: true,
        approveUrl: approveLink?.href,
        paymentId: payment.id,
        subscriptionId: subscription.id,
        paymentType,
        message: 'AI Monitoring order created. Please approve payment.',
      };
    }

    return {
      status: true,
      approveUrl: approveLink?.href,
      paymentId: payment.id,
      paymentType,
      courseId,
      message: `${paymentType} order created. Please approve payment.`,
    };
  }

  async capturePayment(orderId: string, accountId: string, endDate?: Date) {
    if (!orderId) {
      throw new BadRequestException('Missing PayPal order id');
    }

    const accessToken = await this.getAccessToken();
    const response = await firstValueFrom(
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

    const payment = await this.paymentRepository.findOne({
      where: { paypalOrderId: orderId, accountId },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    await this.paymentRepository.update(payment.id, {
      status: PaymentStatus.COMPLETED,
      paypalCaptureId: response.data.id,
    });

    if (payment.paymentType === PaymentType.AI_MONITORING) {
      // Gói nhiều tháng đã lưu endDate lúc tạo order; giữ đúng số tháng đã mua
      // thay vì luôn cộng 1 tháng khi capture.
      const pendingSubscription = await this.subscriptionRepository.findOne({
        where: { paymentId: payment.id },
      });
      const finalEndDate =
        endDate ?? pendingSubscription?.endDate ?? this.addMonth(new Date());
      await this.subscriptionRepository.update(
        { paymentId: payment.id },
        {
          status: SubscriptionStatus.ACTIVE,
          startDate: new Date(),
          endDate: finalEndDate,
          isActive: true,
        },
      );

      this.logger.log(
        `AI Monitoring subscription activated for account ${accountId}`,
      );
    }

    // COURSE (hoặc AI Monitoring mua kèm chương trình): tự tạo enrollment
    if (payment.relatedId) {
      try {
        await this.enrollmentsService.enroll(
          { planId: payment.relatedId },
          accountId,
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

  private addMonth(date: Date) {
    const result = new Date(date);
    result.setMonth(result.getMonth() + 1);
    return result;
  }
}
