import {
  Body,
  Controller,
  Get,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AccountRole } from '@/common/enums';
import { Roles } from '@/common/decorators/role.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/role.guard';
import { AiPlansService } from './ai-plans.service';
import { UpdateAiPlanDto } from './dto/update-ai-plan.dto';

@Controller('admin/ai-plans')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.ADMIN)
export class AdminAiPlansController {
  constructor(private readonly aiPlansService: AiPlansService) {}

  @Get()
  async findAll() {
    return this.aiPlansService.findAll();
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: UpdateAiPlanDto) {
    return this.aiPlansService.update(id, body);
  }
}
