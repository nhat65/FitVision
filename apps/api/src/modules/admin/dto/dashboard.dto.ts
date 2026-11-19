export interface DashboardStatsDto {
  totalUsers: number;
  activeUsers: number;
  totalWorkoutsSessions: number;
}

export interface UserActivityDto {
  userName: string;
  email: string;
  workoutsSessions: number;
  currentProgram: string | null;
  lastActive: Date | null;
}

export interface ProgramStatsDto {
  programName: string;
  enrolledUsers: number;
  completionRate: number;
  averageRating: number | null; // chưa có bảng Rating
}

export interface ExerciseStatsDto {
  exerciseName: string;
  timesPerformed: number; // ước tính từ plan, không phải log thực tế
  averageReps: number | null;
}

export interface AdminDashboardDto {
  stats: DashboardStatsDto;
  userActivity: UserActivityDto[];
  programs: ProgramStatsDto[];
  exercises: ExerciseStatsDto[];
}

/** Loại hoạt động gần đây, FE tự dịch sang vi/en. */
export type RecentActivityType =
  | 'workout_completed'
  | 'program_joined'
  | 'program_completed'
  | 'user_joined';

export interface RecentActivityItemDto {
  id: string;
  userId: string | null;
  fullName: string;
  type: RecentActivityType;
  details: string | null;
  timestamp: Date;
}

export interface DashboardOverviewStatsDto {
  totalUsers: number;
  activeUsers: number;
  totalPrograms: number;
  totalExercises: number;
  totalWorkoutsSessions: number;
  newUsers7d: number;
  newUsers30d: number;
  totalRevenue: number;
  monthlyRevenue: number;
  /** Số user đã hoàn thành ít nhất 1 buổi tập trong 30 ngày gần nhất. */
  engagedUsers30d: number;
}

export interface TopProgramDto {
  programId: string;
  programName: string;
  enrolledUsers: number;
  completionRate: number;
}

export interface DashboardOverviewDto {
  stats: DashboardOverviewStatsDto;
  recentActivity: RecentActivityItemDto[];
  topPrograms: TopProgramDto[];
}

export interface ActivityTrendPointDto {
  /** YYYY-MM-DD */
  date: string;
  sessions: number;
}

export interface ActivityTrendDto {
  days: number;
  totalSessions: number;
  averagePerDay: number;
  points: ActivityTrendPointDto[];
}
