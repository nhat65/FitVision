import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchApi } from '@/lib/api';
import type { ExerciseItem } from './useExercises';

export interface PlanExerciseItem {
  id?: string;
  planId?: string;
  exerciseId: string;
  dayOfWeek: string;
  order: number;
  sets: number;
  reps: string;
  restTime: number;
  exercise?: ExerciseItem;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProgramItem {
  id: string;
  name: string;
  description: string;
  goals: string[];
  totalDays: number;
  durationWeeks: number;
  durationPerSession: string;
  caloriesPerSession: number;
  difficulty: string;
  sessionsPerWeek?: number;
  imageUrl?: string | null;
  imagePublicId?: string | null;
  isPremium?: boolean | null;
  price?: number | null;
  aiMonitoringFee?: number | null;
  creatorId?: string;
  createdBy?: string | null;
  updatedBy?: string | null;
  planExercises?: PlanExerciseItem[];
  exerciseCount?: number;
  createdAt?: string;
  updatedAt?: string;
  enrolledUsers?: number;
  completionRate?: number;
  averageRating?: number;
}

export interface CreateProgramInput {
  name: string;
  description: string;
  goals: string[];
  totalDays: number;
  durationWeeks: number;
  durationPerSession: string;
  caloriesPerSession: number;
  difficulty: string;
  sessionsPerWeek: number;
  imageUrl?: string | null;
  imagePublicId?: string | null;
  planExercises: {
    exerciseId: string;
    dayOfWeek: string;
    order: number;
    sets: number;
    reps: string;
    restTime: number;
  }[];
}

export interface UpdateProgramInput extends Partial<CreateProgramInput> {
  id: string;
}

export interface UpdatePricingInput {
  id: string;
  isPremium: boolean;
  price: number;
  aiMonitoringFee: number;
}

export interface ProgramParticipant {
  enrollmentId: string;
  accountId: string;
  profileId?: string | null;
  fullName?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  status: string;
  startDate?: string;
  currentWeek?: number;
  totalWeeks?: number;
  completedAt?: string | null;
  enrolledAt?: string;
  completedSessions: number;
  totalSessions: number;
  progressPercent: number;
  lastActive?: string | null;
}

export interface ProgramActivityItem {
  id: string;
  type: 'session' | 'enrollment';
  timestamp: string;
  accountId?: string;
  profileId?: string | null;
  fullName?: string | null;
  email?: string | null;
  dayNumber?: number;
  weekNumber?: number;
  totalCalories?: number;
  totalTimeSeconds?: number;
  status?: string;
}

export interface ProgramActivityResponse {
  planId: string;
  planName: string;
  totalSessions: number;
  participants: ProgramParticipant[];
  recentActivities: ProgramActivityItem[];
}

// 1. Hook lấy danh sách tất cả workout programs
export function usePrograms() {
  return useQuery<ProgramItem[]>({
    queryKey: ['programs'],
    queryFn: () => fetchApi<ProgramItem[]>('/programs'),
  });
}

// 2. Hook lấy chi tiết 1 program theo ID
export function useProgram(id: string | null | undefined) {
  return useQuery<ProgramItem>({
    queryKey: ['programs', id],
    queryFn: () => fetchApi<ProgramItem>(`/programs/${id}`),
    enabled: Boolean(id),
  });
}

// 2.0. Người tham gia + hoạt động gần đây của chương trình (Admin)
export function useProgramActivity(id: string | null | undefined) {
  return useQuery<ProgramActivityResponse>({
    queryKey: ['programs', id, 'activity'],
    queryFn: () =>
      fetchApi<ProgramActivityResponse>(`/programs/${id}/activity`),
    enabled: Boolean(id),
  });
}

// 2.1. Lấy chi tiết program theo nhu cầu (imperative), dùng chung cache với useProgram.
// Dùng cho các handler như mở modal Edit mà không cần gọi fetchApi trực tiếp trong page.
export function useFetchProgramDetail() {
  const queryClient = useQueryClient();

  return useCallback(
    (id: string) =>
      queryClient.fetchQuery<ProgramItem>({
        queryKey: ['programs', id],
        queryFn: () => fetchApi<ProgramItem>(`/programs/${id}`),
        staleTime: 0,
      }),
    [queryClient]
  );
}

// 3. Hook tạo mới program kèm danh sách bài tập theo ngày
export function useCreateProgram() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (newProgram: CreateProgramInput) =>
      fetchApi<{ status: boolean; message: string }>('/programs', {
        method: 'POST',
        body: JSON.stringify(newProgram),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['programs'] });
    },
  });
}

// 4. Hook cập nhật program
export function useUpdateProgram() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateProgramInput) =>
      fetchApi<{ status: boolean; message: string }>(`/programs/${data.id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      if (variables.id) {
        queryClient.invalidateQueries({ queryKey: ['programs', variables.id] });
      }
    },
  });
}

// 5. Hook xóa program
export function useDeleteProgram() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      fetchApi<{ status: boolean; message: string }>(`/programs/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['programs'] });
    },
  });
}

// 6. Hook cập nhật giá cho program
export function useUpdateProgramPricing() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...pricingData }: UpdatePricingInput) =>
      fetchApi<{ status: boolean; message: string }>(
        `/programs/${id}/pricing`,
        {
          method: 'PUT',
          body: JSON.stringify(pricingData),
        }
      ),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['pricings'] });
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      if (variables.id) {
        queryClient.invalidateQueries({ queryKey: ['programs', variables.id] });
      }
    },
  });
}

// 7. Hook lấy danh sách giá các program
export function useProgramPricings() {
  return useQuery<ProgramItem[]>({
    queryKey: ['pricings'],
    queryFn: () => fetchApi<ProgramItem[]>('/programs/pricing'),
  });
}

// 8. Hook lấy danh sách bài tập của một program theo ngày trong tuần
export function usePlanExercises(
  planId: string | null | undefined,
  dayOfWeek: string | null | undefined
) {
  return useQuery<PlanExerciseItem[]>({
    queryKey: ['plan-exercises', planId, dayOfWeek],
    queryFn: () =>
      fetchApi<PlanExerciseItem[]>(
        `/programs/${planId}/exercises?dayOfWeek=${encodeURIComponent(dayOfWeek!)}`
      ),
    enabled: Boolean(planId && dayOfWeek),
  });
}

