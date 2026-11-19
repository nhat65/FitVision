"use client";

import { useMemo } from "react";
import { Target, TrendingUp, Users, Zap } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminStatCard } from "@/components/admin/admin-stat-card";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageSkeleton,
} from "@/components/admin/admin-states";
import { useI18n } from "@/components/providers/language-provider";
import { Card } from "@/components/ui/card";
import { useAdminAnalytics } from "@/hooks/useAdmin";
import { formatDate, formatNumber } from "@/lib/format";

export default function AnalyticsDashboard() {
  const { t, locale } = useI18n();
  const { data: analyticsData, isLoading, isError, error, refetch } =
    useAdminAnalytics();

  const derived = useMemo(() => {
    if (!analyticsData) return null;

    const { stats, programs, exercises } = analyticsData;

    const engagementRate =
      stats.totalUsers > 0
        ? Math.round((stats.activeUsers / stats.totalUsers) * 100)
        : 0;

    const avgSessionPerUser =
      stats.totalUsers > 0
        ? Math.round(stats.totalWorkoutsSessions / stats.totalUsers)
        : 0;

    const avgCompletionRate =
      programs.length > 0
        ? Math.round(
            programs.reduce((acc, program) => acc + program.completionRate, 0) /
              programs.length,
          )
        : 0;

    const avgPerforms =
      exercises.length > 0
        ? Math.round(
            exercises.reduce(
              (acc, exercise) => acc + exercise.timesPerformed,
              0,
            ) / exercises.length,
          )
        : 0;

    const topPrograms = programs.slice(0, 3);

    const topExercises = [...exercises]
      .sort((a, b) => b.timesPerformed - a.timesPerformed)
      .slice(0, 5);

    return {
      engagementRate,
      avgSessionPerUser,
      avgCompletionRate,
      avgPerforms,
      topPrograms,
      topExercises,
    };
  }, [analyticsData]);

  if (isLoading) return <AdminPageSkeleton />;

  if (isError) {
    return (
      <div>
        <AdminPageHeader
          title={t("admin.analytics.title")}
          description={t("admin.analytics.subtitle")}
        />
        <AdminErrorState
          message={(error as Error)?.message}
          onRetry={() => refetch()}
          className="mx-auto max-w-xl"
        />
      </div>
    );
  }

  if (!analyticsData || !derived) {
    return (
      <div>
        <AdminPageHeader
          title={t("admin.analytics.title")}
          description={t("admin.analytics.subtitle")}
        />
        <Card>
          <AdminEmptyState title={t("admin.analytics.empty")} />
        </Card>
      </div>
    );
  }

  const { stats, userActivity, programs, exercises } = analyticsData;
  const {
    engagementRate,
    avgSessionPerUser,
    avgCompletionRate,
    avgPerforms,
    topPrograms,
    topExercises,
  } = derived;

  return (
    <div>
      <AdminPageHeader
        title={t("admin.analytics.title")}
        description={t("admin.analytics.subtitle")}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          label={t("admin.analytics.engagement")}
          value={`${engagementRate}%`}
          hint={t("admin.analytics.engagementHint", {
            active: formatNumber(stats.activeUsers, locale),
            total: formatNumber(stats.totalUsers, locale),
          })}
          icon={TrendingUp}
          tone="gold"
        />
        <AdminStatCard
          label={t("admin.analytics.avgSessions")}
          value={formatNumber(avgSessionPerUser, locale)}
          hint={t("admin.analytics.avgSessionsHint", {
            count: formatNumber(stats.totalWorkoutsSessions, locale),
          })}
          icon={Users}
          tone="positive"
        />
        <AdminStatCard
          label={t("admin.analytics.completion")}
          value={`${avgCompletionRate}%`}
          hint={t("admin.analytics.completionHint", {
            count: formatNumber(programs.length, locale),
          })}
          icon={Target}
        />
        <AdminStatCard
          label={t("admin.analytics.library")}
          value={formatNumber(exercises.length, locale)}
          hint={t("admin.analytics.libraryHint", {
            count: formatNumber(avgPerforms, locale),
          })}
          icon={Zap}
          tone="warning"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-lg font-semibold">
            {t("admin.analytics.topPrograms")}
          </h2>
          {topPrograms.length === 0 ? (
            <AdminEmptyState
              icon={Target}
              title={t("admin.analytics.empty")}
              className="py-8"
            />
          ) : (
            <div className="mt-4 space-y-4">
              {topPrograms.map((program, index) => (
                <div
                  key={program.programName}
                  className="border-b border-border/60 pb-4 last:border-0 last:pb-0"
                >
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <h3 className="font-semibold">{program.programName}</h3>
                    <span className="text-sm font-bold text-primary-strong">
                      #{index + 1}
                    </span>
                  </div>
                  <dl className="space-y-1.5 text-sm">
                    <div className="flex items-center justify-between">
                      <dt className="text-muted-foreground">
                        {t("admin.analytics.enrolledUsers")}
                      </dt>
                      <dd className="font-semibold">
                        {formatNumber(program.enrolledUsers, locale)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-muted-foreground">
                        {t("admin.analytics.completionRate")}
                      </dt>
                      <dd className="font-semibold">
                        {Math.round(program.completionRate)}%
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-muted-foreground">
                        {t("admin.analytics.rating")}
                      </dt>
                      <dd className="font-semibold">
                        {program.averageRating != null ? (
                          <>
                            {"★".repeat(Math.floor(program.averageRating))} (
                            {program.averageRating.toFixed(1)})
                          </>
                        ) : (
                          <span className="text-muted-foreground">
                            {t("admin.analytics.noRating")}
                          </span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-lg font-semibold">
            {t("admin.analytics.topExercises")}
          </h2>
          {topExercises.length === 0 ? (
            <AdminEmptyState
              icon={Zap}
              title={t("admin.analytics.empty")}
              className="py-8"
            />
          ) : (
            <div className="mt-4 space-y-4">
              {topExercises.map((exercise, index) => (
                <div
                  key={exercise.exerciseName}
                  className="border-b border-border/60 pb-4 last:border-0 last:pb-0"
                >
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <h3 className="font-semibold">{exercise.exerciseName}</h3>
                    <span className="text-sm font-bold text-primary-strong">
                      #{index + 1}
                    </span>
                  </div>
                  <dl className="space-y-1.5 text-sm">
                    <div className="flex items-center justify-between">
                      <dt className="text-muted-foreground">
                        {t("admin.analytics.timesPerformed")}
                      </dt>
                      <dd className="font-semibold">
                        {formatNumber(exercise.timesPerformed, locale)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-muted-foreground">
                        {t("admin.analytics.avgReps")}
                      </dt>
                      <dd className="font-semibold">
                        {exercise.averageReps ?? "—"}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${Math.min(
                          (exercise.timesPerformed /
                            Math.max(1, topExercises[0].timesPerformed)) *
                            100,
                          100,
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-border/60 px-5 py-4">
          <h2 className="text-lg font-semibold">
            {t("admin.analytics.userActivity")}
          </h2>
        </div>
        {userActivity.length === 0 ? (
          <AdminEmptyState
            icon={Users}
            title={t("admin.analytics.empty")}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/60">
                  {[
                    t("admin.analytics.col.user"),
                    t("admin.analytics.col.email"),
                    t("admin.analytics.col.sessions"),
                    t("admin.analytics.col.program"),
                    t("admin.analytics.col.lastActive"),
                  ].map((label) => (
                    <th
                      key={label}
                      className="p-3 text-left text-sm font-semibold"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {userActivity.slice(0, 10).map((user, index) => (
                  <tr
                    key={`${user.email}-${index}`}
                    className="border-b border-border/60 last:border-0"
                  >
                    <td className="p-3 text-sm font-semibold">
                      {user.userName}
                    </td>
                    <td className="p-3 text-sm text-muted-foreground">
                      {user.email}
                    </td>
                    <td className="p-3 text-sm font-semibold">
                      {formatNumber(user.workoutsSessions, locale)}
                    </td>
                    <td className="p-3 text-sm">
                      {user.currentProgram ? (
                        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary-strong">
                          {user.currentProgram}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="p-3 text-sm text-muted-foreground">
                      {formatDate(user.lastActive, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
