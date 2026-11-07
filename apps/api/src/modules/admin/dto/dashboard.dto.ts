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
