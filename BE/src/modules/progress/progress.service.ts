import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Enrollment } from '@/entities/enrollment.entity';
import { EnrollmentSession } from '@/entities/enrollment-session.entity';

@Injectable()
export class ProgressService {
  private readonly logger = new Logger(ProgressService.name);

  constructor(
    @InjectRepository(Enrollment)
    private readonly enrollmentRepository: Repository<Enrollment>,
    @InjectRepository(EnrollmentSession)
    private readonly sessionRepository: Repository<EnrollmentSession>,
  ) {}

  async getSummary(accountId: string) {
    const sessions = await this.getCompletedSessions(accountId);

    const totalWorkouts = sessions.length;
    const totalSeconds = sessions.reduce(
      (sum, session) => sum + (session.totalTimeSeconds || 0),
      0,
    );
    const totalCalories = sessions.reduce(
      (sum, session) => sum + (session.totalCalories || 0),
      0,
    );

    const { start, end } = this.currentWeekRange();
    const workoutsThisWeek = sessions.filter(
      (session) =>
        session.completedAt &&
        new Date(session.completedAt) >= start &&
        new Date(session.completedAt) <= end,
    ).length;

    return {
      status: true,
      message: 'Get progress summary successfully',
      data: {
        totalWorkouts,
        totalMinutes: Math.floor(totalSeconds / 60),
        totalCalories,
        workoutsThisWeek,
      },
    };
  }

  async getWeeklyStats(accountId: string, weekDate?: string) {
    const date = weekDate ? new Date(weekDate) : new Date();
    if (Number.isNaN(date.getTime())) {
      return {
        status: false,
        message: 'Invalid date format. Use YYYY-MM-DD',
        data: [],
      };
    }

    // Tuần tính từ Thứ 2 → Chủ nhật
    const startDate = new Date(date);
    const dayOfWeek = startDate.getDay(); // 0 = Chủ nhật
    const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startDate.setDate(startDate.getDate() - diffToMonday);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6);
    endDate.setHours(23, 59, 59, 999);

    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const weekData = dayNames.map((day) => ({ day, workouts: 0, calories: 0 }));

    const sessions = (await this.getCompletedSessions(accountId)).filter(
      (session) =>
        session.completedAt &&
        new Date(session.completedAt) >= startDate &&
        new Date(session.completedAt) <= endDate,
    );

    sessions.forEach((session) => {
      const jsDay = new Date(session.completedAt as Date).getDay();
      const index = (jsDay + 6) % 7; // Mon = 0 ... Sun = 6
      weekData[index].workouts += 1;
      weekData[index].calories += session.totalCalories || 0;
    });

    return {
      status: true,
      message: sessions.length
        ? 'Get weekly stats successfully'
        : 'No workout this week',
      data: weekData,
    };
  }

  async getLast4WeeksStats(accountId: string) {
    const weeks = [3, 2, 1, 0].map((weeksAgo) => {
      const start = this.weekStart(weeksAgo);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);

      return {
        start,
        end,
        week: start.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
        seconds: 0,
      };
    });

    const sessions = (await this.getCompletedSessions(accountId)).filter(
      (session) =>
        session.completedAt && new Date(session.completedAt) >= weeks[0].start,
    );

    sessions.forEach((session) => {
      const completedAt = new Date(session.completedAt as Date);
      const bucket = weeks.find(
        (week) => completedAt >= week.start && completedAt <= week.end,
      );
      if (bucket) {
        bucket.seconds += session.totalTimeSeconds || 0;
      }
    });

    return {
      status: true,
      message: sessions.length
        ? 'Get last 4 weeks stats successfully'
        : 'No completed workouts yet',
      data: weeks.map(({ week, seconds }) => ({
        week,
        minutes: Math.ceil(seconds / 60),
      })),
    };
  }

  async getRecentSessions(accountId: string, limit = 5) {
    const safeLimit = Math.min(Math.max(Number(limit) || 5, 1), 50);

    const sessions = await this.sessionRepository
      .createQueryBuilder('session')
      .innerJoinAndSelect('session.enrollment', 'enrollment')
      .innerJoinAndSelect('enrollment.plan', 'plan')
      .where('enrollment.accountId = :accountId', { accountId })
      .andWhere('session.completedAt IS NOT NULL')
      .orderBy('session.completedAt', 'DESC')
      .limit(safeLimit)
      .getMany();

    return {
      status: true,
      message: sessions.length
        ? 'Get recent sessions successfully'
        : 'No completed workouts yet',
      data: sessions.map((session) => this.toSessionItem(session)),
    };
  }

  private async getCompletedSessions(accountId: string) {
    return this.sessionRepository
      .createQueryBuilder('session')
      .innerJoin('session.enrollment', 'enrollment')
      .where('enrollment.accountId = :accountId', { accountId })
      .andWhere('session.completedAt IS NOT NULL')
      .getMany();
  }

  private toSessionItem(session: EnrollmentSession) {
    return {
      id: session.id,
      date: session.completedAt?.toISOString() ?? null,
      workoutId: session.enrollment?.planId ?? null,
      workoutName: session.enrollment?.plan?.name ?? 'Unknown',
      duration: session.totalTimeSeconds || 0,
      calories: session.totalCalories || 0,
      dayNumber: session.dayNumber,
      weekNumber: session.weekNumber,
    };
  }

  private currentWeekRange() {
    const start = this.weekStart(0);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  /** Thứ 2 của tuần cách tuần hiện tại `weeksAgo` tuần. */
  private weekStart(weeksAgo: number) {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Chủ nhật
    const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const monday = new Date(now);
    monday.setDate(now.getDate() - diffToMonday - weeksAgo * 7);
    monday.setHours(0, 0, 0, 0);
    return monday;
  }
}
