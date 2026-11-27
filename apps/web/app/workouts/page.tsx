"use client";

import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { WorkoutCard } from "@/components/workouts/workout-card";
import { Button } from "@/components/ui/button";
import { Filter, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { getCurrentUser, type UserProfile } from "@/lib/user-store";
import { usePrograms, type ProgramItem } from "@/hooks/usePrograms";
import { useMyEnrollments, useEnroll } from "@/hooks/useEnrollments";
import { getAccessToken } from "@/lib/auth-store";
import { useI18n } from "@/components/providers/language-provider";

export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export type Workout = {
  id: string;
  name: string;
  description: string;
  difficulty: DifficultyLevel;
  totalDays: number;
  durationPerSession: string;
  caloriesPerSession: number;
  category?: string;
  imageUrl?: string;
  goals: string[];
  isPremium?: boolean;
  price?: number;
  aiMonitoringFee?: number;
  sessionsPerWeek?: number;
};

type FilterCategory = "all" | "beginner" | "intermediate" | "advanced";

function mapProgramToWorkout(program: ProgramItem): Workout {
  return {
    id: program.id,
    name: program.name ?? "",
    description: program.description ?? "",
    difficulty: (program.difficulty as DifficultyLevel) ?? "beginner",
    totalDays: program.totalDays ?? 30,
    durationPerSession: program.durationPerSession ?? "",
    caloriesPerSession: program.caloriesPerSession ?? 0,
    goals: program.goals ?? [],
    isPremium: program.isPremium ?? false,
    price: program.price ?? 0,
    aiMonitoringFee: program.aiMonitoringFee ?? 0,
    sessionsPerWeek: program.sessionsPerWeek,
    imageUrl: program.imageUrl ?? undefined,
  };
}

function getRecommendedWorkouts(
  allWorkouts: Workout[],
  currentUser: any,
): Workout[] {
  if (!currentUser) return [];

  const userLevel = currentUser.fitnessLevel?.toLowerCase() || "beginner";
  const userGoal = currentUser.fitnessGoal?.toLowerCase() || "";

  return allWorkouts
    .filter((w) => {
      const difficultyMatch = w.difficulty.toLowerCase() === userLevel;
      const goalMatch = w.goals?.some(
        (goal) =>
          goal.toLowerCase().includes(userGoal) ||
          (userGoal.includes("muscle") &&
            goal.toLowerCase().includes("muscle")) ||
          (userGoal.includes("weight") &&
            goal.toLowerCase().includes("loss")) ||
          (userGoal.includes("endurance") &&
            (goal.toLowerCase().includes("endurance") ||
              goal.toLowerCase().includes("cardio"))),
      );
      return difficultyMatch || goalMatch;
    })
    .sort((a, b) => {
      const aScore =
        (a.difficulty.toLowerCase() === userLevel ? 2 : 0) +
        (a.goals?.some((g) => g.toLowerCase().includes(userGoal)) ? 1 : 0);
      const bScore =
        (b.difficulty.toLowerCase() === userLevel ? 2 : 0) +
        (b.goals?.some((g) => g.toLowerCase().includes(userGoal)) ? 1 : 0);
      return bScore - aScore;
    })
    .slice(0, 6);
}

export default function WorkoutsPage() {
  const { t } = useI18n();
  const [activeFilter, setActiveFilter] = useState<FilterCategory>("all");

  // Auth đọc từ localStorage sau khi mount để tránh lệch hydration
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    setIsLoggedIn(!!getAccessToken());
    setCurrentUser(getCurrentUser());
  }, []);

  // Server state qua hooks
  const {
    data: programs = [],
    isLoading: isProgramsLoading,
    error: programsError,
  } = usePrograms();

  const { data: enrollments = [] } = useMyEnrollments(isLoggedIn);

  const enroll = useEnroll();

  // Derived data
  const workouts = useMemo(
    () => programs.map(mapProgramToWorkout),
    [programs],
  );

  const enrolledPlanIds = useMemo(
    () =>
      new Set(
        enrollments.map((e) => e.planId).filter(Boolean) as string[],
      ),
    [enrollments],
  );

  const recommendedWorkouts = useMemo(
    () => getRecommendedWorkouts(workouts, currentUser),
    [workouts, currentUser],
  );

  const filteredWorkouts =
    activeFilter === "all"
      ? workouts
      : workouts.filter((w) => w.difficulty === activeFilter);

  // Khi đang xem "Tất cả", các chương trình đã nằm trong khối "Gợi ý cho bạn"
  // không lặp lại lần nữa. Khi lọc theo độ khó thì hiện đủ để không bỏ sót.
  const recommendedIds = useMemo(
    () => new Set(recommendedWorkouts.map((w) => w.id)),
    [recommendedWorkouts],
  );
  const listWorkouts =
    activeFilter === "all"
      ? filteredWorkouts.filter((w) => !recommendedIds.has(w.id))
      : filteredWorkouts;
  const showRecommended = activeFilter === "all" && recommendedWorkouts.length > 0;

  const handleEnroll = (planId: string) => {
    if (!isLoggedIn) {
      window.location.href = "/login";
      return;
    }

    enroll.mutate(planId, {
      onSuccess: () => toast.success(t("workouts.enrollSuccess")),
      onError: (err) =>
        toast.error(err.message || t("workouts.enrollError")),
    });
  };

  const filters: { value: FilterCategory; label: string }[] = [
    { value: "all", label: t("workouts.difficulty.all") },
    { value: "beginner", label: t("workouts.difficulty.beginner") },
    { value: "intermediate", label: t("workouts.difficulty.intermediate") },
    { value: "advanced", label: t("workouts.difficulty.advanced") },
  ];

  const isLoading = isProgramsLoading;
  const error = programsError ? t("workouts.loadError") : "";

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-16">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          {/* Page header */}
          <div className="mb-12">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t("workouts.title")}
            </h1>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl">
              {t("workouts.subtitle")}
            </p>
          </div>

          {/* Recommended */}
          {showRecommended && (
            <div className="mb-12">
              <div className="flex items-center gap-3 mb-6">
                <Sparkles className="w-6 h-6 text-primary-strong" />
                <h2 className="text-2xl font-bold">
                  {t("workouts.recommended")}
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {recommendedWorkouts.map((workout) => (
                  <WorkoutCard
                    key={workout.id}
                    workout={workout}
                    isEnrolled={enrolledPlanIds.has(workout.id)}
                    onEnroll={handleEnroll}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="mb-4 flex items-center gap-3">
            <h2 className="text-2xl font-bold">
              {showRecommended ? t("workouts.others") : t("workouts.all")}
            </h2>
          </div>
          <div className="flex items-center gap-4 mb-8 flex-wrap">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Filter className="w-4 h-4" />
              <span>{t("workouts.filterLabel")}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {filters.map((filter) => (
                <Button
                  key={filter.value}
                  variant={
                    activeFilter === filter.value ? "default" : "outline"
                  }
                  size="sm"
                  onClick={() => setActiveFilter(filter.value)}
                  disabled={isLoading}
                >
                  {filter.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Loading */}
          {isLoading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-4">
                  <Skeleton className="h-64 w-full rounded-xl" />
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {!isLoading && error && (
            <div className="text-center py-12">
              <p className="text-destructive">{error}</p>
            </div>
          )}

          {/* Grid */}
          {!isLoading && !error && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {listWorkouts.map((workout) => (
                  <WorkoutCard
                    key={workout.id}
                    workout={workout}
                    isEnrolled={enrolledPlanIds.has(workout.id)}
                    onEnroll={handleEnroll}
                  />
                ))}
              </div>

              {listWorkouts.length === 0 && filteredWorkouts.length > 0 && (
                <div className="rounded-xl border border-dashed border-border bg-secondary/40 py-8 text-center">
                  <p className="text-muted-foreground">
                    {t("workouts.othersEmpty")}
                  </p>
                </div>
              )}

              {filteredWorkouts.length === 0 && workouts.length > 0 && (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">
                    {t("workouts.emptyFilter")}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}