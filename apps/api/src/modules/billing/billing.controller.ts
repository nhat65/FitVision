import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { BillingService } from './billing.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Controller('billing')
export class BillingController {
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

  // PayPal redirect về đây kèm `token` (orderId) và `PayerID`
  @Get('paypal/capture')
  async captureOrder(
    @Query('token') orderId: string,
    @Query('accountId') accountId: string,
    @Query('endDate') endDate: string | undefined,
    @Res() response: Response,
  ): Promise<void> {
    if (!accountId) {
      throw new BadRequestException('Missing accountId');
    }

    const result = await this.billingService.capturePayment(
      orderId,
      accountId,
      endDate ? new Date(endDate) : undefined,
    );

    // Thanh toán cho chương trình → quay về trang chương trình kèm cờ thành công
    const courseId = result.data?.courseId;
    if (courseId) {
      const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3000';
      response.redirect(
        302,
        `${frontendUrl}/workouts/${courseId}?payment=success`,
      );
      return;
    }

    // Các đơn khác (AI Monitoring thuần) giữ nguyên phản hồi JSON
    response.json(result);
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
