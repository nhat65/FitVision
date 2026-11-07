import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EnrollmentStatus } from '@/common/enums';
import { Enrollment } from '@/entities/enrollment.entity';
import { EnrollmentSession } from '@/entities/enrollment-session.entity';
import { Exercise } from '@/entities/exercise.entity';
import { PlanExercise } from '@/entities/plan-exercise.entity';
import { Subscription } from '@/entities/subscription.entity';
import { UserProfile } from '@/entities/user-profile.entity';
import { WorkoutPlan } from '@/entities/workout-plan.entity';
import {
  AdminDashboardDto,
  DashboardStatsDto,
  ExerciseStatsDto,
  ProgramStatsDto,
  UserActivityDto,
} from './dto/dashboard.dto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    @InjectRepository(UserProfile)
    private readonly userRepository: Repository<UserProfile>,
    @InjectRepository(WorkoutPlan)
    private readonly workoutPlanRepository: Repository<WorkoutPlan>,
    @InjectRepository(Exercise)
    private readonly exerciseRepository: Repository<Exercise>,
    @InjectRepository(Enrollment)
    private readonly enrollmentRepository: Repository<Enrollment>,
    @InjectRepository(EnrollmentSession)
    private readonly sessionRepository: Repository<EnrollmentSession>,
    @InjectRepository(PlanExercise)
    private readonly planExerciseRepository: Repository<PlanExercise>,
    @InjectRepository(Subscription)
    private readonly subscriptionRepository: Repository<Subscription>,
  ) {}

  async getDashboardStats() {
    const [totalUsers, activeUsers, totalPrograms, totalExercises] =
      await Promise.all([
        this.userRepository.count(),
        this.countActiveUsers(30),
        this.workoutPlanRepository.count(),
        this.exerciseRepository.count(),
      ]);

    const totalWorkoutsSessions = await this.sessionRepository
      .createQueryBuilder('session')
      .where('session.completedAt IS NOT NULL')
      .getCount();

    const recentActivities = await this.enrollmentRepository.find({
      relations: { account: { profile: true }, plan: true },
      order: { updatedAt: 'DESC' },
      take: 10,
    });

    const formattedRecentActivity = recentActivities.map((activity) => ({
      id: activity.id,
      userId: activity.account?.profile?.id,
      fullName: activity.account?.profile?.fullName || 'Unknown User',
      action:
        activity.status === EnrollmentStatus.COMPLETED
          ? 'Completed program'
          : 'Updated progress',
      timestamp: activity.updatedAt,
      details: activity.plan?.name ?? '',
    }));

    return {
      totalUsers,
      activeUsers,
      totalPrograms,
      totalExercises,
      totalWorkoutsSessions,
      recentActivity: formattedRecentActivity,
      topPrograms: await this.getTopPrograms(5),
    };
  }

  async getAdminDashboard(
    activityLimit = 10,
    programLimit = 10,
    exerciseLimit = 10,
  ): Promise<AdminDashboardDto> {
    const [stats, userActivity, programs, exercises] = await Promise.all([
      this.getStats(),
      this.getUserActivity(activityLimit),
      this.getPrograms(programLimit),
      this.getExercisesApprox(exerciseLimit),
    ]);
    return { stats, userActivity, programs, exercises };
  }

  private async getStats(): Promise<DashboardStatsDto> {
    const [totalUsers, activeUsers, totalWorkoutsSessions] = await Promise.all([
      this.userRepository.count(),
      this.countActiveUsers(30),
      this.sessionRepository
        .createQueryBuilder('session')
        .where('session.completedAt IS NOT NULL')
        .getCount(),
    ]);

    return { totalUsers, activeUsers, totalWorkoutsSessions };
  }

  /** Số account có ít nhất 1 buổi tập trong `days` ngày gần nhất. */
  private async countActiveUsers(days: number) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const row = await this.sessionRepository
      .createQueryBuilder('session')
      .innerJoin('session.enrollment', 'enrollment')
      .select('COUNT(DISTINCT enrollment.accountId)', 'count')
      .where('session.completedAt >= :since', { since })
      .getRawOne<{ count: string }>();

    return Number(row?.count || 0);
  }

  private async getUserActivity(limit: number): Promise<UserActivityDto[]> {
    const rows = await this.userRepository
      .createQueryBuilder('profile')
      .innerJoin('profile.account', 'account')
      .leftJoin('account.enrollments', 'enrollment')
      .leftJoin(
        'enrollment.sessions',
        'session',
        'session.completedAt IS NOT NULL',
      )
      .select('profile.fullName', 'userName')
      .addSelect('account.email', 'email')
      .addSelect('COUNT(DISTINCT session.id)', 'workoutsSessions')
      .addSelect('MAX(session.completedAt)', 'lastActive')
      .addSelect(
        (sub) =>
          sub
            .select('plan.name')
            .from(Enrollment, 'enr')
            .innerJoin(WorkoutPlan, 'plan', 'plan.id = enr.plan_id')
            .where('enr.account_id = account.id')
            .andWhere('enr.status = :activeStatus')
            .orderBy('enr.created_at', 'DESC')
            .limit(1),
        'currentProgram',
      )
      .setParameter('activeStatus', EnrollmentStatus.ACTIVE)
      .groupBy('profile.id')
      .addGroupBy('account.id')
      .addGroupBy('account.email')
      .orderBy('"workoutsSessions"', 'DESC')
      .limit(limit)
      .getRawMany();

    return rows.map((row) => ({
      userName: row.userName,
      email: row.email,
      workoutsSessions: Number(row.workoutsSessions || 0),
      currentProgram: row.currentProgram || null,
      lastActive: row.lastActive || null,
    }));
  }

  private async getTopPrograms(limit: number) {
    const rows = await this.enrollmentRepository
      .createQueryBuilder('enrollment')
      .innerJoin('enrollment.plan', 'plan')
      .select('plan.name', 'programName')
      .addSelect('COUNT(enrollment.id)', 'enrolledUsers')
      .where('enrollment.status = :status', {
        status: EnrollmentStatus.ACTIVE,
      })
      .groupBy('plan.id')
      .addGroupBy('plan.name')
      .orderBy('"enrolledUsers"', 'DESC')
      .limit(limit)
      .getRawMany();

    return rows.map((row) => ({
      programName: row.programName,
      enrolledUsers: Number(row.enrolledUsers || 0),
    }));
  }

  private async getPrograms(limit: number): Promise<ProgramStatsDto[]> {
    const rows = await this.enrollmentRepository
      .createQueryBuilder('enrollment')
      .innerJoin('enrollment.plan', 'plan')
      .select('plan.name', 'programName')
      .addSelect('COUNT(enrollment.id)', 'enrolledUsers')
      .addSelect(
        'COUNT(CASE WHEN enrollment.status = :completedStatus THEN 1 END)',
        'completedCount',
      )
      .setParameter('completedStatus', EnrollmentStatus.COMPLETED)
      .groupBy('plan.id')
      .addGroupBy('plan.name')
      .orderBy('"enrolledUsers"', 'DESC')
      .limit(limit)
      .getRawMany();

    return rows.map((row) => {
      const enrolledUsers = Number(row.enrolledUsers || 0);
      const completedCount = Number(row.completedCount || 0);
      return {
        programName: row.programName,
        enrolledUsers,
        completionRate: enrolledUsers
          ? Number(((completedCount / enrolledUsers) * 100).toFixed(1))
          : 0,
        averageRating: null,
      };
    });
  }

  /**
   * Ước tính dựa trên số lần exercise xuất hiện trong các plan (dữ liệu tĩnh).
   * Không phải log thực tế user đã tập.
   */
  private async getExercisesApprox(
    limit: number,
  ): Promise<ExerciseStatsDto[]> {
    const rows = await this.planExerciseRepository
      .createQueryBuilder('planExercise')
      .innerJoin('planExercise.exercise', 'exercise')
      .select('exercise.name', 'exerciseName')
      .addSelect('COUNT(planExercise.id)', 'timesPerformed')
      .addSelect(
        `AVG(CAST(NULLIF(REGEXP_REPLACE(planExercise.reps, '[^0-9].*$', ''), '') AS FLOAT))`,
        'averageReps',
      )
      .groupBy('exercise.id')
      .addGroupBy('exercise.name')
      .orderBy('"timesPerformed"', 'DESC')
      .limit(limit)
      .getRawMany();

    return rows.map((row) => ({
      exerciseName: row.exerciseName,
      timesPerformed: Number(row.timesPerformed || 0),
      averageReps: row.averageReps
        ? Number(Number(row.averageReps).toFixed(1))
        : null,
    }));
  }
}
