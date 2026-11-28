"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  RefreshCw,
  Target,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminStatCard } from "@/components/admin/admin-stat-card";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageSkeleton,
} from "@/components/admin/admin-states";
import { useI18n } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAdminActivity, useAdminDashboard } from "@/hooks/useAdmin";
import { getCurrentUser } from "@/lib/user-store";
import {
  formatChartDay,
  formatCurrency,
  formatNumber,
  formatRelativeTime,
} from "@/lib/format";
import type { LucideIcon } from "lucide-react";
import type { RecentActivityType } from "@/hooks/useAdmin";
import type { TranslationKey } from "@/lib/i18n";

const ACTIVITY_META: Record<
  RecentActivityType,
  { labelKey: TranslationKey; icon: LucideIcon }
> = {
  workout_completed: { labelKey: "admin.activity.workout_completed", icon: Dumbbell },
  program_joined: { labelKey: "admin.activity.program_joined", icon: Target },
  program_completed: {
    labelKey: "admin.activity.program_completed",
    icon: CheckCircle2,
  },
  user_joined: { labelKey: "admin.activity.user_joined", icon: UserPlus },
};

export default function AdminDashboard() {
  const { t, locale } = useI18n();
  const [userName, setUserName] = useState("");

  useEffect(() => {
    const user = getCurrentUser();
    setUserName(user?.name || user?.email || "");
  }, []);

  const dashboard = useAdminDashboard();
  const activity = useAdminActivity(14);

  const stats = dashboard.data?.stats;
  const recentActivity = dashboard.data?.recentActivity ?? [];
  const topPrograms = dashboard.data?.topPrograms ?? [];
  const points = activity.data?.points ?? [];

  const chartMax = useMemo(
    () => Math.max(1, ...points.map((point) => point.sessions)),
    [points],
  );

  const isLoading = dashboard.isLoading || activity.isLoading;

  if (dashboard.isError) {
    return (
      <div>
        <AdminPageHeader
          title={t("admin.dashboard.title")}
          description={t("admin.dashboard.subtitle")}
        />
        <AdminErrorState
          message={(dashboard.error as Error)?.message}
          onRetry={() => dashboard.refetch()}
          className="mx-auto max-w-xl"
        />
      </div>
    );
  }

  if (isLoading) {
    return <AdminPageSkeleton />;
  }

  return (
    <div>
      <AdminPageHeader
        title={t("admin.dashboard.title")}
        description={
          userName
            ? t("admin.dashboard.welcome", { name: userName })
            : t("admin.dashboard.subtitle")
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              dashboard.refetch();
              activity.refetch();
            }}
            disabled={dashboard.isFetching || activity.isFetching}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${
                dashboard.isFetching || activity.isFetching ? "animate-spin" : ""
              }`}
            />
            {t("admin.common.refresh")}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          label={t("admin.dashboard.kpi.totalUsers")}
          value={formatNumber(stats?.totalUsers, locale)}
          hint={t("admin.dashboard.kpi.totalUsersHint", {
            count: formatNumber(stats?.newUsers30d, locale),
          })}
          icon={Users}
          tone="gold"
        />
        <AdminStatCard
          label={t("admin.dashboard.kpi.activeUsers")}
          value={formatNumber(stats?.activeUsers, locale)}
          hint={t("admin.dashboard.kpi.activeUsersHint")}
          icon={Activity}
          tone="positive"
        />
        <AdminStatCard
          label={t("admin.dashboard.kpi.sessions")}
          value={formatNumber(stats?.totalWorkoutsSessions, locale)}
          hint={t("admin.dashboard.kpi.sessionsHint", {
            count: formatNumber(activity.data?.totalSessions, locale),
          })}
          icon={TrendingUp}
        />
        <AdminStatCard
          label={t("admin.dashboard.kpi.revenue")}
          value={formatCurrency(stats?.totalRevenue, locale)}
          hint={t("admin.dashboard.kpi.revenueHint", {
            amount: formatCurrency(stats?.monthlyRevenue, locale),
          })}
          icon={Wallet}
          tone="warning"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">
                {t("admin.dashboard.chart.title")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {t("admin.dashboard.chart.subtitle", {
                  days: activity.data?.days ?? 14,
                })}
              </p>
            </div>
            <div className="flex items-center gap-5 text-right">
              <div>
                <p className="text-xs text-muted-foreground">
                  {t("admin.dashboard.chart.total")}
                </p>
                <p className="text-xl font-bold">
                  {formatNumber(activity.data?.totalSessions, locale)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  {t("admin.dashboard.chart.average")}
                </p>
                <p className="text-xl font-bold">
                  {formatNumber(activity.data?.averagePerDay, locale)}
                </p>
              </div>
            </div>
          </div>

          {activity.data && activity.data.totalSessions === 0 ? (
            <AdminEmptyState
              icon={Activity}
              title={t("admin.dashboard.chart.empty")}
              description={t("admin.dashboard.chart.subtitle", {
                days: activity.data.days,
              })}
              className="py-10"
            />
          ) : (
            <div className="mt-6">
              <div className="flex h-40 items-end gap-1.5">
                {points.map((point, index) => {
                  const height =
                    point.sessions > 0
                      ? Math.max((point.sessions / chartMax) * 100, 8)
                      : 3;
                  const isToday = index === points.length - 1;
                  return (
                    <div
                      key={point.date}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                    >
                      <div
                        title={`${formatChartDay(point.date, locale)} · ${formatNumber(
                          point.sessions,
                          locale,
                        )}`}
                        className={`w-full rounded-t-md transition-colors ${
                          point.sessions === 0
                            ? "bg-muted"
                            : isToday
                              ? "bg-primary-strong"
                              : "bg-primary/45 hover:bg-primary/70"
                        }`}
                        style={{ height: `${height}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex gap-1.5">
                {points.map((point, index) => (
                  <div
                    key={point.date}
                    className="flex-1 truncate text-center text-xs text-muted-foreground"
                  >
                    <span className={index % 2 === 0 ? "inline" : "hidden sm:inline"}>
                      {point.date.slice(8, 10)}/{point.date.slice(5, 7)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div>
            <h2 className="text-lg font-semibold">
              {t("admin.dashboard.top.title")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("admin.dashboard.top.subtitle")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("admin.dashboard.top.library", {
                programs: formatNumber(stats?.totalPrograms, locale),
                exercises: formatNumber(stats?.totalExercises, locale),
              })}
            </p>
          </div>

          {topPrograms.length === 0 ? (
            <AdminEmptyState
              icon={Target}
              title={t("admin.dashboard.top.empty")}
              className="py-8"
            />
          ) : (
            <div className="mt-5 space-y-4">
              {topPrograms.map((program) => (
                <div key={program.programId}>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-sm font-semibold">
                      {program.programName}
                    </p>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {t("admin.dashboard.top.enrolled", {
                        count: formatNumber(program.enrolledUsers, locale),
                      })}
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-[width]"
                      style={{
                        width: `${Math.min(
                          Math.max(program.completionRate, 0),
                          100,
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {program.completionRate > 0
                      ? t("admin.dashboard.top.completion", {
                          rate: formatNumber(program.completionRate, locale),
                        })
                      : t("admin.dashboard.top.noCompletion")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold">
              {t("admin.dashboard.recent.title")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("admin.dashboard.recent.subtitle")}
            </p>
          </div>
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-strong hover:underline"
          >
            {t("admin.dashboard.recent.viewAll")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {recentActivity.length === 0 ? (
          <AdminEmptyState
            icon={Activity}
            title={t("admin.dashboard.recent.empty")}
            className="py-10"
          />
        ) : (
          <ul className="divide-y divide-border/60">
            {recentActivity.map((item) => {
              const meta = ACTIVITY_META[item.type];
              const Icon = meta.icon;
              return (
                <li
                  key={`${item.type}-${item.id}`}
                  className="flex items-start gap-3 px-5 py-3.5"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary-strong">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-snug">
                      <span className="font-semibold">{item.fullName}</span>
                      <span className="text-muted-foreground">
                        {" · "}
                        {t(meta.labelKey)}
                      </span>
                    </p>
                    {item.details && (
                      <p
                        className="truncate text-xs text-muted-foreground"
                        title={item.details}
                      >
                        {item.details}
                      </p>
                    )}
                  </div>
                  <time
                    dateTime={item.timestamp}
                    title={new Date(item.timestamp).toLocaleString(
                      locale === "vi" ? "vi-VN" : "en-US",
                    )}
                    className="mt-0.5 shrink-0 text-xs text-muted-foreground"
                  >
                    {formatRelativeTime(item.timestamp, locale)}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
