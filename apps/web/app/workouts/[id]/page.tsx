"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Flame,
  Play,
  Target,
  Calendar,
  CheckCircle2,
  Coffee,
  Dumbbell,
  Lock,
  type LucideIcon,
} from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PricingModal } from "@/components/payment/pricing-modal";
import { getCurrentUser, type UserProfile } from "@/lib/user-store";
import { difficultyColors } from "@/lib/workout-data";
import { useProgram, usePrograms, type ProgramItem } from "@/hooks/usePrograms";
import {
  useMyEnrollments,
  useCompletedDays,
  useEnroll,
  enrollmentKeys,
} from "@/hooks/useEnrollments";
import { useI18n } from "@/components/providers/language-provider";
import type { TranslationKey } from "@/lib/i18n";
import { durationLabel, goalLabel } from "@/lib/workout-labels";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export interface Exercise {
  id: string;
  name: string;
  description: string;
  muscleGroups: string[];
  difficulty: DifficultyLevel;
  instructions: string[];
  reps?: string;
  sets?: number;
  duration?: string;
  restTime: number; // seconds
  videoUrl?: string;
  thumbnailUrl?: string;
}

export interface DayWorkout {
  day: number;
  name: string;
  exercises: Exercise[];
  isRestDay?: boolean;
  focusArea?: string;
}

export type Workout = {
  id: string;
  name: string;
  description: string;
  difficulty: DifficultyLevel;
  totalDays: number;
  durationPerSession: string;
  caloriesPerSession: number;
  schedule: DayWorkout[];
  category: "strength" | "cardio" | "flexibility" | "full-body";
  imageUrl?: string;
  goals: string[];
  isPremium?: boolean;
  price?: number;
  aiMonitoringFee?: number;
  sessionsPerWeek?: number;
};

interface WorkoutDetailPageProps {
  params: Promise<{ id: string }>;
}

/* -------------------------------------------------------------------------- */
/* Mapping: ProgramItem (API) -> Workout (UI)                                 */
/* -------------------------------------------------------------------------- */

const WEEK_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const weekdayKeys: Record<string, TranslationKey> = {
  Monday: "weekday.monday",
  Tuesday: "weekday.tuesday",
  Wednesday: "weekday.wednesday",
  Thursday: "weekday.thursday",
  Friday: "weekday.friday",
  Saturday: "weekday.saturday",
  Sunday: "weekday.sunday",
};

const difficultyKeys: Record<DifficultyLevel, TranslationKey> = {
  beginner: "workouts.difficulty.beginner",
  intermediate: "workouts.difficulty.intermediate",
  advanced: "workouts.difficulty.advanced",
};

const categoryKeys: Record<Workout["category"], TranslationKey> = {
  strength: "category.strength",
  cardio: "category.cardio",
  flexibility: "category.flexibility",
  "full-body": "category.fullBody",
};

function buildSchedule(
  planExercises: ProgramItem["planExercises"] = [],
  totalDays: number,
): DayWorkout[] {
  const exercisesByDay = planExercises.reduce<
    Record<string, NonNullable<ProgramItem["planExercises"]>>
  >((acc, item) => {
    const dayKey = item.dayOfWeek || "Rest";
    (acc[dayKey] ??= []).push(item);
    return acc;
  }, {});

  Object.values(exercisesByDay).forEach((items) =>
    items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
  );

  return Array.from({ length: totalDays }, (_, index) => {
    const day = index + 1;
    const weekDay = WEEK_DAYS[index % WEEK_DAYS.length];
    const dayExercises = exercisesByDay[weekDay] ?? [];

    if (!dayExercises.length) {
      return { day, name: `Day ${day}`, exercises: [], isRestDay: true };
    }

    return {
      day,
      name: weekDay,
      focusArea: `${weekDay} training`,
      exercises: dayExercises.map((item) => {
        const ex = item.exercise as any; // API có thể trả thêm field ngoài ExerciseItem
        return {
          id: ex?.id ?? item.exerciseId ?? `exercise-${item.id}`,
          name: ex?.name ?? "Exercise",
          description: ex?.description ?? "",
          muscleGroups: ex?.muscleGroup ? [ex.muscleGroup] : [],
          difficulty: (ex?.difficulty as DifficultyLevel) ?? "beginner",
          instructions: ex?.instructions ? [ex.instructions] : [],
          reps: item.reps,
          sets: item.sets,
          duration: undefined,
          restTime: item.restTime ?? 0,
          videoUrl: ex?.videoDemoUrl || ex?.videoUrl || undefined,
          thumbnailUrl: undefined,
        };
      }),
    };
  });
}

function mapProgramToWorkout(program: ProgramItem): Workout {
  const raw = program as ProgramItem & {
    category?: Workout["category"];
    imageUrl?: string;
  };
  const totalDays = raw.totalDays ?? 30;

  return {
    id: raw.id,
    name: raw.name ?? "",
    description: raw.description ?? "",
    difficulty: (raw.difficulty as DifficultyLevel) ?? "beginner",
    totalDays,
    durationPerSession: raw.durationPerSession ?? "",
    caloriesPerSession: raw.caloriesPerSession ?? 0,
    category: raw.category ?? "full-body",
    imageUrl: raw.imageUrl ?? undefined,
    goals: raw.goals ?? [],
    isPremium: raw.isPremium ?? false,
    price: raw.price ?? 0,
    aiMonitoringFee: raw.aiMonitoringFee ?? 0,
    sessionsPerWeek: raw.sessionsPerWeek,
    schedule: buildSchedule(raw.planExercises, totalDays),
  };
}

/* -------------------------------------------------------------------------- */
/* Small components                                                           */
/* -------------------------------------------------------------------------- */

function StatItem({
  icon: Icon,
  label,
  value,
  iconClassName = "text-primary-strong",
  valueClassName = "",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  iconClassName?: string;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <Icon className={`h-5 w-5 ${iconClassName}`} />
      <div>
        <div className="text-sm text-muted-foreground">{label}</div>
        <div className={`font-semibold ${valueClassName}`}>{value}</div>
      </div>
    </div>
  );
}

function RelatedPrograms({ currentId }: { currentId: string }) {
  const { t } = useI18n();
  const { data } = usePrograms();
  const others = (data ?? []).filter((p) => p.id !== currentId).slice(0, 3);

  if (others.length === 0) return null;

  return (
    <section className="mt-12 border-t border-border pt-8">
      <h2 className="text-xl font-semibold">{t("workoutDetail.related")}</h2>
      <ul className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {others.map((program) => (
          <li key={program.id}>
            <Link
              href={`/workouts/${program.id}`}
              className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-secondary/40"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium transition-colors group-hover:text-primary-strong">
                  {program.name}
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                  <span>
                    {t("workouts.card.days", { count: program.totalDays })}
                  </span>
                  {program.sessionsPerWeek ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t("workouts.card.perWeek", {
                          count: program.sessionsPerWeek,
                        })}
                      </span>
                    </>
                  ) : null}
                </p>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DayCard({
  dayWorkout,
  workoutId,
  isCompleted,
  isEnrolled,
}: {
  dayWorkout: DayWorkout;
  workoutId: string;
  isCompleted: boolean;
  isEnrolled: boolean;
}) {
  const { t } = useI18n();
  const displayName = weekdayKeys[dayWorkout.name]
    ? t(weekdayKeys[dayWorkout.name])
    : dayWorkout.focusArea ?? dayWorkout.name;

  if (dayWorkout.isRestDay) {
    return (
      <div className="rounded-xl border border-border bg-secondary/50 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20 text-sm font-bold text-primary-strong">
            <Coffee className="h-5 w-5" />
          </div>
          <div>
            <div className="font-medium">
              {t("workoutDetail.day", { day: dayWorkout.day })}
            </div>
            <div className="text-sm text-muted-foreground">
              {t("workoutDetail.restDay")}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isEnrolled) {
    return (
      <div className="rounded-xl border border-border bg-secondary/30 p-4 opacity-60">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-sm font-bold">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <div className="font-medium">
              {t("workoutDetail.day", { day: dayWorkout.day })}
            </div>
            <div className="text-sm text-muted-foreground">
              {t("workoutDetail.focus", {
                area: displayName,
                count: dayWorkout.exercises.length,
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const sessionHref = `/session?workout=${workoutId}&day=${dayWorkout.day}&dayOfWeek=${encodeURIComponent(dayWorkout.name)}`;

  return (
    <div className="space-y-1.5">
      <Link href={sessionHref} className="block">
        <Card
          className={`transition-colors duration-300 hover:border-primary/50 ${
            isCompleted ? "border-primary/40 bg-primary/5" : ""
          }`}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold ${
                    isCompleted
                      ? "bg-primary text-primary-foreground"
                      : "bg-primary/10 text-primary-strong"
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    dayWorkout.day
                  )}
                </div>
                <div>
                  <div className="font-medium">
                    {t("workoutDetail.day", { day: dayWorkout.day })}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {t("workoutDetail.focus", {
                      area: displayName,
                      count: dayWorkout.exercises.length,
                    })}
                  </div>
                </div>
              </div>
              <Button size="sm" variant="ghost">
                <Play className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </Link>

      {/* Vào buổi tập không bật camera/AI — dùng cho máy yếu hoặc không có
          quyền AI. Trang session tự chuyển sang chế độ đánh dấu thủ công. */}
      <Link
        href={`${sessionHref}&mode=no-camera`}
        className="inline-flex items-center gap-1.5 px-2 text-xs text-muted-foreground transition-colors hover:text-primary-strong"
      >
        <Dumbbell className="h-3.5 w-3.5" />
        {t("workoutDetail.trainWithoutAI")}
      </Link>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 pb-16 pt-24">
        <div className="mx-auto max-w-6xl px-6 lg:px-8">
          <Skeleton className="mb-8 h-10 w-40" />
          <div className="space-y-8">
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-6 w-1/2" />
            <div className="grid grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function WorkoutDetailPage({ params }: WorkoutDetailPageProps) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useI18n();

  // UI state
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeWeek, setActiveWeek] = useState(1);
  const [pricingOpen, setPricingOpen] = useState(false);

  useEffect(() => {
    setUser(getCurrentUser()); // đọc localStorage nên phải chạy ở client
  }, []);

  // PayPal redirect về kèm ?payment=success
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("payment") !== "success") return;

    toast.success(t("workoutDetail.paymentSuccess"));
    queryClient.invalidateQueries({ queryKey: enrollmentKeys.all });

    params.delete("payment");
    const query = params.toString();
    router.replace(`/workouts/${id}${query ? `?${query}` : ""}`);
  }, [id, queryClient, router, t]);

  // Server state
  const {
    data: program,
    isLoading: isProgramLoading,
    error: programError,
  } = useProgram(id);

  const { data: enrollments, isLoading: isEnrollmentLoading } =
    useMyEnrollments(!!user);

  const isEnrolled = enrollments?.some((e) => e.planId === id) ?? false;

  const { data: completedDays = [] } = useCompletedDays(id, isEnrolled);

  const enroll = useEnroll();

  // Derived state (phải đặt trước mọi return sớm để giữ thứ tự hook)
  const workout = useMemo(
    () => (program ? mapProgramToWorkout(program) : null),
    [program],
  );

  const cover = workout?.imageUrl ?? null;

  const { weeks, progress, totalSessions } = useMemo(() => {
    if (!workout) return { weeks: [] as DayWorkout[][], progress: 0, totalSessions: 0 };

    const weeks = Array.from(
      { length: Math.ceil(workout.schedule.length / 7) },
      (_, i) => workout.schedule.slice(i * 7, i * 7 + 7),
    );

    const trainingDays = new Set(
      workout.schedule.filter((d) => !d.isRestDay).map((d) => d.day),
    );
    const completedCount = completedDays.filter((d) =>
      trainingDays.has(d),
    ).length;

    return {
      weeks,
      progress: trainingDays.size
        ? Math.round((completedCount / trainingDays.size) * 100)
        : 0,
      totalSessions: trainingDays.size,
    };
  }, [workout, completedDays]);

  /* ----------------------------- Render guards ---------------------------- */

  if (isProgramLoading) return <PageSkeleton />;

  if (programError || !workout) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex flex-1 items-center justify-center pb-16 pt-24">
          <div className="text-center">
            <p className="mb-4 text-destructive">
              {programError?.message || t("workoutDetail.notFound")}
            </p>
            <Link href="/workouts">
              <Button>{t("workoutDetail.backToWorkouts")}</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  /* ------------------------------- Handlers ------------------------------- */

  const handleEnrollClick = () => {
    if (!user) {
      router.push("/login");
      return;
    }

    // Chương trình trả phí: mở modal thanh toán
    if (workout.isPremium) {
      setPricingOpen(true);
      return;
    }

    // Chương trình miễn phí: đăng ký thẳng
    enroll.mutate(id, {
      onSuccess: () => toast.success(t("workouts.enrollSuccess")),
      onError: (err) => toast.error(err.message || t("workouts.enrollError")),
    });
  };

  const enrollButton = (
    <Button
      size="lg"
      onClick={handleEnrollClick}
      disabled={enroll.isPending}
      className="whitespace-nowrap"
    >
      {enroll.isPending
        ? t("workoutDetail.enrolling")
        : t("workoutDetail.enroll")}
    </Button>
  );

  /* --------------------------------- UI ----------------------------------- */

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 pb-16 pt-[calc(var(--header-height)+2.5rem)]">
        <div className="shell-container">
          {/* Back button */}
          <Link
            href="/workouts"
            className="mb-6 inline-flex items-center gap-2 text-sm text-primary-strong hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("workoutDetail.back")}
          </Link>

          {cover ? (
            <div className="mb-8 overflow-hidden rounded-2xl border border-border/70 bg-secondary">
              <img
                src={cover}
                alt=""
                className="h-[clamp(180px,30vw,400px)] w-full object-cover sepia-[0.12]"
              />
            </div>
          ) : null}

          {/* Program header */}
          <div className="mb-10">
            <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="mb-3 flex gap-2">
                  <span
                    className={`inline-block rounded-full border px-3 py-1 text-xs font-medium ${
                      difficultyColors[workout.difficulty] ||
                      "bg-primary/10 text-primary-strong"
                    }`}
                  >
                    {t(difficultyKeys[workout.difficulty])}
                  </span>
                  {workout.isPremium && (
                    <span className="inline-block rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
                      {t("workouts.card.premium")}
                    </span>
                  )}
                </div>
                <h1 className="text-4xl font-bold tracking-tight">
                  {workout.name}
                </h1>
                <p className="mt-2 text-lg text-muted-foreground">
                  {workout.description}
                </p>
              </div>

              {isEnrollmentLoading ? (
                <Skeleton className="h-11 w-32 rounded-md" />
              ) : isEnrolled ? (
                <div className="shrink-0 whitespace-nowrap rounded-lg border border-primary/30 bg-primary/10 px-4 py-2">
                  <div className="text-sm font-semibold text-primary-strong">
                    {t("workoutDetail.enrolled")}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {t("workoutDetail.progress", { value: progress })}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Program stats */}
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              <StatItem
                icon={Clock}
                label={t("workoutDetail.stat.perSession")}
                value={durationLabel(t, workout.durationPerSession)}
              />
              <StatItem
                icon={Flame}
                label={t("workoutDetail.stat.calories")}
                value={`${workout.caloriesPerSession} kcal`}
                iconClassName="text-accent"
              />
              <StatItem
                icon={Calendar}
                label={t("workoutDetail.stat.duration")}
                value={t("workoutDetail.days", { count: workout.totalDays })}
              />
              <StatItem
                icon={Target}
                label={t("workoutDetail.stat.category")}
                value={t(categoryKeys[workout.category])}
              />
            </div>
          </div>

          {/* Chương trình đang khoá: CTA đặt ngay sau phần tóm tắt, không đẩy xuống đáy trang */}
          {!isEnrollmentLoading && !isEnrolled && (
            <div className="mb-10 rounded-2xl border border-border bg-card p-6 sm:p-8">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-xl">
                  <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary-strong">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("workoutDetail.lockedTitle")}
                  </p>
                  <p className="mt-3 text-base text-foreground">
                    {t("workoutDetail.lockedDesc", {
                      count: workout.totalDays,
                    })}
                  </p>
                  <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                    <span>
                      {t("workoutDetail.structure.weeks", {
                        count: weeks.length,
                      })}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t("workouts.card.perWeek", {
                        count: workout.sessionsPerWeek ?? 3,
                      })}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t("workoutDetail.structure.sessions", {
                        count: totalSessions,
                      })}
                    </span>
                  </p>
                </div>
                <div className="shrink-0">{enrollButton}</div>
              </div>
            </div>
          )}

          {/* Goals */}
          {workout.goals.length > 0 && (
            <div className="mb-10">
              <h2 className="mb-3 text-xl font-semibold">
                {t("workoutDetail.goals")}
              </h2>
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
                {workout.goals.map((goal) => (
                  <li
                    key={goal}
                    className="inline-flex items-center gap-2 text-sm text-foreground"
                  >
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-primary-strong"
                      aria-hidden="true"
                    />
                    {goalLabel(t, goal)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Schedule */}
          {isEnrollmentLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-8 w-56" />
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full rounded-xl" />
              ))}
            </div>
          ) : isEnrolled ? (
            <div>
              <h2 className="mb-8 text-2xl font-bold">
                {t("workoutDetail.schedule", { count: workout.totalDays })}
              </h2>

              {/* Week tabs */}
              <div className="mb-8 flex gap-2 overflow-x-auto pb-2">
                {weeks.map((_, i) => (
                  <Button
                    key={i}
                    variant={activeWeek === i + 1 ? "default" : "outline"}
                    onClick={() => setActiveWeek(i + 1)}
                    className="whitespace-nowrap"
                  >
                    {t("workoutDetail.week", { week: i + 1 })}
                  </Button>
                ))}
              </div>

              {/* Week content */}
              <div className="grid gap-4">
                {weeks[activeWeek - 1]?.map((dayWorkout) => (
                  <DayCard
                    key={dayWorkout.day}
                    dayWorkout={dayWorkout}
                    workoutId={id}
                    isCompleted={completedDays.includes(dayWorkout.day)}
                    isEnrolled={isEnrolled}
                  />
                ))}
              </div>
            </div>
          ) : null}

          <RelatedPrograms currentId={id} />
        </div>
      </main>

      {user && (
        <PricingModal
          open={pricingOpen}
          onOpenChange={setPricingOpen}
          program={workout}
          onSuccess={() => {
            setPricingOpen(false);
            // Thay cho window.location.reload(): làm mới enrollment + tiến độ
            queryClient.invalidateQueries({ queryKey: enrollmentKeys.all });
          }}
        />
      )}

      <Footer />
    </div>
  );
}