import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { HomepageExpert } from '@/entities/homepage-expert.entity';
import { HomepageFeaturedProgram } from '@/entities/homepage-featured-program.entity';
import { WorkoutPlan } from '@/entities/workout-plan.entity';
import {
  ReorderExpertsDto,
  SetFeaturedProgramsDto,
  UpsertExpertDto,
} from './dto/homepage.dto';

function cleanText(value?: string | null): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

@Injectable()
export class HomepageService {
  private readonly logger = new Logger(HomepageService.name);

  constructor(
    @InjectRepository(HomepageExpert)
    private readonly expertRepository: Repository<HomepageExpert>,
    @InjectRepository(HomepageFeaturedProgram)
    private readonly featuredRepository: Repository<HomepageFeaturedProgram>,
    @InjectRepository(WorkoutPlan)
    private readonly workoutPlanRepository: Repository<WorkoutPlan>,
    private readonly dataSource: DataSource,
  ) {}

  private async buildHomepageData() {
    const [experts, featured] = await Promise.all([
      this.expertRepository.find({
        order: { sortOrder: 'ASC', createdAt: 'ASC' },
      }),
      this.featuredRepository.find({ order: { sortOrder: 'ASC' } }),
    ]);
    return {
      experts,
      featuredProgramIds: featured.map((item) => item.programId),
    };
  }

  async getHomepage() {
    try {
      const data = await this.buildHomepageData();
      return {
        status: true,
        message: 'Get homepage content successfully',
        data,
      };
    } catch (error) {
      this.logger.error(`Get homepage content error: ${error.message}`, error.stack);
      throw new BadRequestException('Cannot get homepage content');
    }
  }

  async createExpert(dto: UpsertExpertDto) {
    try {
      const raw = await this.expertRepository
        .createQueryBuilder('expert')
        .select('MAX(expert.sortOrder)', 'max')
        .getRawOne<{ max: string | null }>();
      const nextOrder = Number(raw?.max ?? -1) + 1;

      const expert = this.expertRepository.create({
        nameVi: dto.nameVi.trim(),
        nameEn: cleanText(dto.nameEn),
        roleVi: dto.roleVi.trim(),
        roleEn: cleanText(dto.roleEn),
        credentialVi: cleanText(dto.credentialVi),
        credentialEn: cleanText(dto.credentialEn),
        bioVi: cleanText(dto.bioVi),
        bioEn: cleanText(dto.bioEn),
        photoUrl: cleanText(dto.photoUrl),
        photoPublicId: cleanText(dto.photoPublicId),
        sortOrder: nextOrder,
      });
      const saved = await this.expertRepository.save(expert);
      return {
        status: true,
        message: 'Create expert successfully',
        data: saved,
      };
    } catch (error) {
      this.logger.error(`Create expert error: ${error.message}`, error.stack);
      throw new BadRequestException('Cannot create expert');
    }
  }

  async updateExpert(id: string, dto: UpsertExpertDto) {
    try {
      const expert = await this.expertRepository.findOne({ where: { id } });
      if (!expert) {
        throw new NotFoundException('Expert not found');
      }

      expert.nameVi = dto.nameVi.trim();
      expert.nameEn = cleanText(dto.nameEn);
      expert.roleVi = dto.roleVi.trim();
      expert.roleEn = cleanText(dto.roleEn);
      expert.credentialVi = cleanText(dto.credentialVi);
      expert.credentialEn = cleanText(dto.credentialEn);
      expert.bioVi = cleanText(dto.bioVi);
      expert.bioEn = cleanText(dto.bioEn);
      expert.photoUrl = cleanText(dto.photoUrl);
      expert.photoPublicId = cleanText(dto.photoPublicId);

      const saved = await this.expertRepository.save(expert);
      return {
        status: true,
        message: 'Update expert successfully',
        data: saved,
      };
    } catch (error) {
      this.logger.error(`Update expert error: ${error.message}`, error.stack);
      if (error instanceof NotFoundException) throw error;
      throw new BadRequestException('Cannot update expert');
    }
  }

  async removeExpert(id: string) {
    try {
      const result = await this.expertRepository.delete({ id });
      if (!result.affected) {
        throw new NotFoundException('Expert not found');
      }
      return { status: true, message: 'Delete expert successfully', data: null };
    } catch (error) {
      this.logger.error(`Delete expert error: ${error.message}`, error.stack);
      if (error instanceof NotFoundException) throw error;
      throw new BadRequestException('Cannot delete expert');
    }
  }

  async reorderExperts(dto: ReorderExpertsDto) {
    try {
      const ids = Array.from(new Set(dto.ids));
      const existing = await this.expertRepository.find({
        select: { id: true },
      });
      const existingIds = new Set(existing.map((item) => item.id));
      if (
        ids.length !== existing.length ||
        ids.some((id) => !existingIds.has(id))
      ) {
        throw new BadRequestException(
          'Expert list is out of date, please reload and try again',
        );
      }

      await this.dataSource.transaction(async (manager) => {
        for (let index = 0; index < ids.length; index += 1) {
          await manager.update(HomepageExpert, ids[index], {
            sortOrder: index,
          });
        }
      });

      const data = await this.buildHomepageData();
      return {
        status: true,
        message: 'Reorder experts successfully',
        data,
      };
    } catch (error) {
      this.logger.error(`Reorder experts error: ${error.message}`, error.stack);
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException('Cannot reorder experts');
    }
  }

  async setFeaturedPrograms(dto: SetFeaturedProgramsDto) {
    try {
      const programIds = Array.from(new Set(dto.programIds));
      if (programIds.length > 3) {
        throw new BadRequestException('Chỉ được chọn tối đa 3 lộ trình');
      }

      if (programIds.length) {
        const count = await this.workoutPlanRepository.count({
          where: { id: In(programIds) },
        });
        if (count !== programIds.length) {
          throw new BadRequestException(
            'One or more selected programs were not found',
          );
        }
      }

      await this.dataSource.transaction(async (manager) => {
        await manager
          .createQueryBuilder()
          .delete()
          .from(HomepageFeaturedProgram)
          .execute();
        for (let index = 0; index < programIds.length; index += 1) {
          await manager.insert(HomepageFeaturedProgram, {
            programId: programIds[index],
            sortOrder: index,
          });
        }
      });

      const data = await this.buildHomepageData();
      return {
        status: true,
        message: 'Update featured programs successfully',
        data,
      };
    } catch (error) {
      this.logger.error(
        `Set featured programs error: ${error.message}`,
        error.stack,
      );
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException('Cannot update featured programs');
    }
  }
}
