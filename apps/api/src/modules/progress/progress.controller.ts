import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ProgressService } from './progress.service';

@Controller('progress')
@UseGuards(JwtAuthGuard)
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Get('summary')
  async getSummary(@Req() request: Request) {
    return this.progressService.getSummary(request['user'].id);
  }

  @Get('weekly')
  async getWeeklyStats(
    @Req() request: Request,
    @Query('week') week?: string,
  ) {
    return this.progressService.getWeeklyStats(request['user'].id, week);
  }

  @Get('last-4-weeks')
  async getLast4WeeksStats(@Req() request: Request) {
    return this.progressService.getLast4WeeksStats(request['user'].id);
  }

  @Get('recent-sessions')
  async getRecentSessions(
    @Req() request: Request,
    @Query('limit') limit?: string,
  ) {
    return this.progressService.getRecentSessions(
      request['user'].id,
      Number(limit) || 5,
    );
  }
}
