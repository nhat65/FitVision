import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchApi } from '@/lib/api';
import type { ProgramItem } from './usePrograms';

/* ---------- Types ---------- */

export interface EnrollmentSessionItem {
  id: string;
  enrollmentId: string;
  dayNumber: number;
  weekNumber: number;
  totalCalories: number;
  totalTimeSeconds: number;
  completedAt: string | null;
}

export interface EnrollmentItem {
  id: string;
  accountId: string;
  planId: string;
  status: 'active' | 'completed' | 'paused' | 'dropped' | string;
  startDate: string;
  currentWeek: number;
  completedAt: string | null;
  notes: string | null;
  /** Các số ngày đã hoàn thành (BE tính sẵn) */
  completedDays?: number[];
  completedSessions?: number;
  totalSessions?: number;
  sessionsPerWeek?: number;
  totalWeeks?: number;
  progressPercentage?: number;
  sessions?: EnrollmentSessionItem[];
  plan?: ProgramItem;
}

/* ---------- Query keys (tập trung một chỗ để invalidate cho dễ) ---------- */

export const enrollmentKeys = {
  all: ['enrollments'] as const,
  mine: () => [...enrollmentKeys.all, 'mine'] as const,
  completedDays: (planId: string | null | undefined) =>
    [...enrollmentKeys.all, 'completed-days', planId] as const,
  myPrograms: () => [...enrollmentKeys.all, 'my-programs'] as const,
};

/* ---------- Helper dùng chung cho mọi trang ---------- */

// Payload: data[].sessions[] -> danh sách dayNumber đã hoàn thành
export function extractCompletedDays(
  enrollments: EnrollmentItem[] = [],
): number[] {
  const days = enrollments
    .flatMap((e) => e.sessions ?? [])
    .filter((session) => session.completedAt)
    .map((session) => Number(session.dayNumber))
    .filter((n) => Number.isFinite(n));

  return Array.from(new Set(days));
}

/* ---------- Queries ---------- */

// Danh sách enrollment của user hiện tại. Truyền enabled=false khi chưa đăng nhập.
export function useMyEnrollments(enabled = true) {
  return useQuery<EnrollmentItem[]>({
    queryKey: enrollmentKeys.mine(),
    queryFn: () => fetchApi<EnrollmentItem[]>('/enrollments/me'),
    enabled,
  });
}

// Các ngày đã hoàn thành của 1 plan -> trả thẳng number[]
export function useCompletedDays(
  planId: string | null | undefined,
  enabled = true,
) {
  return useQuery<number[]>({
    queryKey: enrollmentKeys.completedDays(planId),
    queryFn: async () => {
      const enrollments = await fetchApi<EnrollmentItem[]>('/enrollments/me');
      const enrollment = enrollments.find((item) => item.planId === planId);
      if (!enrollment) {
        return [];
      }
      return fetchApi<number[]>(
        `/enrollments/${enrollment.id}/completed-days`,
      );
    },
    enabled: Boolean(planId) && enabled,
    staleTime: 0, // tiến độ cần luôn mới, không dùng staleTime 3 phút mặc định
  });
}

// Dành cho trang /my-programs
export function useMyPrograms(enabled = true) {
  return useQuery<EnrollmentItem[]>({
    queryKey: enrollmentKeys.myPrograms(),
    queryFn: () => fetchApi<EnrollmentItem[]>('/enrollments/me'),
    enabled,
    staleTime: 0,
  });
}

/* ---------- Mutations ---------- */

export function useEnroll() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (planId: string) =>
      fetchApi<{ status: boolean; message: string }>('/enrollments', {
        method: 'POST',
        body: JSON.stringify({ planId }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: enrollmentKeys.all });
    },
  });
}

export interface CompleteDayInput {
  planId: string;
  dayNumber: number;
  totalCalories: number;
  totalTimeSeconds: number;
}

export function useCompleteDay() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ planId, ...data }: CompleteDayInput) =>
      fetchApi<{ status: boolean; message: string }>(
        `/enrollments/${planId}/sessions`,
        {
          method: 'POST',
          body: JSON.stringify(data),
        },
      ),
    onSuccess: (_, variables) => {
      // Làm mới tiến độ của plan này và danh sách my-programs
      queryClient.invalidateQueries({
        queryKey: enrollmentKeys.completedDays(variables.planId),
      });
      queryClient.invalidateQueries({ queryKey: enrollmentKeys.mine() });
      queryClient.invalidateQueries({ queryKey: enrollmentKeys.myPrograms() });
    },
  });
}
