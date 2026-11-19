import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AccountRole } from '@/common/enums';
import { Roles } from '@/common/decorators/role.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/role.guard';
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
}
