import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from '@/entities/account.entity';
import { Exercise } from '@/entities/exercise.entity';
import { PlanExercise } from '@/entities/plan-exercise.entity';
import { syncKnowledge } from '@/common/knowledge-sync';
import { ExerciseDto } from './dto/exercise.dto';

@Injectable()
export class ExercisesService {
  private readonly logger = new Logger(ExercisesService.name);

  constructor(
    @InjectRepository(Exercise)
    private readonly exerciseRepository: Repository<Exercise>,
    @InjectRepository(PlanExercise)
    private readonly planExerciseRepository: Repository<PlanExercise>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
  ) {}

  async findAll() {
    try {
      const [exercises, usageRows] = await Promise.all([
        this.exerciseRepository.find(),
        this.planExerciseRepository
          .createQueryBuilder('pe')
          .select('pe.exerciseId', 'exerciseId')
          .addSelect('COUNT(DISTINCT pe.planId)', 'planCount')
          .groupBy('pe.exerciseId')
          .getRawMany<{ exerciseId: string; planCount: string }>(),
      ]);

      const usage = new Map(
        usageRows.map((row) => [row.exerciseId, Number(row.planCount) || 0]),
      );

      return {
        status: true,
        message: exercises.length
          ? 'Get all exercises successfully'
          : 'No exercise found',
        data: exercises.map((exercise) => ({
          ...exercise,
          planCount: usage.get(exercise.id) ?? 0,
        })),
      };
    } catch (error) {
      this.logger.error(`Get all exercises error: ${error.message}`, error.stack);
      throw new BadRequestException('Cannot get all exercises');
    }
  }

  async findOne(id: string) {
    try {
      const exercise = await this.exerciseRepository.findOne({
        where: { id },
      });
      if (!exercise) {
        throw new NotFoundException('Exercise not found');
      }

      return {
        status: true,
        message: 'Get exercise detail successfully',
        data: exercise,
      };
    } catch (error) {
      this.logger.error(`Get exercise detail error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot get exercise detail');
    }
  }

  async create(
    dto: ExerciseDto,
    accountId: string,
    file?: Express.Multer.File,
  ) {
    try {
      await this.assertAccountExists(accountId);

      const exercise = this.exerciseRepository.create({
        ...dto,
        videoUrl: dto.videoUrl ?? this.resolveVideoUrl(file),
        createdBy: accountId,
      });
      const saved = await this.exerciseRepository.save(exercise);
      syncKnowledge('upsert', 'exercise', saved.id);

      return {
        status: true,
        message: 'Create exercise successfully',
        data: saved,
      };
    } catch (error) {
      this.logger.error(`Create exercise error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot create exercise');
    }
  }

  async update(
    id: string,
    dto: ExerciseDto,
    accountId: string,
    file?: Express.Multer.File,
  ) {
    try {
      await this.assertAccountExists(accountId);

      const existing = await this.exerciseRepository.findOne({ where: { id } });
      if (!existing) {
        throw new NotFoundException('Exercise not found');
      }

      const saved = await this.exerciseRepository.save({
        ...existing,
        ...dto,
        id,
        videoUrl: dto.videoUrl ?? this.resolveVideoUrl(file) ?? existing.videoUrl,
        updatedBy: accountId,
      });
      syncKnowledge('upsert', 'exercise', saved.id);

      return {
        status: true,
        message: 'Update exercise successfully',
        data: saved,
      };
    } catch (error) {
      this.logger.error(`Update exercise error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot update exercise');
    }
  }

  async remove(id: string) {
    try {
      const existing = await this.exerciseRepository.findOne({ where: { id } });
      if (!existing) {
        throw new NotFoundException('Exercise not found');
      }

      const planExerciseCount = await this.planExerciseRepository.count({
        where: { exerciseId: id },
      });
      if (planExerciseCount > 0) {
        return {
          status: false,
          message: `Cannot delete exercise. It is being used in ${planExerciseCount} plan(s).`,
        };
      }

      await this.exerciseRepository.remove(existing);
      syncKnowledge('delete', 'exercise', id);

      return {
        status: true,
        message: 'Delete exercise successfully',
      };
    } catch (error) {
      this.logger.error(`Delete exercise error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot delete exercise');
    }
  }

  private async assertAccountExists(accountId: string) {
    const exists = await this.accountRepository.exists({
      where: { id: accountId },
    });
    if (!exists) {
      throw new NotFoundException('Account not found');
    }
  }

  private resolveVideoUrl(file?: Express.Multer.File) {
    return file ? `/public/uploads/videos/${file.filename}` : undefined;
  }
}
