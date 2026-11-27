import { useQuery } from "@tanstack/react-query";
import { fetchApi } from "@/lib/api";

/* ---------- Types ---------- */

export interface ProgressSummary {
  totalWorkouts: number;
  totalMinutes: number;
  totalCalories: number;
  workoutsThisWeek: number;
}

export interface WeeklyStatItem {
  day: string;
  workouts: number;
  calories: number;
}

export interface MonthlyStatItem {
  week: string;
  minutes: number;
}

export interface SessionItem {
  id: string;
  date: string;
  workoutId: string;
  workoutName: string;
  duration: number; // seconds
  calories: number;
  dayNumber?: number;
  weekNumber?: number;
}

/* ---------- Query keys ---------- */

export const progressKeys = {
  all: ["progress"] as const,
  summary: () => [...progressKeys.all, "summary"] as const,
  weekly: (week: string) => [...progressKeys.all, "weekly", week] as const,
  monthly: () => [...progressKeys.all, "monthly"] as const,
  recent: () => [...progressKeys.all, "recent"] as const,
};

/** Monday của tuần hiện tại, dạng YYYY-MM-DD (theo giờ local, không qua UTC) */
export function getCurrentWeekMonday(): string {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun
  const diffToMonday = day === 0 ? 6 : day - 1;
  const monday = new Date(now);
  monday.setDate(now.getDate() - diffToMonday);

  const year = monday.getFullYear();
  const month = String(monday.getMonth() + 1).padStart(2, "0");
  const date = String(monday.getDate()).padStart(2, "0");

  return `${year}-${month}-${date}`;
}

/* ---------- Hooks ---------- */

export function useProgressSummary(enabled = true) {
  return useQuery<ProgressSummary>({
    queryKey: progressKeys.summary(),
    queryFn: () => fetchApi<ProgressSummary>("/progress/summary"),
    enabled,
    staleTime: 0,
  });
}

export function useWeeklyStats(enabled = true) {
  const week = getCurrentWeekMonday();

  return useQuery<WeeklyStatItem[]>({
    queryKey: progressKeys.weekly(week),
    queryFn: () =>
      fetchApi<WeeklyStatItem[]>(
        `/progress/weekly?week=${week}`,
      ),
    enabled,
    staleTime: 0,
  });
}

export function useMonthlyStats(enabled = true) {
  return useQuery<MonthlyStatItem[]>({
    queryKey: progressKeys.monthly(),
    queryFn: () =>
      fetchApi<MonthlyStatItem[]>("/progress/last-4-weeks"),
    enabled,
    staleTime: 0,
  });
}

export function useRecentSessions(enabled = true) {
  return useQuery<SessionItem[]>({
    queryKey: progressKeys.recent(),
    queryFn: () =>
      fetchApi<SessionItem[]>("/progress/recent-sessions?limit=5"),
    enabled,
    staleTime: 0,
  });
}