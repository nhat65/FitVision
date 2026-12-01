"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EnrollmentCard } from "@/components/enrollment/enrollment-card";
import { getAccessToken } from "@/lib/auth-store";
import {
  useMyPrograms,
  type EnrollmentItem,
} from "@/hooks/useEnrollments";
import { BookOpen, Zap, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { useI18n } from "@/components/providers/language-provider";

/* -------------------------------------------------------------------------- */
/* Types dùng cho EnrollmentCard (giữ tương thích component hiện tại)        */
/* -------------------------------------------------------------------------- */

export interface Plan {
  id: string;
  name: string;
  description: string;
  goals: string[];
  totalDays: number;
  durationWeeks: number;
  durationPerSession: string;
  caloriesPerSession: number;
  isPremium: boolean | null;
  price: number | null;
  aiMonitoringFee: number | null;
  difficulty: string;
  sessionsPerWeek?: number;
  imageUrl?: string | null;
  imagePublicId?: string | null;
  creatorId: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  updatedBy: string | null;
}

export interface ProgramEnrollment {
  id: string;
  accountId: string;
  planId: string;
  startDate: string;
  currentWeek: number;
  completedDays: number[];
  completedSessions: number;
  totalSessions: number;
  completed: boolean;
  progress?: number;
  progressPercentage?: number;
  notes: string | null;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string | null;
  plan: Plan;
}

/* -------------------------------------------------------------------------- */
/* Map API EnrollmentItem -> shape EnrollmentCard đang expect                 */
/* -------------------------------------------------------------------------- */

function mapEnrollment(item: EnrollmentItem): ProgramEnrollment | null {
  if (!item.plan) return null;

  const plan = item.plan;
  const sessionsPerWeek =
    item.sessionsPerWeek ?? plan.sessionsPerWeek ?? 3;
  const totalDays = plan.totalDays || 30;
  const totalWeeks =
    plan.durationWeeks && plan.durationWeeks > 0
      ? plan.durationWeeks
      : Math.ceil(totalDays / 7);

  // BE tính sẵn totalSessions; fallback cho dữ liệu cũ
  const totalSessions = item.totalSessions ?? totalWeeks * sessionsPerWeek;

  const completedDays = Array.from(
    new Set(
      Array.isArray(item.completedDays)
        ? item.completedDays
        : (item.sessions ?? [])
            .filter((s) => s.completedAt)
            .map((s) => Number(s.dayNumber))
            .filter((n) => Number.isFinite(n)),
    ),
  ).sort((a, b) => a - b);

  const completedSessions = item.completedSessions ?? completedDays.length;

  const progressPercentage =
    item.progressPercentage ??
    (totalSessions > 0
      ? Math.min(Math.round((completedSessions / totalSessions) * 100), 100)
      : 0);

  const completed =
    item.status === "completed" ||
    (totalSessions > 0 && completedSessions >= totalSessions);

  return {
    id: item.id,
    accountId: item.accountId,
    planId: item.planId,
    startDate: item.startDate,
    currentWeek: item.currentWeek,
    completedDays,
    completedSessions,
    totalSessions,
    completed,
    progress: progressPercentage,
    progressPercentage,
    notes: item.notes,
    plan: {
      id: plan.id,
      name: plan.name ?? "",
      description: plan.description ?? "",
      goals: plan.goals ?? [],
      totalDays,
      durationWeeks: totalWeeks,
      durationPerSession: plan.durationPerSession ?? "",
      caloriesPerSession: plan.caloriesPerSession ?? 0,
      isPremium: plan.isPremium ?? null,
      price: plan.price ?? null,
      aiMonitoringFee: plan.aiMonitoringFee ?? null,
      difficulty: plan.difficulty ?? "beginner",
      sessionsPerWeek,
      imageUrl: plan.imageUrl ?? null,
      imagePublicId: plan.imagePublicId ?? null,
      creatorId: plan.creatorId ?? "",
      createdAt: plan.createdAt ?? "",
      updatedAt: plan.updatedAt ?? "",
      createdBy: plan.createdBy ?? null,
      updatedBy: plan.updatedBy ?? null,
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function MyProgramsPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [isHydrated, setIsHydrated] = useState(false);
  const isLoggedIn = !!getAccessToken();

  // Guard auth phía client
  useEffect(() => {
    if (!getAccessToken()) {
      router.push("/login");
      return;
    }
    setIsHydrated(true);
  }, [router]);

  const {
    data: rawEnrollments = [],
    isLoading,
    isError,
    error,
  } = useMyPrograms(isLoggedIn && isHydrated);

  const enrollments = useMemo(
    () =>
      rawEnrollments
        .map(mapEnrollment)
        .filter((e): e is ProgramEnrollment => e !== null),
    [rawEnrollments],
  );

  const activePrograms = enrollments.filter((e) => !e.completed);
  const completedPrograms = enrollments.filter((e) => e.completed);

  const totalProgress =
    enrollments.length > 0
      ? Math.round(
          enrollments.reduce(
            (acc, e) => acc + (e.progressPercentage || 0),
            0,
          ) / enrollments.length,
        )
      : 0;

  if (!isHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1">
        <div className="shell-container pb-16 pt-[calc(var(--header-height)+2.5rem)]">
          <div className="mb-10">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t("myPrograms.title")}
            </h1>
            <p className="mt-3 max-w-2xl text-base text-muted-foreground">
              {t("myPrograms.subtitle")}
            </p>
          </div>

          {isLoading && (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          )}

          {isError && (
            <div className="text-center py-12">
              <p className="text-destructive">
                {(error as Error)?.message || t("myPrograms.loadError")}
              </p>
            </div>
          )}

          {!isLoading && !isError && enrollments.length === 0 && (
            <div className="bg-secondary/20 border-2 border-dashed border-border rounded-xl p-12 text-center">
              <BookOpen className="w-16 h-16 text-muted-foreground mx-auto mb-6" />
              <h2 className="text-2xl font-semibold mb-2">
                {t("myPrograms.emptyTitle")}
              </h2>
              <p className="text-muted-foreground mb-8">
                {t("myPrograms.emptyDesc")}
              </p>
              <Button asChild size="lg">
                <Link href="/workouts">{t("myPrograms.explore")}</Link>
              </Button>
            </div>
          )}

          {!isLoading && !isError && enrollments.length > 0 && (
            <>
              {/* Overview Stats */}
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 mb-12">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">
                          {t("myPrograms.stats.total")}
                        </p>
                        <p className="text-2xl font-bold mt-2 sm:text-3xl">
                          {enrollments.length}
                        </p>
                      </div>
                      <BookOpen className="hidden w-8 h-8 text-primary/45 lg:block" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">
                          {t("myPrograms.stats.active")}
                        </p>
                        <p className="text-2xl font-bold mt-2 sm:text-3xl">
                          {activePrograms.length}
                        </p>
                      </div>
                      <Zap className="hidden w-8 h-8 text-accent/40 lg:block" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">
                          {t("myPrograms.stats.completed")}
                        </p>
                        <p className="text-2xl font-bold mt-2 text-primary-strong sm:text-3xl">
                          {completedPrograms.length}
                        </p>
                      </div>
                      <CheckCircle2 className="hidden w-8 h-8 text-primary/45 lg:block" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">
                          {t("myPrograms.stats.overall")}
                        </p>
                        <p className="text-2xl font-bold mt-2 sm:text-3xl">
                          {totalProgress}%
                        </p>
                      </div>
                      <Clock className="hidden w-8 h-8 text-primary/45 lg:block" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {activePrograms.length > 0 && (
                <div className="mb-12">
                  <h2 className="text-2xl font-bold mb-6">
                    {t("myPrograms.activePrograms")}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {activePrograms.map((enrollment) => (
                      <EnrollmentCard
                        key={enrollment.id}
                        enrollment={enrollment}
                        program={enrollment.plan}
                      />
                    ))}
                  </div>
                </div>
              )}

              {completedPrograms.length > 0 && (
                <div>
                  <h2 className="text-2xl font-bold mb-6">
                    {t("myPrograms.completedPrograms")}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {completedPrograms.map((enrollment) => (
                      <EnrollmentCard
                        key={enrollment.id}
                        enrollment={enrollment}
                        program={enrollment.plan}
                      />
                    ))}
                  </div>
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