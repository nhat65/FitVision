import { DayOfWeek } from '@/common/enums';
import type { WorkoutPlan } from '@/entities/workout-plan.entity';

const WEEK_DAYS: DayOfWeek[] = [
  DayOfWeek.MONDAY,
  DayOfWeek.TUESDAY,
  DayOfWeek.WEDNESDAY,
  DayOfWeek.THURSDAY,
  DayOfWeek.FRIDAY,
  DayOfWeek.SATURDAY,
  DayOfWeek.SUNDAY,
];

type PlanLike = Pick<
  WorkoutPlan,
  'totalDays' | 'durationWeeks' | 'sessionsPerWeek' | 'planExercises'
>;

/**
 * Tổng số buổi tập dự kiến của 1 plan.
 * Ưu tiên lịch thực tế trong `Plan_Exercises`; fallback về metadata.
 */
export function getPlanTotals(plan?: PlanLike | null) {
  const totalDays = plan?.totalDays ?? 30;
  const weeks =
    plan?.durationWeeks && plan.durationWeeks > 0
      ? plan.durationWeeks
      : Math.ceil(totalDays / 7);

  const trainingDays = new Set(
    (plan?.planExercises ?? []).map((item) => item.dayOfWeek),
  );

  const sessionsPerWeek =
    trainingDays.size > 0 ? trainingDays.size : plan?.sessionsPerWeek || 3;

  let totalSessions: number;
  if (trainingDays.size > 0) {
    totalSessions = 0;
    for (let index = 0; index < totalDays; index += 1) {
      if (trainingDays.has(WEEK_DAYS[index % 7])) {
        totalSessions += 1;
      }
    }
  } else {
    totalSessions = weeks * sessionsPerWeek;
  }

  return { sessionsPerWeek, weeks, totalSessions };
}
