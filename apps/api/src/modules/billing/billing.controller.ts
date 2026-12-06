import {
  Body,
  Controller,
  Get,
  Headers,
  Logger,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { BillingService } from './billing.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Controller('billing')
export class BillingController {
  private readonly logger = new Logger(BillingController.name);

  constructor(private readonly billingService: BillingService) {}

  @Post('paypal/trial')
  @UseGuards(JwtAuthGuard)
  async startTrial(@Req() request: Request) {
    return this.billingService.startTrial(request['user'].id);
  }

  @Post('paypal/orders')
  @UseGuards(JwtAuthGuard)
  async createOrder(@Body() body: CreateOrderDto, @Req() request: Request) {
    return this.billingService.createOrder(request['user'].id, body);
  }

  // PayPal gọi endpoint này khi có sự kiện thanh toán (server-to-server).
  // Không dùng JWT; bảo vệ bằng chữ ký webhook PayPal. Bỏ rate limit để
  // không chặn các lần PayPal retry.
  @Post('paypal/webhook')
  @SkipThrottle()
  async paypalWebhook(
    @Headers() headers: Record<string, any>,
    @Body() body: any,
  ) {
    return this.billingService.handlePaypalWebhook(headers, body);
  }

  // PayPal redirect về đây kèm `token` (orderId) và `PayerID`
  @Get('paypal/capture')
  async captureOrder(
    @Query('token') orderId: string,
    @Query('accountId') accountId: string,
    @Res() response: Response,
  ): Promise<void> {
    const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3000';
    const redirectToCancelled = (reason: string) => {
      response.redirect(
        302,
        `${frontendUrl}/payment-cancelled?failed=1&reason=${encodeURIComponent(reason)}`,
      );
    };

    if (!accountId || !orderId) {
      redirectToCancelled('invalid');
      return;
    }

    let result: Awaited<ReturnType<BillingService['capturePayment']>>;
    try {
      result = await this.billingService.capturePayment(orderId, accountId);
    } catch (error: any) {
      // Không trả JSON 500 thô ra trình duyệt; đưa người dùng về trang lỗi.
      this.logger.error(
        `PayPal capture failed for order ${orderId}: ${error?.message}`,
        error?.stack,
      );
      redirectToCancelled(this.getFailureReason(error));
      return;
    }

    // Thanh toán cho chương trình → quay về trang chương trình kèm cờ thành công
    const courseId = result.data?.courseId;
    if (courseId) {
      response.redirect(
        302,
        `${frontendUrl}/workouts/${courseId}?payment=success`,
      );
      return;
    }

    // Các đơn khác (AI Monitoring thuần) giữ nguyên phản hồi JSON
    response.json(result);
  }

  private getFailureReason(error: any): string {
    const issue = error?.response?.data?.details?.[0]?.issue;
    if (issue === 'INSTRUMENT_DECLINED') return 'declined';
    if (issue === 'ORDER_ALREADY_CAPTURED') return 'already_captured';
    if (error?.status === 404) return 'not_found';
    return 'failed';
  }

  @Get('subscription')
  @UseGuards(JwtAuthGuard)
  async getSubscription(@Req() request: Request) {
    return this.billingService.getSubscription(request['user'].id);
  }

  @Get('subscription/history')
  @UseGuards(JwtAuthGuard)
  async getSubscriptionHistory(@Req() request: Request) {
    return this.billingService.getSubscriptionHistory(request['user'].id);
  }

  @Get('subscription/validity')
  @UseGuards(JwtAuthGuard)
  async getValidity(@Req() request: Request) {
    const isValid = await this.billingService.hasValidSubscription(
      request['user'].id,
    );
    return {
      status: true,
      message: isValid
        ? 'Subscription is valid'
        : 'Subscription is expired or not found',
      data: { isValid },
    };
  }
}
