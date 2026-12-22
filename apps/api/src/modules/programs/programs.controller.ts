import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { AccountRole, DayOfWeek } from '@/common/enums';
import { Roles } from '@/common/decorators/role.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/role.guard';
import { UpdatePricingDto } from './dto/update-pricing.dto';
import { WorkoutPlanDto } from './dto/workout-plan.dto';
import { ProgramsService } from './programs.service';

@Controller('programs')
export class ProgramsController {
  constructor(private readonly programsService: ProgramsService) {}

  // Các endpoint đọc mở công khai để khách xem danh sách/chi tiết chương trình
  // trước khi đăng ký; thao tác ghi vẫn yêu cầu đăng nhập + quyền admin.
  @Get()
  async findAll() {
    return this.programsService.findAll();
  }

  @Get('pricing')
  async findPricing() {
    return this.programsService.findPricing();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.programsService.findOne(id);
  }

  @Get(':id/activity')
  @Roles(AccountRole.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  async findActivity(@Param('id') id: string) {
    return this.programsService.findActivity(id);
  }

  @Get(':id/exercises')
  async findExercises(
    @Param('id') id: string,
    @Query('dayOfWeek') dayOfWeek?: DayOfWeek,
  ) {
    return this.programsService.findExercises(id, dayOfWeek);
  }

  @Post()
  @Roles(AccountRole.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  async create(@Body() data: WorkoutPlanDto, @Req() request: Request) {
    return this.programsService.create(data, request['user'].id);
  }

  @Put(':id/pricing')
  @Roles(AccountRole.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  async updatePricing(
    @Param('id') id: string,
    @Body() data: UpdatePricingDto,
  ) {
    return this.programsService.updatePricing(id, data);
  }

  @Put(':id')
  @Roles(AccountRole.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  async update(
    @Param('id') id: string,
    @Body() data: WorkoutPlanDto,
    @Req() request: Request,
  ) {
    return this.programsService.update(id, data, request['user'].id);
  }

  @Delete(':id')
  @Roles(AccountRole.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  async remove(@Param('id') id: string) {
    return this.programsService.remove(id);
  }
}
