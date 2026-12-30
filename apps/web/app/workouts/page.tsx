"use client";

import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { WorkoutCard } from "@/components/workouts/workout-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertCircle,
  Dumbbell,
  Filter,
  Search,
  Sparkles,
  X,
} from "lucide-react";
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

function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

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
  const [searchQuery, setSearchQuery] = useState("");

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
    refetch,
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

  const trimmedSearch = searchQuery.trim();
  const normalizedSearch = normalizeSearchText(trimmedSearch);
  const hasSearchQuery = normalizedSearch.length > 0;

  const filteredWorkouts = useMemo(() => {
    const tokens = normalizedSearch.split(/\s+/).filter(Boolean);
    return workouts.filter((w) => {
      if (activeFilter !== "all" && w.difficulty !== activeFilter) {
        return false;
      }
      if (tokens.length === 0) return true;

      const haystack = normalizeSearchText(
        [w.name, w.description, ...(w.goals ?? [])].join(" "),
      );
      return tokens.every((token) => haystack.includes(token));
    });
  }, [workouts, activeFilter, normalizedSearch]);

  // Khi đang xem "Tất cả" và không tìm kiếm, các chương trình đã nằm trong
  // khối "Gợi ý cho bạn" không lặp lại lần nữa. Khi lọc/tìm kiếm thì hiện đủ
  // để không bỏ sót kết quả.
  const recommendedIds = useMemo(
    () => new Set(recommendedWorkouts.map((w) => w.id)),
    [recommendedWorkouts],
  );
  const listWorkouts =
    activeFilter === "all" && !hasSearchQuery
      ? filteredWorkouts.filter((w) => !recommendedIds.has(w.id))
      : filteredWorkouts;
  const showRecommended =
    activeFilter === "all" &&
    !hasSearchQuery &&
    recommendedWorkouts.length > 0;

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

      <main className="flex-1 pb-16 pt-[calc(var(--header-height)+2.5rem)]">
        <div className="shell-container">
          {/* Page header */}
          <div className="mb-10">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t("workouts.title")}
            </h1>
            <p className="mt-3 max-w-2xl text-base text-muted-foreground">
              {t("workouts.subtitle")}
            </p>
          </div>

          {/* Recommended */}
          {showRecommended && (
            <div className="mb-12">
              <div className="mb-6 flex items-center gap-2">
                <Sparkles
                  className="h-5 w-5 text-primary-strong"
                  aria-hidden="true"
                />
                <h2 className="text-xl font-semibold">
                  {t("workouts.recommended")}
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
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

          {/* Toolbar: tìm kiếm + lọc theo độ khó + số lượng */}
          <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-64 lg:w-72 sm:shrink-0">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={t("workouts.searchPlaceholder")}
                  aria-label={t("workouts.searchLabel")}
                  className="pl-9 pr-9"
                  disabled={isLoading}
                />
                {searchQuery ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setSearchQuery("")}
                    aria-label={t("workouts.clearSearch")}
                    className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </Button>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Filter className="h-4 w-4" aria-hidden="true" />
                  {t("workouts.filterLabel")}
                </span>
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
            {!isLoading && !error ? (
              <p className="self-end text-sm text-muted-foreground lg:self-auto">
                {t("workouts.count", { count: filteredWorkouts.length })}
              </p>
            ) : null}
          </div>

          {/* Loading */}
          {isLoading && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-2xl border border-border bg-card"
                >
                  <Skeleton className="aspect-[16/9] w-full rounded-none" />
                  <div className="space-y-3 p-5">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-9 w-full" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {!isLoading && error && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center">
              <AlertCircle
                className="h-6 w-6 text-destructive"
                aria-hidden="true"
              />
              <p className="text-sm text-foreground">{error}</p>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                {t("workouts.retry")}
              </Button>
            </div>
          )}

          {/* Grid */}
          {!isLoading && !error && (
            <>
              {listWorkouts.length > 0 && (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {listWorkouts.map((workout) => (
                    <WorkoutCard
                      key={workout.id}
                      workout={workout}
                      isEnrolled={enrolledPlanIds.has(workout.id)}
                      onEnroll={handleEnroll}
                    />
                  ))}
                </div>
              )}

              {listWorkouts.length === 0 && filteredWorkouts.length > 0 && (
                <div className="rounded-2xl border border-dashed border-border bg-secondary/40 px-6 py-10 text-center">
                  <p className="text-sm text-muted-foreground">
                    {t("workouts.othersEmpty")}
                  </p>
                </div>
              )}

              {filteredWorkouts.length === 0 && workouts.length > 0 && (
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-secondary/40 px-6 py-10 text-center">
                  {hasSearchQuery ? (
                    <>
                      <Search
                        className="h-6 w-6 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <p className="text-sm text-muted-foreground">
                        {t("workouts.emptySearch", { query: trimmedSearch })}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSearchQuery("")}
                      >
                        {t("workouts.clearSearch")}
                      </Button>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {t("workouts.emptyFilter")}
                    </p>
                  )}
                </div>
              )}

              {workouts.length === 0 && (
                <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
                  <Dumbbell
                    className="mx-auto h-8 w-8 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-sm text-muted-foreground">
                    {t("workouts.emptyAll")}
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