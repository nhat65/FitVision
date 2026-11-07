import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { CompleteSessionDto } from './dto/complete-session.dto';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto';
import { EnrollmentsService } from './enrollments.service';

@Controller('enrollments')
@UseGuards(JwtAuthGuard)
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Get('me')
  async findMine(@Req() request: Request) {
    return this.enrollmentsService.findMine(request['user'].id);
  }

  @Post()
  async enroll(@Body() data: CreateEnrollmentDto, @Req() request: Request) {
    return this.enrollmentsService.enroll(data, request['user'].id);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() request: Request) {
    return this.enrollmentsService.findOne(id, request['user'].id);
  }

  @Get(':id/completed-days')
  async getCompletedDays(@Param('id') id: string, @Req() request: Request) {
    return this.enrollmentsService.getCompletedDays(id, request['user'].id);
  }

  @Post(':planId/sessions')
  async completeSession(
    @Param('planId') planId: string,
    @Body() data: CompleteSessionDto,
    @Req() request: Request,
  ) {
    return this.enrollmentsService.completeSession(
      planId,
      data,
      request['user'].id,
    );
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() request: Request) {
    return this.enrollmentsService.remove(id, request['user'].id);
  }
}
