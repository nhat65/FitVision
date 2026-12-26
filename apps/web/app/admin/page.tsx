"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Crown,
  RefreshCw,
  Target,
  TrendingUp,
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
import {
  useAdminActivity,
  useAdminAttention,
  useAdminDashboard,
} from "@/hooks/useAdmin";
import { getCurrentUser } from "@/lib/user-store";
import { formatChartDay, formatCurrency, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { TranslationKey } from "@/lib/i18n";

type AttentionTone = "warning" | "gold";

interface AttentionItem {
  key: string;
  icon: LucideIcon;
  tone: AttentionTone;
  title: string;
  description: string;
  href: string;
}

const ATTENTION_TONE_CLASS: Record<AttentionTone, string> = {
  warning: "bg-warning/12 text-warning",
  gold: "bg-primary/15 text-primary-strong",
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
  const attention = useAdminAttention();

  const stats = dashboard.data?.stats;
  const topPrograms = dashboard.data?.topPrograms ?? [];
  const points = activity.data?.points ?? [];

  const chartMax = useMemo(
    () => Math.max(1, ...points.map((point) => point.sessions)),
    [points],
  );

  const attentionItems = useMemo<AttentionItem[]>(() => {
    const data = attention.data;
    if (!data) return [];

    const items: AttentionItem[] = [];
    const {
      pendingPayments,
      pendingSubscriptions,
      expiringSubscriptions,
      homepage,
    } = data;

    if (pendingPayments.count > 0) {
      items.push({
        key: "pending-payments",
        icon: Wallet,
        tone: "warning",
        title: t("admin.dashboard.attention.pendingPayments.title"),
        description: t(
          "admin.dashboard.attention.pendingPayments.description",
          {
            count: formatNumber(pendingPayments.count, locale),
            amount: formatCurrency(pendingPayments.amount, locale),
          },
        ),
        href: "/admin/billing?tab=payments&status=pending",
      });
    }

    if (pendingSubscriptions.count > 0) {
      items.push({
        key: "pending-subscriptions",
        icon: Crown,
        tone: "warning",
        title: t("admin.dashboard.attention.pendingSubscriptions.title"),
        description: t(
          "admin.dashboard.attention.pendingSubscriptions.description",
          { count: formatNumber(pendingSubscriptions.count, locale) },
        ),
        href: "/admin/billing?tab=subscriptions&status=pending",
      });
    }

    if (expiringSubscriptions.count > 0) {
      items.push({
        key: "expiring-subscriptions",
        icon: CalendarClock,
        tone: "warning",
        title: t("admin.dashboard.attention.expiringSubscriptions.title"),
        description: t(
          "admin.dashboard.attention.expiringSubscriptions.description",
          {
            count: formatNumber(expiringSubscriptions.count, locale),
            days: formatNumber(expiringSubscriptions.days, locale),
          },
        ),
        href: "/admin/billing?tab=subscriptions&status=active",
      });
    }

    if (homepage.expertCount === 0 || homepage.featuredCount === 0) {
      const descriptionKey: TranslationKey =
        homepage.expertCount === 0
          ? homepage.featuredCount === 0
            ? "admin.dashboard.attention.homepage.both"
            : "admin.dashboard.attention.homepage.expertsOnly"
          : "admin.dashboard.attention.homepage.featuredOnly";

      items.push({
        key: "homepage",
        icon: Target,
        tone: "gold",
        title: t("admin.dashboard.attention.homepage.title"),
        description: t(descriptionKey),
        href: "/admin/homepage",
      });
    }

    return items;
  }, [attention.data, locale, t]);

  const isLoading =
    dashboard.isLoading || activity.isLoading || attention.isLoading;
  const isRefreshing =
    dashboard.isFetching || activity.isFetching || attention.isFetching;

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
              attention.refetch();
            }}
            disabled={isRefreshing}
          >
            <RefreshCw
              className={cn("mr-2 h-4 w-4", isRefreshing && "animate-spin")}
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
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold">
              {t("admin.dashboard.attention.title")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("admin.dashboard.attention.subtitle")}
            </p>
          </div>
          {!attention.isError && attentionItems.length > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/12 px-2.5 py-1 text-xs font-semibold text-warning">
              <AlertTriangle className="h-4 w-4" />
              {t("admin.dashboard.attention.count", {
                count: formatNumber(attentionItems.length, locale),
              })}
            </span>
          )}
        </div>

        {attention.isError && !attention.data ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold">
              {t("admin.dashboard.attention.loadErrorTitle")}
            </h3>
            <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
              {t("admin.dashboard.attention.loadErrorDescription")}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => attention.refetch()}
              disabled={attention.isFetching}
            >
              <RefreshCw
                className={cn(
                  "h-4 w-4",
                  attention.isFetching && "animate-spin",
                )}
              />
              {t("admin.common.retry")}
            </Button>
          </div>
        ) : attentionItems.length === 0 ? (
          <AdminEmptyState
            icon={CheckCircle2}
            title={t("admin.dashboard.attention.emptyTitle")}
            description={t("admin.dashboard.attention.emptyDescription")}
            className="py-10"
          />
        ) : (
          <ul className="divide-y divide-border/60">
            {attentionItems.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.key}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <span
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                      ATTENTION_TONE_CLASS[item.tone],
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{item.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="self-start sm:self-auto"
                  >
                    <Link
                      href={item.href}
                      aria-label={`${t("admin.dashboard.attention.action")}: ${item.title}`}
                    >
                      {t("admin.dashboard.attention.action")}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
