import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AiPlan } from '@/entities/ai-plan.entity';
import { UpdateAiPlanDto } from './dto/update-ai-plan.dto';

export interface AiPlanResponse {
  id: string;
  code: string;
  nameVi: string;
  nameEn: string;
  pricePerMonth: number;
  totalPrice: number;
  durationMonths: number;
  badgeVi: string | null;
  badgeEn: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class AiPlansService {
  private readonly logger = new Logger(AiPlansService.name);

  constructor(
    @InjectRepository(AiPlan)
    private readonly aiPlanRepository: Repository<AiPlan>,
  ) {}

  async findActive(): Promise<{
    status: boolean;
    message: string;
    data: AiPlanResponse[];
  }> {
    const plans = await this.aiPlanRepository.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });

    return {
      status: true,
      message: 'Get AI plans successfully',
      data: plans.map((plan) => this.toResponse(plan)),
    };
  }

  /** Tra một gói đang bật theo mã; dùng cho billing để tự tính giá và hạn. */
  async findActiveByCode(code: string): Promise<AiPlanResponse | null> {
    const plan = await this.aiPlanRepository.findOne({
      where: { code, isActive: true },
    });
    return plan ? this.toResponse(plan) : null;
  }

  async findAll(): Promise<{
    status: boolean;
    message: string;
    data: AiPlanResponse[];
  }> {
    const plans = await this.aiPlanRepository.find({
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });

    return {
      status: true,
      message: 'Get AI plans successfully',
      data: plans.map((plan) => this.toResponse(plan)),
    };
  }

  async update(
    id: string,
    dto: UpdateAiPlanDto,
  ): Promise<{
    status: boolean;
    message: string;
    data: AiPlanResponse;
  }> {
    const plan = await this.aiPlanRepository.findOne({ where: { id } });
    if (!plan) {
      throw new NotFoundException('AI plan not found');
    }

    if (dto.pricePerMonth !== undefined && dto.pricePerMonth <= 0) {
      throw new BadRequestException('pricePerMonth must be greater than 0');
    }
    if (dto.totalPrice !== undefined && dto.totalPrice <= 0) {
      throw new BadRequestException('totalPrice must be greater than 0');
    }

    if (dto.nameVi !== undefined) plan.nameVi = dto.nameVi.trim();
    if (dto.nameEn !== undefined) plan.nameEn = dto.nameEn.trim();
    if (dto.pricePerMonth !== undefined) {
      plan.pricePerMonth = dto.pricePerMonth.toFixed(2);
    }
    if (dto.totalPrice !== undefined) {
      plan.totalPrice = dto.totalPrice.toFixed(2);
    }
    if (dto.durationMonths !== undefined) {
      plan.durationMonths = dto.durationMonths;
    }
    if (dto.badgeVi !== undefined) {
      plan.badgeVi = dto.badgeVi.trim() || null;
    }
    if (dto.badgeEn !== undefined) {
      plan.badgeEn = dto.badgeEn.trim() || null;
    }
    if (dto.isActive !== undefined) plan.isActive = dto.isActive;
    if (dto.sortOrder !== undefined) plan.sortOrder = dto.sortOrder;

    if (!plan.nameVi || !plan.nameEn) {
      throw new BadRequestException('Plan names cannot be empty');
    }
    if (Number(plan.pricePerMonth) <= 0 || Number(plan.totalPrice) <= 0) {
      throw new BadRequestException('Plan prices must be greater than 0');
    }

    try {
      const saved = await this.aiPlanRepository.save(plan);
      this.logger.log(`Updated AI plan ${saved.code} (${saved.id})`);

      return {
        status: true,
        message: 'Update AI plan successfully',
        data: this.toResponse(saved),
      };
    } catch (error) {
      this.logger.error(`Update AI plan error: ${error.message}`, error.stack);
      throw new BadRequestException('Cannot update AI plan');
    }
  }

  private toResponse(plan: AiPlan): AiPlanResponse {
    return {
      id: plan.id,
      code: plan.code,
      nameVi: plan.nameVi,
      nameEn: plan.nameEn,
      pricePerMonth: Number(plan.pricePerMonth),
      totalPrice: Number(plan.totalPrice),
      durationMonths: plan.durationMonths,
      badgeVi: plan.badgeVi,
      badgeEn: plan.badgeEn,
      isActive: plan.isActive,
      sortOrder: plan.sortOrder,
      createdAt: plan.createdAt,
      updatedAt: plan.updatedAt,
    };
  }
}
