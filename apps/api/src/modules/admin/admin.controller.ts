import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { AccountRole } from '@/common/enums';
import { Roles } from '@/common/decorators/role.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/role.guard';
import {
  AdminEnrollmentQueryDto,
  AdminPaymentQueryDto,
  AdminSubscriptionQueryDto,
  AnalyticsRangeQueryDto,
  CreateAdminEnrollmentDto,
  RefundPaymentDto,
  UpdateAdminEnrollmentDto,
  UpdateAdminSubscriptionDto,
} from './dto/admin-manage.dto';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  async getDashboardStats() {
    return this.adminService.getDashboardStats();
  }

  @Get('attention')
  @Roles(AccountRole.ADMIN)
  async getDashboardAttention() {
    return this.adminService.getAttention();
  }

  @Get('activity')
  async getActivityTrend(@Query('days') days = 14) {
    const parsed = Number(days);
    const safeDays = Number.isFinite(parsed)
      ? Math.min(Math.max(Math.trunc(parsed), 7), 90)
      : 14;

    return this.adminService.getActivityTrend(safeDays);
  }

  @Get('analytics')
  getDashboard(
    @Query('activityLimit') activityLimit = 10,
    @Query('programLimit') programLimit = 10,
    @Query('exerciseLimit') exerciseLimit = 10,
  ) {
    return this.adminService.getAdminDashboard(
      Number(activityLimit) || 10,
      Number(programLimit) || 10,
      Number(exerciseLimit) || 10,
    );
  }

  /* ----------------------------- Enrollments ----------------------------- */

  @Get('enrollments')
  listEnrollments(@Query() query: AdminEnrollmentQueryDto) {
    return this.adminService.listEnrollments(query);
  }

  @Post('enrollments')
  createEnrollment(
    @Body() body: CreateAdminEnrollmentDto,
    @Req() request: Request,
  ) {
    return this.adminService.createEnrollment(body, request['user'].id);
  }

  @Patch('enrollments/:id')
  updateEnrollment(
    @Param('id') id: string,
    @Body() body: UpdateAdminEnrollmentDto,
    @Req() request: Request,
  ) {
    return this.adminService.updateEnrollment(id, body, request['user'].id);
  }

  @Delete('enrollments/:id')
  deleteEnrollment(@Param('id') id: string) {
    return this.adminService.deleteEnrollment(id);
  }

  /* ------------------------------- Payments ------------------------------ */

  @Get('payments')
  listPayments(@Query() query: AdminPaymentQueryDto) {
    return this.adminService.listPayments(query);
  }

  @Post('payments/:id/refund')
  refundPayment(
    @Param('id') id: string,
    @Body() body: RefundPaymentDto,
    @Req() request: Request,
  ) {
    return this.adminService.refundPayment(id, body, request['user'].id);
  }

  /* ----------------------------- Subscriptions --------------------------- */

  @Get('subscriptions')
  listSubscriptions(@Query() query: AdminSubscriptionQueryDto) {
    return this.adminService.listSubscriptions(query);
  }

  @Patch('subscriptions/:id')
  updateSubscription(
    @Param('id') id: string,
    @Body() body: UpdateAdminSubscriptionDto,
  ) {
    return this.adminService.updateSubscription(id, body);
  }

  /* ------------------------------- Analytics ----------------------------- */

  @Get('analytics/summary')
  analyticsSummary(@Query() query: AnalyticsRangeQueryDto) {
    return this.adminService.analyticsSummary(query);
  }

  @Get('analytics/revenue')
  analyticsRevenue(@Query() query: AnalyticsRangeQueryDto) {
    return this.adminService.analyticsRevenue(query);
  }

  @Get('analytics/cohorts')
  analyticsCohorts(@Query() query: AnalyticsRangeQueryDto) {
    return this.adminService.analyticsCohorts(query.months);
  }
}
