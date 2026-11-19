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
