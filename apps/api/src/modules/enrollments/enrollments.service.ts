import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Not, Repository } from 'typeorm';
import { EnrollmentStatus } from '@/common/enums';
import { getPlanTotals } from '@/common/utils/plan-totals';
import { Enrollment } from '@/entities/enrollment.entity';
import { EnrollmentSession } from '@/entities/enrollment-session.entity';
import { WorkoutPlan } from '@/entities/workout-plan.entity';
import { CompleteSessionDto } from './dto/complete-session.dto';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto';

@Injectable()
export class EnrollmentsService {
  private readonly logger = new Logger(EnrollmentsService.name);

  constructor(
    @InjectRepository(Enrollment)
    private readonly enrollmentRepository: Repository<Enrollment>,
    @InjectRepository(EnrollmentSession)
    private readonly sessionRepository: Repository<EnrollmentSession>,
    @InjectRepository(WorkoutPlan)
    private readonly workoutPlanRepository: Repository<WorkoutPlan>,
    private readonly dataSource: DataSource,
  ) {}

  async findMine(accountId: string) {
    try {
      const enrollments = await this.enrollmentRepository.find({
        where: { accountId },
        relations: { plan: { planExercises: true }, sessions: true },
        order: { createdAt: 'DESC' },
      });

      const data = await Promise.all(
        enrollments.map((enrollment) => this.toSummary(enrollment)),
      );

      return {
        status: true,
        message: data.length ? 'Get enrollments successfully' : 'No enrollment found',
        data,
      };
    } catch (error) {
      this.logger.error(`Get enrollments error: ${error.message}`, error.stack);
      throw new BadRequestException('Cannot get enrollments');
    }
  }

  async findOne(id: string, accountId: string) {
    try {
      const enrollment = await this.enrollmentRepository.findOne({
        where: { id, accountId },
        relations: { plan: { planExercises: true }, sessions: true },
      });
      if (!enrollment) {
        throw new NotFoundException('Enrollment not found');
      }

      return {
        status: true,
        message: 'Get enrollment successfully',
        data: await this.toSummary(enrollment),
      };
    } catch (error) {
      this.logger.error(`Get enrollment error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot get enrollment');
    }
  }

  async enroll(
    dto: CreateEnrollmentDto,
    accountId: string,
    options: { paid?: boolean } = {},
  ) {
    try {
      const plan = await this.workoutPlanRepository.findOne({
        where: { id: dto.planId },
      });
      if (!plan) {
        throw new NotFoundException('Program not found');
      }

      // Chương trình trả phí chỉ được enroll sau khi thanh toán thành công.
      // `paid` là cờ nội bộ do billing truyền vào, không lấy từ client.
      if (plan.isPremium && !options.paid) {
        throw new ForbiddenException({
          message: 'This program requires payment before enrolling',
          code: 'PROGRAM_REQUIRES_PAYMENT',
        });
      }

      const existing = await this.enrollmentRepository.findOne({
        where: { accountId, planId: dto.planId },
      });
      if (existing) {
        throw new ConflictException('Already enrolled in this program');
      }

      const enrollment = this.enrollmentRepository.create({
        accountId,
        planId: dto.planId,
        status: EnrollmentStatus.ACTIVE,
        startDate: this.today(),
        currentWeek: 1,
        notes: dto.notes ?? null,
        createdBy: accountId,
      });
      const saved = await this.enrollmentRepository.save(enrollment);

      return {
        status: true,
        message: 'Enroll program successfully',
        data: { id: saved.id },
      };
    } catch (error) {
      this.logger.error(`Enroll program error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ConflictException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot enroll program');
    }
  }

  async getCompletedDays(id: string, accountId: string) {
    try {
      const enrollment = await this.enrollmentRepository.findOne({
        where: { id, accountId },
      });
      if (!enrollment) {
        throw new NotFoundException('Enrollment not found');
      }

      const sessions = await this.sessionRepository.find({
        where: { enrollmentId: id, completedAt: Not(IsNull()) },
        order: { dayNumber: 'ASC' },
      });

      return {
        status: true,
        message: 'Get completed days successfully',
        data: sessions.map((session) => session.dayNumber),
      };
    } catch (error) {
      this.logger.error(`Get completed days error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot get completed days');
    }
  }

  async completeSession(
    planId: string,
    dto: CompleteSessionDto,
    accountId: string,
  ) {
    try {
      const enrollment = await this.enrollmentRepository.findOne({
        where: { planId, accountId },
      });
      if (!enrollment) {
        throw new NotFoundException('Enrollment not found. Please enroll first.');
      }

      const plan = await this.workoutPlanRepository.findOne({
        where: { id: planId },
        relations: { planExercises: true },
      });
      if (!plan) {
        throw new NotFoundException('Program not found');
      }

      const weekNumber = Math.ceil(dto.dayNumber / 7);

      let session = await this.sessionRepository.findOne({
        where: { enrollmentId: enrollment.id, dayNumber: dto.dayNumber },
      });

      if (!session) {
        session = this.sessionRepository.create({
          enrollmentId: enrollment.id,
          dayNumber: dto.dayNumber,
          weekNumber,
          totalCalories: dto.totalCalories ?? 0,
          totalTimeSeconds: dto.totalTimeSeconds ?? 0,
          completedAt: new Date(),
          createdBy: accountId,
          updatedBy: accountId,
        });
      } else {
        session.weekNumber = weekNumber;
        session.totalCalories =
          dto.totalCalories ?? session.totalCalories ?? 0;
        session.totalTimeSeconds =
          dto.totalTimeSeconds ?? session.totalTimeSeconds ?? 0;
        session.completedAt = new Date();
        session.updatedBy = accountId;
      }

      await this.sessionRepository.save(session);

      const { sessionsPerWeek, weeks, totalSessions } = getPlanTotals(plan);
      const completedSessions = await this.sessionRepository.count({
        where: { enrollmentId: enrollment.id },
      });

      const latestSession = await this.sessionRepository.findOne({
        where: { enrollmentId: enrollment.id },
        order: { dayNumber: 'DESC' },
      });
      const nextWeek = Math.min(
        Math.max(Math.ceil((latestSession?.dayNumber ?? 1) / 7), 1),
        weeks,
      );
      const isCompleted =
        totalSessions > 0 && completedSessions >= totalSessions;

      await this.enrollmentRepository.update(enrollment.id, {
        currentWeek: nextWeek,
        status: isCompleted
          ? EnrollmentStatus.COMPLETED
          : EnrollmentStatus.ACTIVE,
        completedAt: isCompleted ? new Date() : null,
      });

      return {
        status: true,
        message: 'Complete session successfully',
        data: {
          ...session,
          sessionsPerWeek,
          totalWeeks: weeks,
          completedSessions,
          totalSessions,
          progressPercentage: this.percentage(completedSessions, totalSessions),
          completed: isCompleted,
        },
      };
    } catch (error) {
      this.logger.error(`Complete session error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot complete session');
    }
  }

  async remove(id: string, accountId: string) {
    try {
      const enrollment = await this.enrollmentRepository.findOne({
        where: { id, accountId },
      });
      if (!enrollment) {
        throw new NotFoundException('Enrollment not found');
      }

      await this.dataSource.transaction(async (manager) => {
        await manager.delete(EnrollmentSession, { enrollmentId: id });
        await manager.delete(Enrollment, { id });
      });

      return { status: true, message: 'Leave program successfully' };
    } catch (error) {
      this.logger.error(`Leave program error: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException('Cannot leave program');
    }
  }

  private async toSummary(enrollment: Enrollment) {
    const sessions = enrollment.sessions ?? [];
    const completedDays = Array.from(
      new Set(sessions.map((session) => session.dayNumber)),
    ).sort((a, b) => a - b);

    const { sessionsPerWeek, totalSessions, weeks } = getPlanTotals(
      enrollment.plan,
    );
    const completedSessions = sessions.length;
    const progressPercentage = this.percentage(
      completedSessions,
      totalSessions,
    );
    const completed =
      totalSessions > 0 && completedSessions >= totalSessions;

    if (completed && enrollment.status !== EnrollmentStatus.COMPLETED) {
      enrollment.status = EnrollmentStatus.COMPLETED;
      enrollment.completedAt = enrollment.completedAt ?? new Date();
      await this.enrollmentRepository.update(enrollment.id, {
        status: enrollment.status,
        completedAt: enrollment.completedAt,
      });
    }

    if (enrollment.plan) {
      delete (enrollment.plan as Partial<WorkoutPlan>).planExercises;
    }

    return {
      ...enrollment,
      completed,
      completedDays,
      completedSessions,
      sessionsPerWeek,
      totalWeeks: weeks,
      totalSessions,
      progressPercentage,
    };
  }

  private percentage(completed: number, total: number) {
    return total > 0 ? Math.min(Math.round((completed / total) * 100), 100) : 0;
  }

  private today() {
    return new Date().toISOString().slice(0, 10);
  }
}
