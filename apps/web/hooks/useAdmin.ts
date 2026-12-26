import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '@/lib/api';

// --- Types ---

export interface DashboardOverviewStats {
  totalUsers: number;
  activeUsers: number;
  totalPrograms: number;
  totalExercises: number;
  totalWorkoutsSessions: number;
  newUsers7d: number;
  newUsers30d: number;
  totalRevenue: number;
  monthlyRevenue: number;
  engagedUsers30d: number;
}

export type RecentActivityType =
  | 'workout_completed'
  | 'program_joined'
  | 'program_completed'
  | 'user_joined';

export interface RecentActivityItem {
  id: string;
  userId: string | null;
  fullName: string;
  type: RecentActivityType;
  details: string | null;
  timestamp: string;
}

export interface TopProgram {
  programId: string;
  programName: string;
  enrolledUsers: number;
  completionRate: number;
}

export interface DashboardOverview {
  stats: DashboardOverviewStats;
  recentActivity: RecentActivityItem[];
  topPrograms: TopProgram[];
}

export interface ActivityTrendPoint {
  date: string;
  sessions: number;
}

export interface ActivityTrend {
  days: number;
  totalSessions: number;
  averagePerDay: number;
  points: ActivityTrendPoint[];
}

export interface DashboardAttention {
  pendingPayments: { count: number; amount: number };
  pendingSubscriptions: { count: number };
  expiringSubscriptions: { count: number; days: number };
  homepage: { expertCount: number; featuredCount: number };
}

// --- Analytics Types ---

export interface AnalyticsStats {
  totalUsers: number;
  activeUsers: number;
  totalWorkoutsSessions: number;
}

export interface AnalyticsUserActivity {
  userName: string;
  email: string;
  workoutsSessions: number;
  currentProgram: string | null;
  lastActive: string;
}

export interface AnalyticsProgramStat {
  programName: string;
  enrolledUsers: number;
  completionRate: number;
  averageRating: number;
}

export interface AnalyticsExerciseStat {
  exerciseName: string;
  timesPerformed: number;
  averageReps: number;
}

export interface AnalyticsData {
  stats: AnalyticsStats;
  userActivity: AnalyticsUserActivity[];
  programs: AnalyticsProgramStat[];
  exercises: AnalyticsExerciseStat[];
}

// --- Hooks ---

/** Lấy thống kê tổng quan admin dashboard */
export function useAdminDashboard() {
  return useQuery<DashboardOverview>({
    queryKey: ['admin', 'dashboard-stats'],
    queryFn: () => fetchApi('/admin/stats'),
  });
}

/** Chuỗi hoạt động tập luyện theo ngày (mặc định 14 ngày) */
export function useAdminActivity(days = 14) {
  return useQuery<ActivityTrend>({
    queryKey: ['admin', 'activity', days],
    queryFn: () => fetchApi(`/admin/activity?days=${days}`),
  });
}

/** Việc cần admin xử lý (thanh toán/gói tập chờ, gói sắp hết hạn, cấu hình trang chủ) */
export function useAdminAttention() {
  return useQuery<DashboardAttention>({
    queryKey: ['admin', 'attention'],
    queryFn: () => fetchApi('/admin/attention'),
  });
}

/** Lấy dữ liệu analytics chi tiết */
export function useAdminAnalytics(params?: {
  activityLimit?: number;
  programLimit?: number;
  exerciseLimit?: number;
}) {
  const searchParams = new URLSearchParams();
  if (params?.activityLimit != null)
    searchParams.set('activityLimit', String(params.activityLimit));
  if (params?.programLimit != null)
    searchParams.set('programLimit', String(params.programLimit));
  if (params?.exerciseLimit != null)
    searchParams.set('exerciseLimit', String(params.exerciseLimit));

  const query = searchParams.toString();
  const url = query ? `/admin/analytics?${query}` : '/admin/analytics';

  return useQuery<AnalyticsData>({
    queryKey: ['admin', 'analytics', params],
    queryFn: () => fetchApi(url),
  });
}

/* ---------------------------- Analytics nâng cao --------------------------- */

export type AnalyticsGranularity = 'day' | 'week' | 'month';

export interface AnalyticsRangeParams {
  from?: string;
  to?: string;
  granularity?: AnalyticsGranularity;
  months?: number;
}

export interface AnalyticsSummary {
  range: { from: string; to: string; days: number };
  newUsers: number;
  totalUsers: number;
  activeUsers: number;
  sessions: number;
  avgSessionsPerActiveUser: number;
  revenue: number;
  transactions: number;
  totalRevenue: number;
  newEnrollments: number;
  completedEnrollments: number;
}

export interface RevenuePoint {
  date: string;
  revenue: number;
  transactions: number;
}

export interface RevenueBreakdown {
  revenue: number;
  count: number;
}

export interface RevenueAnalytics {
  range: { from: string; to: string };
  granularity: AnalyticsGranularity;
  currency: string;
  points: RevenuePoint[];
  totals: { revenue: number; transactions: number; average: number };
  byType: (RevenueBreakdown & { type: string })[];
  byMethod: (RevenueBreakdown & { method: string })[];
}

export interface CohortCell {
  offset: number;
  month: string;
  users: number;
  rate: number;
}

export interface CohortRow {
  key: string;
  size: number;
  cells: CohortCell[];
}

export interface CohortAnalytics {
  months: number;
  currentMonth: string;
  cohorts: CohortRow[];
  averages: { offset: number; rate: number }[];
}

function analyticsQuery(params: AnalyticsRangeParams = {}) {
  const search = new URLSearchParams();
  if (params.from) search.set('from', params.from);
  if (params.to) search.set('to', params.to);
  if (params.granularity) search.set('granularity', params.granularity);
  if (params.months != null) search.set('months', String(params.months));
  const query = search.toString();
  return query ? `?${query}` : '';
}

export function useAdminAnalyticsSummary(params: AnalyticsRangeParams = {}) {
  return useQuery<AnalyticsSummary>({
    queryKey: ['admin', 'analytics-summary', params],
    queryFn: () =>
      fetchApi<AnalyticsSummary>(`/admin/analytics/summary${analyticsQuery(params)}`),
    placeholderData: (previous) => previous,
  });
}

export function useAdminRevenue(params: AnalyticsRangeParams = {}) {
  return useQuery<RevenueAnalytics>({
    queryKey: ['admin', 'analytics-revenue', params],
    queryFn: () =>
      fetchApi<RevenueAnalytics>(`/admin/analytics/revenue${analyticsQuery(params)}`),
    placeholderData: (previous) => previous,
  });
}

export function useAdminCohorts(months = 6) {
  return useQuery<CohortAnalytics>({
    queryKey: ['admin', 'analytics-cohorts', months],
    queryFn: () =>
      fetchApi<CohortAnalytics>(
        `/admin/analytics/cohorts${analyticsQuery({ months })}`,
      ),
    placeholderData: (previous) => previous,
  });
}
