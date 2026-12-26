import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AccountRole } from '@/common/enums';
import { Roles } from '@/common/decorators/role.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/role.guard';
import {
  ReorderExpertsDto,
  SetFeaturedProgramsDto,
  UpsertExpertDto,
} from './dto/homepage.dto';
import { HomepageService } from './homepage.service';

@Controller('homepage')
export class HomepageController {
  constructor(private readonly homepageService: HomepageService) {}

  /** Nội dung trang chủ công khai (chuyên gia + lộ trình nổi bật). */
  @Get()
  getHomepage() {
    return this.homepageService.getHomepage();
  }

  @Post('experts')
  @Roles(AccountRole.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  createExpert(@Body() dto: UpsertExpertDto) {
    return this.homepageService.createExpert(dto);
  }

  @Put('experts/reorder')
  @Roles(AccountRole.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  reorderExperts(@Body() dto: ReorderExpertsDto) {
    return this.homepageService.reorderExperts(dto);
  }

  @Put('experts/:id')
  @Roles(AccountRole.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  updateExpert(@Param('id') id: string, @Body() dto: UpsertExpertDto) {
    return this.homepageService.updateExpert(id, dto);
  }

  @Delete('experts/:id')
  @Roles(AccountRole.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  removeExpert(@Param('id') id: string) {
    return this.homepageService.removeExpert(id);
  }

  @Put('featured-programs')
  @Roles(AccountRole.ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  setFeaturedPrograms(@Body() dto: SetFeaturedProgramsDto) {
    return this.homepageService.setFeaturedPrograms(dto);
  }
}
