import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  EnrollmentStatus,
  PaymentStatus,
  SubscriptionStatus,
} from '@/common/enums';
import { Enrollment } from '@/entities/enrollment.entity';
import { EnrollmentSession } from '@/entities/enrollment-session.entity';
import { Exercise } from '@/entities/exercise.entity';
import { Payment } from '@/entities/payment.entity';
import { PlanExercise } from '@/entities/plan-exercise.entity';
import { Subscription } from '@/entities/subscription.entity';
import { UserProfile } from '@/entities/user-profile.entity';
import { WorkoutPlan } from '@/entities/workout-plan.entity';
import {
  ActivityTrendDto,
  AdminDashboardDto,
  DashboardOverviewDto,
  DashboardStatsDto,
  ExerciseStatsDto,
  ProgramStatsDto,
  RecentActivityItemDto,
  TopProgramDto,
  UserActivityDto,
} from './dto/dashboard.dto';

function startOfDaysAgo(days: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - (days - 1));
  return date;
}

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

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
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
  ) {}

  async getDashboardStats(): Promise<{
    status: boolean;
    message: string;
    data: DashboardOverviewDto;
  }> {
    const [
      totalUsers,
      activeUsers,
      engagedUsers30d,
      totalPrograms,
      totalExercises,
      totalWorkoutsSessions,
      newUsers7d,
      newUsers30d,
      revenue,
      recentActivity,
      topPrograms,
    ] = await Promise.all([
      this.userRepository.count(),
      this.countActiveUsers(30),
      this.countEngagedUsers(30),
      this.workoutPlanRepository.count(),
      this.exerciseRepository.count(),
      this.countCompletedSessions(),
      this.countNewUsers(7),
      this.countNewUsers(30),
      this.getRevenue(),
      this.getRecentActivity(8),
      this.getTopProgramsDetailed(5),
    ]);

    return {
      status: true,
      message: 'Get dashboard stats successfully',
      data: {
        stats: {
          totalUsers,
          activeUsers,
          totalPrograms,
          totalExercises,
          totalWorkoutsSessions,
          newUsers7d,
          newUsers30d,
          totalRevenue: revenue.totalRevenue,
          monthlyRevenue: revenue.monthlyRevenue,
          engagedUsers30d,
        },
        recentActivity,
        topPrograms,
      },
    };
  }

  async getActivityTrend(days: number): Promise<{
    status: boolean;
    message: string;
    data: ActivityTrendDto;
  }> {
    const since = startOfDaysAgo(days);

    const rows = await this.sessionRepository
      .createQueryBuilder('session')
      .select(`to_char(session.completed_at, 'YYYY-MM-DD')`, 'date')
      .addSelect('COUNT(session.id)', 'sessions')
      .where('session.completedAt >= :since', { since })
      .groupBy(`to_char(session.completed_at, 'YYYY-MM-DD')`)
      .orderBy('date', 'ASC')
      .getRawMany<{ date: string; sessions: string }>();

    const counts = new Map(rows.map((row) => [row.date, Number(row.sessions)]));
    const points = Array.from({ length: days }, (_, index) => {
      const date = new Date(since);
      date.setDate(since.getDate() + index);
      const key = toDateKey(date);
      return { date: key, sessions: counts.get(key) ?? 0 };
    });

    const totalSessions = points.reduce((sum, point) => sum + point.sessions, 0);

    return {
      status: true,
      message: 'Get activity trend successfully',
      data: {
        days,
        totalSessions,
        averagePerDay: Number((totalSessions / days).toFixed(2)),
        points,
      },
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
      this.countCompletedSessions(),
    ]);

    return { totalUsers, activeUsers, totalWorkoutsSessions };
  }

  private countCompletedSessions() {
    return this.sessionRepository
      .createQueryBuilder('session')
      .where('session.completedAt IS NOT NULL')
      .getCount();
  }

  private countNewUsers(days: number) {
    const since = startOfDaysAgo(days);

    return this.userRepository
      .createQueryBuilder('profile')
      .where('profile.createdAt >= :since', { since })
      .getCount();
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

  /**
   * Số user còn giữ subscription đang hoạt động.
   * Khác `activeUsers` (có buổi tập gần đây).
   */
  private async countEngagedUsers(days: number) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const row = await this.subscriptionRepository
      .createQueryBuilder('subscription')
      .select('COUNT(DISTINCT subscription.accountId)', 'count')
      .where('subscription.isActive = :isActive', { isActive: true })
      .andWhere('subscription.status = :status', {
        status: SubscriptionStatus.ACTIVE,
      })
      .andWhere('(subscription.endDate IS NULL OR subscription.endDate >= :since)', {
        since,
      })
      .getRawOne<{ count: string }>();

    return Number(row?.count || 0);
  }

  private async getRevenue() {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [totalRow, monthRow] = await Promise.all([
      this.paymentRepository
        .createQueryBuilder('payment')
        .select('COALESCE(SUM(payment.amount), 0)', 'total')
        .where('payment.status = :status', { status: PaymentStatus.COMPLETED })
        .getRawOne<{ total: string }>(),
      this.paymentRepository
        .createQueryBuilder('payment')
        .select('COALESCE(SUM(payment.amount), 0)', 'total')
        .where('payment.status = :status', { status: PaymentStatus.COMPLETED })
        .andWhere('payment.createdAt >= :monthStart', { monthStart })
        .getRawOne<{ total: string }>(),
    ]);

    return {
      totalRevenue: Number(totalRow?.total || 0),
      monthlyRevenue: Number(monthRow?.total || 0),
    };
  }

  /**
   * Gộp 3 loại hoạt động gần đây: buổi tập hoàn thành, đăng ký chương trình
   * và user mới. Sắp xếp mới nhất trước.
   */
  private async getRecentActivity(
    limit: number,
  ): Promise<RecentActivityItemDto[]> {
    const [sessions, enrollments, users] = await Promise.all([
      this.sessionRepository
        .createQueryBuilder('session')
        .innerJoin('session.enrollment', 'enrollment')
        .innerJoin('enrollment.account', 'account')
        .innerJoin('account.profile', 'profile')
        .innerJoin('enrollment.plan', 'plan')
        .select('session.id', 'id')
        .addSelect('profile.id', 'userId')
        .addSelect('profile.fullName', 'fullName')
        .addSelect('account.email', 'email')
        .addSelect('plan.name', 'details')
        .addSelect('session.completedAt', 'timestamp')
        .where('session.completedAt IS NOT NULL')
        .orderBy('session.completedAt', 'DESC')
        .limit(limit)
        .getRawMany<{
          id: string;
          userId: string;
          fullName: string;
          email: string;
          details: string;
          timestamp: Date;
        }>(),
      this.enrollmentRepository
        .createQueryBuilder('enrollment')
        .innerJoin('enrollment.account', 'account')
        .innerJoin('account.profile', 'profile')
        .innerJoin('enrollment.plan', 'plan')
        .select('enrollment.id', 'id')
        .addSelect('profile.id', 'userId')
        .addSelect('profile.fullName', 'fullName')
        .addSelect('account.email', 'email')
        .addSelect('plan.name', 'details')
        .addSelect('enrollment.status', 'status')
        .addSelect('enrollment.updatedAt', 'timestamp')
        .orderBy('enrollment.updatedAt', 'DESC')
        .limit(limit)
        .getRawMany<{
          id: string;
          userId: string;
          fullName: string;
          email: string;
          details: string;
          status: EnrollmentStatus;
          timestamp: Date;
        }>(),
      this.userRepository
        .createQueryBuilder('profile')
        .innerJoin('profile.account', 'account')
        .select('profile.id', 'id')
        .addSelect('profile.id', 'userId')
        .addSelect('profile.fullName', 'fullName')
        .addSelect('account.email', 'email')
        .addSelect('profile.createdAt', 'timestamp')
        .orderBy('profile.createdAt', 'DESC')
        .limit(limit)
        .getRawMany<{
          id: string;
          userId: string;
          fullName: string;
          email: string;
          timestamp: Date;
        }>(),
    ]);

    const items: RecentActivityItemDto[] = [
      ...sessions.map((row) => ({
        id: row.id,
        userId: row.userId,
        fullName: row.fullName || row.email || 'Unknown User',
        type: 'workout_completed' as const,
        details: row.details,
        timestamp: row.timestamp,
      })),
      ...enrollments.map((row) => ({
        id: row.id,
        userId: row.userId,
        fullName: row.fullName || row.email || 'Unknown User',
        type:
          row.status === EnrollmentStatus.COMPLETED
            ? ('program_completed' as const)
            : ('program_joined' as const),
        details: row.details,
        timestamp: row.timestamp,
      })),
      ...users.map((row) => ({
        id: row.id,
        userId: row.userId,
        fullName: row.fullName || row.email || 'Unknown User',
        type: 'user_joined' as const,
        details: null,
        timestamp: row.timestamp,
      })),
    ];

    return items
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      )
      .slice(0, limit);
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

  private async getTopProgramsDetailed(limit: number): Promise<TopProgramDto[]> {
    const rows = await this.enrollmentRepository
      .createQueryBuilder('enrollment')
      .innerJoin('enrollment.plan', 'plan')
      .select('plan.id', 'programId')
      .addSelect('plan.name', 'programName')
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
        programId: row.programId,
        programName: row.programName,
        enrolledUsers,
        completionRate: enrolledUsers
          ? Number(((completedCount / enrolledUsers) * 100).toFixed(1))
          : 0,
      };
    });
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
