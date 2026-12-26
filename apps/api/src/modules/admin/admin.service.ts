import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import {
  AccountRole,
  EnrollmentStatus,
  PaymentMethod,
  PaymentStatus,
  PaymentType,
  SubscriptionStatus,
} from '@/common/enums';
import { getPlanTotals } from '@/common/utils/plan-totals';
import { Account } from '@/entities/account.entity';
import { Enrollment } from '@/entities/enrollment.entity';
import { EnrollmentSession } from '@/entities/enrollment-session.entity';
import { Exercise } from '@/entities/exercise.entity';
import { HomepageExpert } from '@/entities/homepage-expert.entity';
import { HomepageFeaturedProgram } from '@/entities/homepage-featured-program.entity';
import { Payment } from '@/entities/payment.entity';
import { PlanExercise } from '@/entities/plan-exercise.entity';
import { Subscription } from '@/entities/subscription.entity';
import { UserProfile } from '@/entities/user-profile.entity';
import { WorkoutPlan } from '@/entities/workout-plan.entity';
import {
  ActivityTrendDto,
  AdminDashboardDto,
  DashboardAttentionDto,
  DashboardOverviewDto,
  DashboardStatsDto,
  ExerciseStatsDto,
  ProgramStatsDto,
  RecentActivityItemDto,
  TopProgramDto,
  UserActivityDto,
} from './dto/dashboard.dto';
import {
  AdminEnrollmentQueryDto,
  AdminPaymentQueryDto,
  AdminSubscriptionQueryDto,
  AnalyticsRangeQueryDto,
  CreateAdminEnrollmentDto,
  RefundPaymentDto,
  UpdateAdminEnrollmentDto,
  UpdateAdminSubscriptionDto,
} from './dto/admin-manage.dto';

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

function startOfDay(value: Date) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function endOfDay(value: Date) {
  const date = new Date(value);
  date.setHours(23, 59, 59, 999);
  return date;
}

/** Khoảng ngày mặc định: 30 ngày gần nhất (tính cả hôm nay). */
function resolveRange(from?: string, to?: string) {
  const end = to ? endOfDay(new Date(to)) : endOfDay(new Date());
  const start = from
    ? startOfDay(new Date(from))
    : startOfDay(new Date(end.getTime() - 29 * 86_400_000));

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new BadRequestException('Invalid date range');
  }
  if (start > end) {
    throw new BadRequestException('`from` must be before `to`');
  }

  return {
    start,
    end,
    days: Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1),
  };
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function toMonthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function startOfWeek(date: Date) {
  const result = startOfDay(date);
  const day = result.getDay();
  const diff = (day + 6) % 7; // Thứ 2 là đầu tuần
  result.setDate(result.getDate() - diff);
  return result;
}

function startOfPeriod(date: Date, granularity: 'day' | 'week' | 'month') {
  if (granularity === 'month') return startOfMonth(date);
  if (granularity === 'week') return startOfWeek(date);
  return startOfDay(date);
}

function nextPeriod(date: Date, granularity: 'day' | 'week' | 'month') {
  const result = new Date(date);
  if (granularity === 'month') result.setMonth(result.getMonth() + 1);
  else if (granularity === 'week') result.setDate(result.getDate() + 7);
  else result.setDate(result.getDate() + 1);
  return result;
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
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @InjectRepository(HomepageExpert)
    private readonly homepageExpertRepository: Repository<HomepageExpert>,
    @InjectRepository(HomepageFeaturedProgram)
    private readonly homepageFeaturedProgramRepository: Repository<HomepageFeaturedProgram>,
    private readonly dataSource: DataSource,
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

  /**
   * Gom các việc cần admin chú ý: thanh toán chờ xử lý, gói AI chờ kích hoạt /
   * sắp hết hạn trong 7 ngày và trạng thái cấu hình trang chủ.
   */
  async getAttention(): Promise<{
    status: boolean;
    message: string;
    data: DashboardAttentionDto;
  }> {
    const days = 7;
    const now = new Date();
    const until = new Date(now.getTime() + days * 86_400_000);

    const [
      pendingPaymentRow,
      pendingSubscriptions,
      expiringSubscriptions,
      expertCount,
      featuredCount,
    ] = await Promise.all([
      this.paymentRepository
        .createQueryBuilder('payment')
        .select('COUNT(*)', 'count')
        .addSelect('COALESCE(SUM(payment.amount), 0)', 'amount')
        .where('payment.status = :status', { status: PaymentStatus.PENDING })
        .getRawOne<{ count: string; amount: string }>(),
      this.subscriptionRepository.count({
        where: { status: SubscriptionStatus.PENDING },
      }),
      this.subscriptionRepository
        .createQueryBuilder('subscription')
        .where('subscription.status = :status', {
          status: SubscriptionStatus.ACTIVE,
        })
        .andWhere('subscription.isActive = :isActive', { isActive: true })
        .andWhere('subscription.endDate IS NOT NULL')
        .andWhere('subscription.endDate >= :now', { now })
        .andWhere('subscription.endDate <= :until', { until })
        .getCount(),
      this.homepageExpertRepository.count(),
      this.homepageFeaturedProgramRepository.count(),
    ]);

    return {
      status: true,
      message: 'Get dashboard attention successfully',
      data: {
        pendingPayments: {
          count: Number(pendingPaymentRow?.count || 0),
          amount: Number(pendingPaymentRow?.amount || 0),
        },
        pendingSubscriptions: { count: pendingSubscriptions },
        expiringSubscriptions: { count: expiringSubscriptions, days },
        homepage: { expertCount, featuredCount },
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

  /* ----------------------------- Enrollments ----------------------------- */

  async listEnrollments(query: AdminEnrollmentQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const applyFilters = (qb: any) => {
      if (query.search?.trim()) {
        qb.andWhere(
          '(profile.fullName ILIKE :search OR account.email ILIKE :search OR plan.name ILIKE :search)',
          { search: `%${query.search.trim()}%` },
        );
      }
      if (query.status) {
        qb.andWhere('enrollment.status = :status', { status: query.status });
      }
      if (query.planId) {
        qb.andWhere('enrollment.planId = :planId', { planId: query.planId });
      }
      return qb;
    };

    const base = () =>
      applyFilters(
        this.enrollmentRepository
          .createQueryBuilder('enrollment')
          .leftJoin('enrollment.account', 'account')
          .leftJoin('account.profile', 'profile')
          .innerJoin('enrollment.plan', 'plan'),
      );

    const [total, rows] = await Promise.all([
      base().getCount(),
      (() => {
        const qb = base()
          .leftJoin('enrollment.sessions', 'session')
          .select('enrollment.id', 'id')
          .addSelect('enrollment.accountId', 'accountId')
          .addSelect('enrollment.planId', 'planId')
          .addSelect('enrollment.status', 'status')
          .addSelect('enrollment.startDate', 'startDate')
          .addSelect('enrollment.currentWeek', 'currentWeek')
          .addSelect('enrollment.completedAt', 'completedAt')
          .addSelect('enrollment.notes', 'notes')
          .addSelect('enrollment.createdAt', 'createdAt')
          .addSelect('account.email', 'email')
          .addSelect('profile.id', 'userId')
          .addSelect('profile.fullName', 'fullName')
          .addSelect('profile.avatarUrl', 'avatarUrl')
          .addSelect('plan.name', 'planName')
          .addSelect('plan.imageUrl', 'planImageUrl')
          .addSelect('plan.difficulty', 'planDifficulty')
          .addSelect('COUNT(session.id)', 'completedSessions')
          .addSelect('MAX(session.completedAt)', 'lastSessionAt')
          .groupBy('enrollment.id')
          .addGroupBy('account.id')
          .addGroupBy('profile.id')
          .addGroupBy('plan.id');

        switch (query.sort) {
          case 'oldest':
            qb.orderBy('enrollment.createdAt', 'ASC');
            break;
          case 'user':
            qb.orderBy('COALESCE(profile.fullName, account.email)', 'ASC');
            break;
          case 'progress':
            qb.orderBy('"completedSessions"', 'DESC');
            break;
          default:
            qb.orderBy('enrollment.createdAt', 'DESC');
        }

        return qb.offset(skip).limit(limit).getRawMany();
      })(),
    ]);

    const planIds = Array.from(new Set(rows.map((row) => row.planId)));
    const plans = planIds.length
      ? await this.workoutPlanRepository.find({
          where: { id: In(planIds) },
          relations: { planExercises: true },
        })
      : [];
    const totalsMap = new Map(
      plans.map((plan) => [plan.id, getPlanTotals(plan)]),
    );

    const items = rows.map((row) => {
      const totals = totalsMap.get(row.planId);
      const completedSessions = Number(row.completedSessions || 0);
      const totalSessions = totals?.totalSessions ?? 0;

      return {
        id: row.id,
        accountId: row.accountId,
        userId: row.userId,
        planId: row.planId,
        fullName: row.fullName ?? null,
        email: row.email,
        avatarUrl: row.avatarUrl ?? null,
        planName: row.planName,
        planImageUrl: row.planImageUrl ?? null,
        planDifficulty: row.planDifficulty ?? null,
        status: row.status,
        startDate: row.startDate,
        currentWeek: Number(row.currentWeek || 1),
        completedAt: row.completedAt ?? null,
        notes: row.notes ?? null,
        createdAt: row.createdAt,
        completedSessions,
        totalSessions,
        sessionsPerWeek: totals?.sessionsPerWeek ?? 0,
        totalWeeks: totals?.weeks ?? 0,
        progressPercentage:
          totalSessions > 0
            ? Math.min(
                Math.round((completedSessions / totalSessions) * 100),
                100,
              )
            : 0,
        lastSessionAt: row.lastSessionAt ?? null,
      };
    });

    const statusRows = await this.enrollmentRepository
      .createQueryBuilder('enrollment')
      .select('enrollment.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('enrollment.status')
      .getRawMany<{ status: string; count: string }>();

    const statusCounts: Record<string, number> = {};
    statusRows.forEach((row) => {
      statusCounts[row.status] = Number(row.count || 0);
    });

    return {
      status: true,
      message: items.length
        ? 'Get enrollments successfully'
        : 'No enrollment found',
      data: {
        items,
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        stats: {
          total: statusRows.reduce(
            (sum, row) => sum + Number(row.count || 0),
            0,
          ),
          active: statusCounts[EnrollmentStatus.ACTIVE] ?? 0,
          completed: statusCounts[EnrollmentStatus.COMPLETED] ?? 0,
          paused: statusCounts[EnrollmentStatus.PAUSED] ?? 0,
          dropped: statusCounts[EnrollmentStatus.DROPPED] ?? 0,
        },
      },
    };
  }

  async createEnrollment(dto: CreateAdminEnrollmentDto, actorId: string) {
    const [account, plan] = await Promise.all([
      this.accountRepository.findOne({ where: { id: dto.accountId } }),
      this.workoutPlanRepository.findOne({ where: { id: dto.planId } }),
    ]);
    if (!account) {
      throw new NotFoundException('Account not found');
    }
    if (!plan) {
      throw new NotFoundException('Program not found');
    }

    const existing = await this.enrollmentRepository.findOne({
      where: { accountId: dto.accountId, planId: dto.planId },
    });
    if (existing) {
      throw new ConflictException('This user is already enrolled in the program');
    }

    const enrollment = this.enrollmentRepository.create({
      accountId: dto.accountId,
      planId: dto.planId,
      status: EnrollmentStatus.ACTIVE,
      startDate: toDateKey(new Date()),
      currentWeek: 1,
      notes: dto.notes?.trim() || null,
      createdBy: actorId,
    });
    const saved = await this.enrollmentRepository.save(enrollment);

    return {
      status: true,
      message: 'Enrollment created successfully',
      data: { id: saved.id },
    };
  }

  async updateEnrollment(
    id: string,
    dto: UpdateAdminEnrollmentDto,
    actorId: string,
  ) {
    const enrollment = await this.enrollmentRepository.findOne({
      where: { id },
    });
    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    if (dto.status) {
      enrollment.status = dto.status;
      if (dto.status === EnrollmentStatus.COMPLETED) {
        enrollment.completedAt = enrollment.completedAt ?? new Date();
      } else {
        enrollment.completedAt = null;
      }
    }
    if (dto.currentWeek != null) {
      enrollment.currentWeek = dto.currentWeek;
    }
    if (dto.startDate) {
      enrollment.startDate = dto.startDate.slice(0, 10);
    }
    if (dto.notes !== undefined) {
      enrollment.notes = dto.notes.trim() || null;
    }
    enrollment.updatedBy = actorId;

    const saved = await this.enrollmentRepository.save(enrollment);

    return {
      status: true,
      message: 'Enrollment updated successfully',
      data: saved,
    };
  }

  async deleteEnrollment(id: string) {
    const enrollment = await this.enrollmentRepository.findOne({
      where: { id },
    });
    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(EnrollmentSession, { enrollmentId: id });
      await manager.delete(Enrollment, { id });
    });

    return { status: true, message: 'Enrollment deleted successfully' };
  }

  /* -------------------------------- Payments ------------------------------ */

  async listPayments(query: AdminPaymentQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const applyFilters = (qb: any) => {
      if (query.search?.trim()) {
        qb.andWhere(
          `(profile.fullName ILIKE :search OR account.email ILIKE :search
            OR payment.paypalOrderId ILIKE :search
            OR payment.paypalCaptureId ILIKE :search
            OR payment.description ILIKE :search)`,
          { search: `%${query.search.trim()}%` },
        );
      }
      if (query.status) {
        qb.andWhere('payment.status = :status', { status: query.status });
      }
      if (query.type) {
        qb.andWhere('payment.paymentType = :type', { type: query.type });
      }
      if (query.method) {
        qb.andWhere('payment.paymentMethod = :method', {
          method: query.method,
        });
      }
      if (query.from) {
        qb.andWhere('payment.createdAt >= :from', {
          from: startOfDay(new Date(query.from)),
        });
      }
      if (query.to) {
        qb.andWhere('payment.createdAt <= :to', {
          to: endOfDay(new Date(query.to)),
        });
      }
      return qb;
    };

    const base = () =>
      applyFilters(
        this.paymentRepository
          .createQueryBuilder('payment')
          .leftJoin('payment.account', 'account')
          .leftJoin('account.profile', 'profile'),
      );

    const [total, rows, summary] = await Promise.all([
      base().getCount(),
      base()
        .select('payment.id', 'id')
        .addSelect('payment.accountId', 'accountId')
        .addSelect('payment.paymentType', 'paymentType')
        .addSelect('payment.paymentMethod', 'paymentMethod')
        .addSelect('payment.status', 'status')
        .addSelect('payment.amount', 'amount')
        .addSelect('payment.currency', 'currency')
        .addSelect('payment.description', 'description')
        .addSelect('payment.paypalOrderId', 'paypalOrderId')
        .addSelect('payment.paypalCaptureId', 'paypalCaptureId')
        .addSelect('payment.relatedId', 'relatedId')
        .addSelect('payment.metadata', 'metadata')
        .addSelect('payment.createdAt', 'createdAt')
        .addSelect('account.email', 'email')
        .addSelect('profile.fullName', 'fullName')
        .orderBy('payment.createdAt', 'DESC')
        .offset(skip)
        .limit(limit)
        .getRawMany(),
      (() =>
        base()
          .select(
            'COALESCE(SUM(CASE WHEN payment.status = :completed THEN payment.amount ELSE 0 END), 0)',
            'completedAmount',
          )
          .addSelect(
            'COALESCE(SUM(CASE WHEN payment.status = :pending THEN payment.amount ELSE 0 END), 0)',
            'pendingAmount',
          )
          .addSelect(
            'COALESCE(SUM(CASE WHEN payment.status = :refunded THEN payment.amount ELSE 0 END), 0)',
            'refundedAmount',
          )
          .addSelect('COUNT(*)', 'count')
          .setParameter('completed', PaymentStatus.COMPLETED)
          .setParameter('pending', PaymentStatus.PENDING)
          .setParameter('refunded', PaymentStatus.REFUNDED)
          .getRawOne())() as Promise<{
          completedAmount: string;
          pendingAmount: string;
          refundedAmount: string;
          count: string;
        }>,
    ]);

    const items = rows.map((row) => ({
      id: row.id,
      accountId: row.accountId,
      email: row.email,
      fullName: row.fullName ?? null,
      paymentType: row.paymentType,
      paymentMethod: row.paymentMethod,
      status: row.status,
      amount: Number(row.amount || 0),
      currency: row.currency,
      description: row.description ?? null,
      paypalOrderId: row.paypalOrderId ?? null,
      paypalCaptureId: row.paypalCaptureId ?? null,
      relatedId: row.relatedId ?? null,
      metadata: row.metadata ?? null,
      createdAt: row.createdAt,
    }));

    return {
      status: true,
      message: items.length ? 'Get payments successfully' : 'No payment found',
      data: {
        items,
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        summary: {
          count: Number(summary?.count || 0),
          completedAmount: Number(summary?.completedAmount || 0),
          pendingAmount: Number(summary?.pendingAmount || 0),
          refundedAmount: Number(summary?.refundedAmount || 0),
          currency: 'USD',
        },
      },
    };
  }

  async refundPayment(id: string, dto: RefundPaymentDto, actorId: string) {
    const payment = await this.paymentRepository.findOne({ where: { id } });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    if (payment.status !== PaymentStatus.COMPLETED) {
      throw new BadRequestException(
        'Only completed payments can be marked as refunded',
      );
    }

    payment.status = PaymentStatus.REFUNDED;
    payment.metadata = {
      ...(payment.metadata ?? {}),
      refund: {
        at: new Date().toISOString(),
        by: actorId,
        note: dto.note?.trim() || null,
        mode: 'manual',
      },
    };
    await this.paymentRepository.save(payment);

    // Gói AI gắn với giao dịch này không còn hiệu lực.
    await this.subscriptionRepository.update(
      { paymentId: id },
      { status: SubscriptionStatus.CANCELLED, isActive: false },
    );

    return {
      status: true,
      message:
        'Payment marked as refunded. Complete the actual refund in PayPal if needed.',
      data: payment,
    };
  }

  /* ------------------------------ Subscriptions --------------------------- */

  async listSubscriptions(query: AdminSubscriptionQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const applyFilters = (qb: any) => {
      if (query.search?.trim()) {
        qb.andWhere(
          '(profile.fullName ILIKE :search OR account.email ILIKE :search)',
          { search: `%${query.search.trim()}%` },
        );
      }
      if (query.status) {
        qb.andWhere('subscription.status = :status', {
          status: query.status,
        });
      }
      return qb;
    };

    const base = () =>
      applyFilters(
        this.subscriptionRepository
          .createQueryBuilder('subscription')
          .leftJoin('subscription.account', 'account')
          .leftJoin('account.profile', 'profile'),
      );

    const [total, rows, statusRows] = await Promise.all([
      base().getCount(),
      base()
        .leftJoin('subscription.payment', 'payment')
        .select('subscription.id', 'id')
        .addSelect('subscription.accountId', 'accountId')
        .addSelect('subscription.status', 'status')
        .addSelect('subscription.startDate', 'startDate')
        .addSelect('subscription.endDate', 'endDate')
        .addSelect('subscription.isActive', 'isActive')
        .addSelect('subscription.createdAt', 'createdAt')
        .addSelect('subscription.updatedAt', 'updatedAt')
        .addSelect('subscription.paymentId', 'paymentId')
        .addSelect('account.email', 'email')
        .addSelect('profile.id', 'userId')
        .addSelect('profile.fullName', 'fullName')
        .addSelect('payment.amount', 'paymentAmount')
        .addSelect('payment.currency', 'paymentCurrency')
        .addSelect('payment.status', 'paymentStatus')
        .orderBy('subscription.createdAt', 'DESC')
        .offset(skip)
        .limit(limit)
        .getRawMany(),
      this.subscriptionRepository
        .createQueryBuilder('subscription')
        .select('subscription.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .groupBy('subscription.status')
        .getRawMany<{ status: string; count: string }>(),
    ]);

    const now = new Date();
    const items = rows.map((row) => {
      const endDate = row.endDate ? new Date(row.endDate) : null;
      const isExpired = Boolean(endDate && endDate < now);
      const remainingDays = endDate
        ? Math.max(
            0,
            Math.ceil((endDate.getTime() - now.getTime()) / 86_400_000),
          )
        : 0;

      return {
        id: row.id,
        accountId: row.accountId,
        userId: row.userId,
        fullName: row.fullName ?? null,
        email: row.email,
        status: row.status,
        isActive: row.isActive,
        isExpired,
        startDate: row.startDate ?? null,
        endDate: row.endDate ?? null,
        remainingDays,
        paymentId: row.paymentId ?? null,
        paymentAmount:
          row.paymentAmount != null ? Number(row.paymentAmount) : null,
        paymentCurrency: row.paymentCurrency ?? null,
        paymentStatus: row.paymentStatus ?? null,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      };
    });

    const counts: Record<string, number> = {};
    statusRows.forEach((row) => {
      counts[row.status] = Number(row.count || 0);
    });

    return {
      status: true,
      message: items.length
        ? 'Get subscriptions successfully'
        : 'No subscription found',
      data: {
        items,
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        stats: {
          total: statusRows.reduce(
            (sum, row) => sum + Number(row.count || 0),
            0,
          ),
          active: counts[SubscriptionStatus.ACTIVE] ?? 0,
          expired: counts[SubscriptionStatus.EXPIRED] ?? 0,
          cancelled: counts[SubscriptionStatus.CANCELLED] ?? 0,
          pending: counts[SubscriptionStatus.PENDING] ?? 0,
        },
      },
    };
  }

  async updateSubscription(id: string, dto: UpdateAdminSubscriptionDto) {
    const subscription = await this.subscriptionRepository.findOne({
      where: { id },
    });
    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    const now = new Date();

    if (dto.extendDays != null) {
      const baseDate =
        subscription.endDate && new Date(subscription.endDate) > now
          ? new Date(subscription.endDate)
          : now;
      baseDate.setDate(baseDate.getDate() + dto.extendDays);
      subscription.startDate = subscription.startDate ?? new Date(now);
      subscription.endDate = baseDate;
      subscription.status = SubscriptionStatus.ACTIVE;
      subscription.isActive = true;
    }

    if (dto.endDate) {
      subscription.endDate = new Date(dto.endDate);
    }

    if (dto.status) {
      subscription.status = dto.status;
      if (
        dto.status === SubscriptionStatus.CANCELLED ||
        dto.status === SubscriptionStatus.EXPIRED
      ) {
        subscription.isActive = false;
      }
      if (dto.status === SubscriptionStatus.ACTIVE) {
        subscription.isActive = true;
        subscription.startDate = subscription.startDate ?? new Date(now);
        if (!subscription.endDate) {
          const end = new Date(now);
          end.setDate(end.getDate() + 30);
          subscription.endDate = end;
        }
      }
    }

    if (dto.isActive != null) {
      subscription.isActive = dto.isActive;
    }

    const saved = await this.subscriptionRepository.save(subscription);

    return {
      status: true,
      message: 'Subscription updated successfully',
      data: saved,
    };
  }

  /* ------------------------------- Analytics ------------------------------ */

  async analyticsSummary(query: AnalyticsRangeQueryDto) {
    const { start, end, days } = resolveRange(query.from, query.to);

    const [
      newUsers,
      totalUsers,
      sessionRow,
      revenueRow,
      totalRevenueRow,
      newEnrollments,
      completedEnrollments,
    ] = await Promise.all([
      this.accountRepository
        .createQueryBuilder('account')
        .where('account.role = :role', { role: AccountRole.USER })
        .andWhere('account.createdAt BETWEEN :start AND :end', { start, end })
        .getCount(),
      this.accountRepository.count({ where: { role: AccountRole.USER } }),
      this.sessionRepository
        .createQueryBuilder('session')
        .innerJoin('session.enrollment', 'enrollment')
        .select('COUNT(session.id)', 'sessions')
        .addSelect('COUNT(DISTINCT enrollment.accountId)', 'activeUsers')
        .where('session.completedAt BETWEEN :start AND :end', { start, end })
        .getRawOne<{ sessions: string; activeUsers: string }>(),
      this.paymentRepository
        .createQueryBuilder('payment')
        .select('COALESCE(SUM(payment.amount), 0)', 'revenue')
        .addSelect('COUNT(*)', 'transactions')
        .where('payment.status = :status', {
          status: PaymentStatus.COMPLETED,
        })
        .andWhere('payment.createdAt BETWEEN :start AND :end', { start, end })
        .getRawOne<{ revenue: string; transactions: string }>(),
      this.paymentRepository
        .createQueryBuilder('payment')
        .select('COALESCE(SUM(payment.amount), 0)', 'revenue')
        .where('payment.status = :status', {
          status: PaymentStatus.COMPLETED,
        })
        .getRawOne<{ revenue: string }>(),
      this.enrollmentRepository
        .createQueryBuilder('enrollment')
        .where('enrollment.createdAt BETWEEN :start AND :end', { start, end })
        .getCount(),
      this.enrollmentRepository
        .createQueryBuilder('enrollment')
        .where('enrollment.status = :status', {
          status: EnrollmentStatus.COMPLETED,
        })
        .andWhere('enrollment.completedAt BETWEEN :start AND :end', {
          start,
          end,
        })
        .getCount(),
    ]);

    const sessions = Number(sessionRow?.sessions || 0);
    const activeUsers = Number(sessionRow?.activeUsers || 0);

    return {
      status: true,
      message: 'Get analytics summary successfully',
      data: {
        range: { from: toDateKey(start), to: toDateKey(end), days },
        newUsers,
        totalUsers,
        activeUsers,
        sessions,
        avgSessionsPerActiveUser:
          activeUsers > 0 ? Number((sessions / activeUsers).toFixed(1)) : 0,
        revenue: Number(revenueRow?.revenue || 0),
        transactions: Number(revenueRow?.transactions || 0),
        totalRevenue: Number(totalRevenueRow?.revenue || 0),
        newEnrollments,
        completedEnrollments,
      },
    };
  }

  async analyticsRevenue(query: AnalyticsRangeQueryDto) {
    const { start, end } = resolveRange(query.from, query.to);
    const granularity = query.granularity ?? 'day';

    const truncUnit =
      granularity === 'month'
        ? 'month'
        : granularity === 'week'
          ? 'week'
          : 'day';

    const [rows, byType, byMethod] = await Promise.all([
      this.paymentRepository
        .createQueryBuilder('payment')
        .select(
          `to_char(date_trunc('${truncUnit}', payment.created_at), 'YYYY-MM-DD')`,
          'period',
        )
        .addSelect('COALESCE(SUM(payment.amount), 0)', 'revenue')
        .addSelect('COUNT(*)', 'transactions')
        .where('payment.status = :status', {
          status: PaymentStatus.COMPLETED,
        })
        .andWhere('payment.createdAt BETWEEN :start AND :end', { start, end })
        .groupBy('period')
        .orderBy('period', 'ASC')
        .getRawMany<{ period: string; revenue: string; transactions: string }>(),
      this.paymentRepository
        .createQueryBuilder('payment')
        .select('payment.paymentType', 'type')
        .addSelect('COALESCE(SUM(payment.amount), 0)', 'revenue')
        .addSelect('COUNT(*)', 'count')
        .where('payment.status = :status', {
          status: PaymentStatus.COMPLETED,
        })
        .andWhere('payment.createdAt BETWEEN :start AND :end', { start, end })
        .groupBy('payment.paymentType')
        .getRawMany<{ type: string; revenue: string; count: string }>(),
      this.paymentRepository
        .createQueryBuilder('payment')
        .select('payment.paymentMethod', 'method')
        .addSelect('COALESCE(SUM(payment.amount), 0)', 'revenue')
        .addSelect('COUNT(*)', 'count')
        .where('payment.status = :status', {
          status: PaymentStatus.COMPLETED,
        })
        .andWhere('payment.createdAt BETWEEN :start AND :end', { start, end })
        .groupBy('payment.paymentMethod')
        .getRawMany<{ method: string; revenue: string; count: string }>(),
    ]);

    const revenueMap = new Map(
      rows.map((row) => [
        row.period,
        {
          revenue: Number(row.revenue || 0),
          transactions: Number(row.transactions || 0),
        },
      ]),
    );

    const points: { date: string; revenue: number; transactions: number }[] =
      [];
    let cursor = startOfPeriod(start, granularity);
    const endDate = startOfPeriod(end, granularity);

    while (cursor <= endDate) {
      const key = toDateKey(cursor);
      const entry = revenueMap.get(key);
      points.push({
        date: key,
        revenue: entry?.revenue ?? 0,
        transactions: entry?.transactions ?? 0,
      });
      cursor = nextPeriod(cursor, granularity);
    }

    const totalRevenue = points.reduce((sum, point) => sum + point.revenue, 0);
    const totalTransactions = points.reduce(
      (sum, point) => sum + point.transactions,
      0,
    );

    return {
      status: true,
      message: 'Get revenue analytics successfully',
      data: {
        range: { from: toDateKey(start), to: toDateKey(end) },
        granularity,
        currency: 'USD',
        points,
        totals: {
          revenue: totalRevenue,
          transactions: totalTransactions,
          average:
            totalTransactions > 0
              ? Number((totalRevenue / totalTransactions).toFixed(2))
              : 0,
        },
        byType: byType.map((row) => ({
          type: row.type,
          revenue: Number(row.revenue || 0),
          count: Number(row.count || 0),
        })),
        byMethod: byMethod.map((row) => ({
          method: row.method,
          revenue: Number(row.revenue || 0),
          count: Number(row.count || 0),
        })),
      },
    };
  }

  async analyticsCohorts(months = 6) {
    const safeMonths = Math.min(Math.max(months, 1), 24);

    const rows = await this.dataSource.query(
      `
      WITH cohort AS (
        SELECT account.id, date_trunc('month', account.created_at) AS cohort_month
        FROM accounts account
        WHERE account.role = $1
      ),
      cohort_size AS (
        SELECT cohort_month, COUNT(*)::int AS size
        FROM cohort
        GROUP BY cohort_month
      ),
      activity AS (
        SELECT cohort.cohort_month,
               date_trunc('month', session.completed_at) AS active_month,
               COUNT(DISTINCT cohort.id)::int AS users
        FROM cohort
        JOIN enrollments enrollment ON enrollment.account_id = cohort.id
        JOIN enrollment_sessions session ON session.enrollment_id = enrollment.id
        WHERE session.completed_at IS NOT NULL
        GROUP BY 1, 2
      )
      SELECT to_char(size.cohort_month, 'YYYY-MM') AS cohort,
             size.size,
             COALESCE(
               json_agg(
                 json_build_object(
                   'month', to_char(activity.active_month, 'YYYY-MM'),
                   'users', activity.users
                 )
               ) FILTER (WHERE activity.active_month IS NOT NULL),
               '[]'
             ) AS activity
      FROM cohort_size size
      LEFT JOIN activity ON activity.cohort_month = size.cohort_month
      GROUP BY size.cohort_month, size.size
      ORDER BY size.cohort_month DESC
      LIMIT $2
      `,
      [AccountRole.USER, safeMonths],
    );

    const now = new Date();
    const currentMonth = startOfMonth(now);

    const cohorts = rows.map((row: any) => {
      const size = Number(row.size || 0);
      const cohortStart = new Date(`${row.cohort}-01T00:00:00`);
      const activity = Array.isArray(row.activity) ? row.activity : [];
      const activityMap = new Map<string, number>(
        activity.map((item: any) => [item.month, Number(item.users || 0)]),
      );

      const cells: {
        offset: number;
        month: string;
        users: number;
        rate: number;
      }[] = [];

      for (let offset = 0; offset < safeMonths; offset += 1) {
        const month = addMonths(cohortStart, offset);
        if (month > currentMonth) break;
        // M0 = tháng đăng ký → luôn 100%; các tháng sau tính theo hoạt động.
        const users =
          offset === 0 ? size : activityMap.get(toMonthKey(month)) ?? 0;
        cells.push({
          offset,
          month: toMonthKey(month),
          users,
          rate: size > 0 ? Math.round((users / size) * 100) : 0,
        });
      }

      return { key: row.cohort, size, cells };
    });

    const averages: { offset: number; rate: number }[] = [];
    for (let offset = 0; offset < safeMonths; offset += 1) {
      const values = cohorts
        .map((cohort: any) => cohort.cells[offset])
        .filter(Boolean) as { rate: number }[];
      if (!values.length) continue;
      averages.push({
        offset,
        rate: Math.round(
          values.reduce((sum, cell) => sum + cell.rate, 0) / values.length,
        ),
      });
    }

    return {
      status: true,
      message: 'Get cohort analytics successfully',
      data: {
        months: safeMonths,
        currentMonth: toMonthKey(currentMonth),
        cohorts,
        averages,
      },
    };
  }
}
