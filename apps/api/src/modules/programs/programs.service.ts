import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Account } from '@/entities/account.entity';
import { syncKnowledge } from '@/common/knowledge-sync';
import { Enrollment } from '@/entities/enrollment.entity';
import { Exercise } from '@/entities/exercise.entity';
import { PlanExercise } from '@/entities/plan-exercise.entity';
import { WorkoutPlan } from '@/entities/workout-plan.entity';
import { DayOfWeek } from '@/common/enums';
import { UpdatePricingDto } from './dto/update-pricing.dto';
import { WorkoutPlanDto } from './dto/workout-plan.dto';

@Injectable()
export class ProgramsService {
  private readonly logger = new Logger(ProgramsService.name);

  constructor(
    @InjectRepository(WorkoutPlan)
    private readonly workoutPlanRepository: Repository<WorkoutPlan>,
    @InjectRepository(PlanExercise)
    private readonly planExerciseRepository: Repository<PlanExercise>,
    @InjectRepository(Exercise)
    private readonly exerciseRepository: Repository<Exercise>,
    @InjectRepository(Enrollment)
    private readonly enrollmentRepository: Repository<Enrollment>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    private readonly dataSource: DataSource,
  ) {}

  async findAll() {
    try {
      const plans = await this.workoutPlanRepository
        .createQueryBuilder('plan')
        .loadRelationCountAndMap('plan.exerciseCount', 'plan.planExercises')
        .getMany();
      return {
        status: true,
        message: plans.length ? 'Get all programs successfully' : 'No program found',
        data: plans,
      };
    } catch (error) {
      this.logger.error(`Get all programs error: ${error.message}`, error.stack);
      throw new BadRequestException('Cannot get all programs');
    }
  }

  async findPricing() {
    try {
      const plans = await this.workoutPlanRepository.find({
        select: {
          id: true,
          name: true,
          difficulty: true,
          isPremium: true,
          price: true,
          aiMonitoringFee: true,
          totalDays: true,
          durationWeeks: true,
        },
      });

      return {
        status: true,
        message: plans.length ? 'Get program pricing successfully' : 'No program found',
        data: plans,
      };
    } catch (error) {
      this.logger.error(`Get program pricing error: ${error.message}`, error.stack);
      throw new BadRequestException('Cannot get program pricing');
    }
  }

  async findOne(id: string) {
    try {
      const plan = await this.workoutPlanRepository.findOne({
        where: { id },
        relations: { planExercises: { exercise: true } },
      });
      if (!plan) {
        throw new NotFoundException('Program not found');
      }

      return {
        status: true,
        message: 'Get program detail successfully',
        data: plan,
      };
    } catch (error) {
      this.logger.error(`Get program detail error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot get program detail');
    }
  }

  async findExercises(planId: string, dayOfWeek?: DayOfWeek) {
    try {
      const where: { planId: string; dayOfWeek?: DayOfWeek } = { planId };
      if (dayOfWeek) {
        where.dayOfWeek = dayOfWeek;
      }

      const exercises = await this.planExerciseRepository.find({
        where,
        relations: { exercise: true },
        select: {
          id: true,
          exerciseId: true,
          order: true,
          sets: true,
          reps: true,
          restTime: true,
          dayOfWeek: true,
          exercise: {
            id: true,
            name: true,
            description: true,
            videoUrl: true,
            videoDuration: true,
          },
        },
        order: { order: 'ASC' },
      });

      return {
        status: true,
        message: exercises.length
          ? 'Get program exercises successfully'
          : 'No exercise found',
        data: exercises,
      };
    } catch (error) {
      this.logger.error(`Get program exercises error: ${error.message}`, error.stack);
      throw new BadRequestException('Cannot get program exercises');
    }
  }

  async create(dto: WorkoutPlanDto, accountId: string) {
    try {
      await this.assertAccountExists(accountId);
      await this.assertExercisesExist(dto);

      const result = await this.dataSource.transaction(async (manager) => {
        const plan = await manager.save(
          WorkoutPlan,
          manager.create(WorkoutPlan, {
            name: dto.name,
            description: dto.description,
            goals: dto.goals,
            totalDays: dto.totalDays,
            durationWeeks: dto.durationWeeks,
            durationPerSession: dto.durationPerSession,
            caloriesPerSession: dto.caloriesPerSession,
            difficulty: dto.difficulty,
            sessionsPerWeek: dto.sessionsPerWeek,
            isPremium: dto.isPremium,
            price: dto.price,
            aiMonitoringFee: dto.aiMonitoringFee,
            imageUrl: dto.imageUrl,
            imagePublicId: dto.imagePublicId,
            createdBy: accountId,
          }),
        );

        await manager.save(
          PlanExercise,
          dto.planExercises.map((item) =>
            manager.create(PlanExercise, {
              planId: plan.id,
              exerciseId: item.exerciseId,
              dayOfWeek: item.dayOfWeek,
              order: item.order,
              sets: item.sets,
              reps: item.reps,
              restTime: item.restTime,
              createdBy: accountId,
            }),
          ),
        );

        return {
          status: true,
          message: 'Create program successfully',
          data: { id: plan.id },
        };
      });

      if (result.data.id) {
        syncKnowledge('upsert', 'program', result.data.id);
      }
      return result;
    } catch (error) {
      this.logger.error(`Create program error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot create program');
    }
  }

  async update(id: string, dto: WorkoutPlanDto, accountId: string) {
    try {
      await this.assertAccountExists(accountId);

      const existingPlan = await this.workoutPlanRepository.findOne({
        where: { id },
      });
      if (!existingPlan) {
        throw new NotFoundException('Program not found');
      }

      await this.assertExercisesExist(dto);

      const result = await this.dataSource.transaction(async (manager) => {
        await manager.update(WorkoutPlan, id, {
          name: dto.name,
          description: dto.description,
          goals: dto.goals,
          totalDays: dto.totalDays,
          durationWeeks: dto.durationWeeks,
          durationPerSession: dto.durationPerSession,
          caloriesPerSession: dto.caloriesPerSession,
          difficulty: dto.difficulty,
          sessionsPerWeek: dto.sessionsPerWeek,
          isPremium: dto.isPremium,
          price: dto.price,
          aiMonitoringFee: dto.aiMonitoringFee,
          // undefined = giữ nguyên ảnh cũ, null = xóa ảnh
          ...(dto.imageUrl !== undefined ? { imageUrl: dto.imageUrl } : {}),
          ...(dto.imagePublicId !== undefined
            ? { imagePublicId: dto.imagePublicId }
            : {}),
          updatedBy: accountId,
        });

        await manager.delete(PlanExercise, { planId: id });
        await manager.save(
          PlanExercise,
          dto.planExercises.map((item) =>
            manager.create(PlanExercise, {
              planId: id,
              exerciseId: item.exerciseId,
              dayOfWeek: item.dayOfWeek,
              order: item.order,
              sets: item.sets,
              reps: item.reps,
              restTime: item.restTime,
              createdBy: accountId,
            }),
          ),
        );

        return {
          status: true,
          message: 'Update program successfully',
          data: { id },
        };
      });

      syncKnowledge('upsert', 'program', id);
      return result;
    } catch (error) {
      this.logger.error(`Update program error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot update program');
    }
  }

  async updatePricing(id: string, dto: UpdatePricingDto) {
    try {
      const plan = await this.workoutPlanRepository.findOne({ where: { id } });
      if (!plan) {
        throw new NotFoundException('Program not found');
      }

      plan.isPremium = dto.isPremium;
      plan.price = dto.price;
      plan.aiMonitoringFee = dto.aiMonitoringFee;
      await this.workoutPlanRepository.save(plan);
      syncKnowledge('upsert', 'program', id);

      return {
        status: true,
        message: 'Update program pricing successfully',
      };
    } catch (error) {
      this.logger.error(`Update pricing error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot update program pricing');
    }
  }

  async remove(id: string) {
    try {
      const plan = await this.workoutPlanRepository.findOne({ where: { id } });
      if (!plan) {
        throw new NotFoundException('Program not found');
      }

      const enrollmentCount = await this.enrollmentRepository.count({
        where: { planId: id },
      });
      if (enrollmentCount > 0) {
        throw new ConflictException(
          `Cannot delete program. ${enrollmentCount} enrollment(s) still reference it.`,
        );
      }

      await this.dataSource.transaction(async (manager) => {
        await manager.delete(PlanExercise, { planId: id });
        await manager.delete(WorkoutPlan, { id });
      });

      syncKnowledge('delete', 'program', id);
      return { status: true, message: 'Delete program successfully' };
    } catch (error) {
      this.logger.error(`Delete program error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot delete program');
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

  private async assertExercisesExist(dto: WorkoutPlanDto) {
    const ids = [...new Set(dto.planExercises.map((item) => item.exerciseId))];
    if (!ids.length) {
      return;
    }

    const exercises = await this.exerciseRepository.find({
      where: { id: In(ids) },
      select: { id: true },
    });
    const found = new Set(exercises.map((item) => item.id));
    const missing = ids.filter((id) => !found.has(id));
    if (missing.length) {
      throw new NotFoundException(
        `Exercise not found: ${missing.join(', ')}`,
      );
    }
  }
}
