"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarRange,
  CreditCard,
  Star,
  Target,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  Zap,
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useAdminAnalytics,
  useAdminAnalyticsSummary,
  useAdminCohorts,
  useAdminRevenue,
  type AnalyticsGranularity,
} from "@/hooks/useAdmin";
import {
  formatChartDay,
  formatCurrency,
  formatDate,
  formatNumber,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@/lib/i18n";

type Preset = "7d" | "30d" | "90d" | "custom";

const PRESETS: { value: Preset; key: TranslationKey; days?: number }[] = [
  { value: "7d", key: "admin.analytics.range.7d", days: 7 },
  { value: "30d", key: "admin.analytics.range.30d", days: 30 },
  { value: "90d", key: "admin.analytics.range.90d", days: 90 },
];

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function rangeForPreset(preset: Preset, days?: number) {
  if (preset === "custom" || !days) return {};
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));
  return { from: toDateKey(start), to: toDateKey(end) };
}

function cohortClass(rate: number) {
  if (rate >= 75) return "bg-primary text-primary-foreground";
  if (rate >= 50) return "bg-primary/70 text-primary-foreground";
  if (rate >= 25) return "bg-primary/45 text-foreground";
  if (rate > 0) return "bg-primary/20 text-foreground";
  return "bg-muted text-muted-foreground";
}

/** Làm tròn trục Y lên mốc 1/2/5 để nhãn dễ đọc. */
function niceCeil(value: number) {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const exponent = Math.floor(Math.log10(value));
  const fraction = value / 10 ** exponent;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return nice * 10 ** exponent;
}

export default function AnalyticsDashboard() {
  const { t, locale } = useI18n();

  const [preset, setPreset] = useState<Preset>("30d");
  const [granularity, setGranularity] =
    useState<AnalyticsGranularity>("day");
  const [draftFrom, setDraftFrom] = useState("");
  const [draftTo, setDraftTo] = useState("");
  const [customRange, setCustomRange] = useState<{
    from?: string;
    to?: string;
  }>({});

  const activePreset = PRESETS.find((item) => item.value === preset);
  const range = useMemo(
    () =>
      preset === "custom"
        ? customRange
        : rangeForPreset(preset, activePreset?.days),
    [preset, activePreset?.days, customRange],
  );

  const summaryQuery = useAdminAnalyticsSummary(range);
  const revenueQuery = useAdminRevenue({ ...range, granularity });
  const cohortQuery = useAdminCohorts(6);
  const analyticsQuery = useAdminAnalytics();

  const summary = summaryQuery.data;
  const revenue = revenueQuery.data;
  const cohorts = cohortQuery.data;
  const analyticsData = analyticsQuery.data;

  const derived = useMemo(() => {
    if (!analyticsData) return null;
    const { stats, programs, exercises } = analyticsData;

    const engagementRate =
      stats.totalUsers > 0
        ? Math.round((stats.activeUsers / stats.totalUsers) * 100)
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

    return {
      engagementRate,
      avgCompletionRate,
      avgPerforms,
      topPrograms: programs.slice(0, 3),
      topExercises: [...exercises]
        .sort((a, b) => b.timesPerformed - a.timesPerformed)
        .slice(0, 5),
    };
  }, [analyticsData]);

  const chart = useMemo(() => {
    const points = revenue?.points ?? [];
    if (!points.length) return null;

    const width = 680;
    const height = 220;
    const padLeft = 64;
    const padRight = 12;
    const padTop = 14;
    const padBottom = 26;
    const plotWidth = width - padLeft - padRight;
    const plotHeight = height - padTop - padBottom;
    const baseline = padTop + plotHeight;
    const max = Math.max(...points.map((point) => point.revenue), 1);
    const axisMax = niceCeil(max);
    const step = points.length > 1 ? plotWidth / (points.length - 1) : 0;

    const coords = points.map((point, index) => ({
      ...point,
      x: padLeft + index * step,
      y: padTop + (1 - point.revenue / axisMax) * plotHeight,
    }));

    const line = coords
      .map(
        (point, index) =>
          `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(
            1,
          )}`,
      )
      .join(" ");

    const area = `${line} L${coords[coords.length - 1].x.toFixed(
      1,
    )},${baseline} L${coords[0].x.toFixed(1)},${baseline} Z`;

    const labelIndexes = new Set<number>();
    if (coords.length <= 7) {
      coords.forEach((_, index) => labelIndexes.add(index));
    } else {
      labelIndexes.add(0);
      labelIndexes.add(Math.floor((coords.length - 1) / 2));
      labelIndexes.add(coords.length - 1);
    }

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((fraction) => ({
      value: axisMax * fraction,
      y: padTop + plotHeight * (1 - fraction),
    }));

    return {
      coords,
      line,
      area,
      width,
      height,
      max,
      labelIndexes,
      ticks,
      padLeft,
      padRight,
      baseline,
    };
  }, [revenue]);

  const isInitialLoading =
    summaryQuery.isLoading && revenueQuery.isLoading && !summary && !revenue;

  const isError =
    (summaryQuery.isError && !summary) ||
    (revenueQuery.isError && !revenue);

  if (isInitialLoading) return <AdminPageSkeleton />;

  if (isError) {
    return (
      <div>
        <AdminPageHeader
          title={t("admin.analytics.title")}
          description={t("admin.analytics.subtitle")}
        />
        <AdminErrorState
          title={t("admin.analytics.loadErrorTitle")}
          message={
            ((summaryQuery.error || revenueQuery.error) as Error)?.message ||
            t("admin.analytics.loadErrorDescription")
          }
          onRetry={() => {
            summaryQuery.refetch();
            revenueQuery.refetch();
          }}
          className="mx-auto max-w-xl"
        />
      </div>
    );
  }

  const typeTotal =
    revenue?.byType.reduce((sum, item) => sum + item.revenue, 0) ?? 0;
  const methodTotal =
    revenue?.byMethod.reduce((sum, item) => sum + item.revenue, 0) ?? 0;

  const header = (
    <AdminPageHeader
      title={t("admin.analytics.title")}
      description={t("admin.analytics.subtitle")}
      actions={
        <Button
          variant="outline"
          onClick={() => {
            summaryQuery.refetch();
            revenueQuery.refetch();
            cohortQuery.refetch();
            analyticsQuery.refetch();
          }}
          disabled={
            summaryQuery.isFetching ||
            revenueQuery.isFetching ||
            cohortQuery.isFetching
          }
        >
          {t("admin.common.refresh")}
        </Button>
      }
    />
  );

  const rangeToolbar = (
    <Card className="mb-6 p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div className="flex flex-col gap-2">
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <CalendarRange className="h-3.5 w-3.5" />
            {t("admin.analytics.range.label")}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((item) => (
              <Button
                key={item.value}
                size="sm"
                variant={preset === item.value ? "default" : "outline"}
                onClick={() => setPreset(item.value)}
              >
                {t(item.key)}
              </Button>
            ))}
            <Button
              size="sm"
              variant={preset === "custom" ? "default" : "outline"}
              onClick={() => setPreset("custom")}
            >
              {t("admin.analytics.range.from")} … {t("admin.analytics.range.to")}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          {preset === "custom" && (
            <>
              <div>
                <label
                  htmlFor="analytics-from"
                  className="mb-1 block text-[11px] font-medium text-muted-foreground"
                >
                  {t("admin.analytics.range.from")}
                </label>
                <Input
                  id="analytics-from"
                  type="date"
                  value={draftFrom}
                  onChange={(event) => setDraftFrom(event.target.value)}
                  className="w-[160px]"
                />
              </div>
              <div>
                <label
                  htmlFor="analytics-to"
                  className="mb-1 block text-[11px] font-medium text-muted-foreground"
                >
                  {t("admin.analytics.range.to")}
                </label>
                <Input
                  id="analytics-to"
                  type="date"
                  value={draftTo}
                  onChange={(event) => setDraftTo(event.target.value)}
                  className="w-[160px]"
                />
              </div>
              <Button
                size="sm"
                onClick={() =>
                  setCustomRange({
                    from: draftFrom || undefined,
                    to: draftTo || undefined,
                  })
                }
              >
                {t("admin.analytics.range.apply")}
              </Button>
            </>
          )}

          <div>
            <span className="mb-1 block text-[11px] font-medium text-muted-foreground">
              {t("admin.analytics.granularity.label")}
            </span>
            <Select
              value={granularity}
              onValueChange={(value) =>
                setGranularity(value as AnalyticsGranularity)
              }
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["day", "week", "month"] as const).map((value) => (
                  <SelectItem key={value} value={value}>
                    {t(`admin.analytics.granularity.${value}` as TranslationKey)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {summary?.range && (
        <p className="mt-3 text-xs text-muted-foreground">
          {formatDate(summary.range.from, locale)} →{" "}
          {formatDate(summary.range.to, locale)} ·{" "}
          {t("admin.analytics.range.days", {
            days: formatNumber(summary.range.days, locale),
          })}
        </p>
      )}
    </Card>
  );

  return (
    <div>
      {header}
      {rangeToolbar}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <AdminStatCard
          label={t("admin.analytics.kpi.revenue")}
          value={formatCurrency(summary?.revenue ?? 0, locale)}
          hint={t("admin.analytics.kpi.revenueHint", {
            count: formatNumber(summary?.transactions ?? 0, locale),
          })}
          icon={Wallet}
          tone="gold"
        />
        <AdminStatCard
          label={t("admin.analytics.kpi.newUsers")}
          value={formatNumber(summary?.newUsers ?? 0, locale)}
          hint={t("admin.analytics.kpi.newUsersHint", {
            total: formatNumber(summary?.totalUsers ?? 0, locale),
          })}
          icon={UserPlus}
          tone="positive"
        />
        <AdminStatCard
          label={t("admin.analytics.kpi.sessions")}
          value={formatNumber(summary?.sessions ?? 0, locale)}
          hint={t("admin.analytics.kpi.sessionsHint", {
            count: formatNumber(summary?.activeUsers ?? 0, locale),
          })}
          icon={Zap}
        />
        <AdminStatCard
          label={t("admin.analytics.kpi.enrollments")}
          value={formatNumber(summary?.newEnrollments ?? 0, locale)}
          hint={t("admin.analytics.kpi.enrollmentsHint", {
            count: formatNumber(summary?.completedEnrollments ?? 0, locale),
          })}
          icon={Target}
          tone="warning"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <AdminStatCard
          label={t("admin.analytics.kpi.avgSessions")}
          value={formatNumber(summary?.avgSessionsPerActiveUser ?? 0, locale)}
          hint={t("admin.analytics.kpi.avgSessionsHint")}
          icon={TrendingUp}
        />
        <AdminStatCard
          label={t("admin.analytics.kpi.totalRevenue")}
          value={formatCurrency(summary?.totalRevenue ?? 0, locale)}
          icon={CreditCard}
        />
        <AdminStatCard
          label={t("admin.analytics.engagement")}
          value={`${derived?.engagementRate ?? 0}%`}
          hint={t("admin.analytics.engagementHint", {
            active: formatNumber(analyticsData?.stats.activeUsers ?? 0, locale),
            total: formatNumber(analyticsData?.stats.totalUsers ?? 0, locale),
          })}
          icon={Users}
          tone="positive"
        />
        <AdminStatCard
          label={t("admin.analytics.completion")}
          value={`${derived?.avgCompletionRate ?? 0}%`}
          hint={t("admin.analytics.completionHint", {
            count: formatNumber(
              analyticsData?.programs.length ?? 0,
              locale,
            ),
          })}
          icon={Target}
        />
      </div>

      <Card className="mt-6 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">
              {t("admin.analytics.revenue.title")}
            </h2>
            <p className="text-xs text-muted-foreground">
              {t("admin.analytics.revenue.subtitle")} ·{" "}
              {t("admin.analytics.revenue.unit")}
            </p>
          </div>
          <div className="flex gap-4 text-right text-xs">
            <div>
              <p className="text-muted-foreground">
                {t("admin.analytics.revenue.total")}
              </p>
              <p className="text-base font-bold">
                {formatCurrency(revenue?.totals.revenue ?? 0, locale)}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">
                {t("admin.analytics.revenue.avg")}
              </p>
              <p className="text-base font-bold">
                {formatCurrency(revenue?.totals.average ?? 0, locale)}
              </p>
            </div>
          </div>
        </div>

        {!chart ? (
          <AdminEmptyState
            icon={TrendingUp}
            title={t("admin.analytics.revenue.empty")}
            className="py-10"
          />
        ) : (
          <div className="mt-4 overflow-x-auto">
            <svg
              viewBox={`0 0 ${chart.width} ${chart.height}`}
              className="h-[240px] w-full min-w-[560px]"
              role="img"
              aria-label={t("admin.analytics.revenue.title")}
            >
              {chart.ticks.map((tick) => (
                <g key={tick.value}>
                  <line
                    x1={chart.padLeft}
                    x2={chart.width - chart.padRight}
                    y1={tick.y}
                    y2={tick.y}
                    stroke="currentColor"
                    className="text-border"
                    strokeDasharray="3 4"
                    strokeWidth={1}
                  />
                  <text
                    x={chart.padLeft - 8}
                    y={tick.y + 3}
                    textAnchor="end"
                    className="fill-muted-foreground text-[10px]"
                  >
                    {formatNumber(Math.round(tick.value), locale)}
                  </text>
                </g>
              ))}
              <path d={chart.area} className="fill-primary/15" />
              <path
                d={chart.line}
                fill="none"
                className="stroke-primary"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {chart.coords.map((point, index) => (
                <g key={`${point.date}-${index}`}>
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={index === chart.coords.length - 1 ? 4 : 2.5}
                    className="fill-primary"
                  >
                    <title>
                      {formatChartDay(point.date, locale)} ·{" "}
                      {formatCurrency(point.revenue, locale)}
                    </title>
                  </circle>
                  {chart.labelIndexes.has(index) && (
                    <text
                      x={point.x}
                      y={chart.height - 8}
                      textAnchor={
                        index === 0
                          ? "start"
                          : index === chart.coords.length - 1
                            ? "end"
                            : "middle"
                      }
                      className="fill-muted-foreground text-[10px]"
                    >
                      {formatChartDay(point.date, locale)}
                    </text>
                  )}
                </g>
              ))}
            </svg>
          </div>
        )}
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-lg font-semibold">
            {t("admin.analytics.byType.title")}
          </h2>
          {(revenue?.byType.length ?? 0) === 0 ? (
            <AdminEmptyState
              icon={Wallet}
              title={t("admin.analytics.empty")}
              className="py-8"
            />
          ) : (
            <div className="mt-4 space-y-4">
              {revenue?.byType.map((item) => (
                <div key={item.type}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold">
                      {t(`admin.billing.type.${item.type}` as TranslationKey)}
                    </span>
                    <span className="font-bold">
                      {formatCurrency(item.revenue, locale)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${
                          typeTotal > 0
                            ? Math.round((item.revenue / typeTotal) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("admin.billing.summary.count", { count: item.count })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-lg font-semibold">
            {t("admin.analytics.byMethod.title")}
          </h2>
          {(revenue?.byMethod.length ?? 0) === 0 ? (
            <AdminEmptyState
              icon={CreditCard}
              title={t("admin.analytics.empty")}
              className="py-8"
            />
          ) : (
            <div className="mt-4 space-y-4">
              {revenue?.byMethod.map((item) => (
                <div key={item.method}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold">
                      {t(
                        `admin.billing.method.${item.method}` as TranslationKey,
                      )}
                    </span>
                    <span className="font-bold">
                      {formatCurrency(item.revenue, locale)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${
                          methodTotal > 0
                            ? Math.round((item.revenue / methodTotal) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("admin.billing.summary.count", { count: item.count })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-border/60 px-5 py-4">
          <h2 className="text-lg font-semibold">
            {t("admin.analytics.cohort.title")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t("admin.analytics.cohort.subtitle")}
          </p>
        </div>

        {(cohorts?.cohorts.length ?? 0) === 0 ? (
          <AdminEmptyState
            icon={Users}
            title={t("admin.analytics.cohort.empty")}
          />
        ) : (
          <>
            <p className="mt-3 text-xs text-muted-foreground lg:hidden">
              {t("admin.analytics.cohort.scrollHint", {
                months: cohorts?.months ?? 6,
              })}
            </p>
            <div className="overflow-x-auto p-4">
            <table className="w-full min-w-[640px] border-separate border-spacing-1">
              <thead>
                <tr>
                  <th className="px-2 py-1 text-left text-xs font-semibold text-muted-foreground">
                    {t("admin.analytics.cohort.month")}
                  </th>
                  <th className="px-2 py-1 text-center text-xs font-semibold text-muted-foreground">
                    {t("admin.analytics.cohort.size")}
                  </th>
                  {Array.from({ length: cohorts?.months ?? 0 }).map((_, index) => (
                    <th
                      key={index}
                      className="px-1 py-1 text-center text-xs font-semibold text-muted-foreground"
                    >
                      M{index}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cohorts?.cohorts.map((cohort) => (
                  <tr key={cohort.key}>
                    <td className="whitespace-nowrap px-2 py-1 text-xs font-semibold">
                      {cohort.key}
                    </td>
                    <td className="px-2 py-1 text-center text-xs font-semibold">
                      {formatNumber(cohort.size, locale)}
                    </td>
                    {Array.from({ length: cohorts?.months ?? 0 }).map((_, index) => {
                      const cell = cohort.cells.find(
                        (item) => item.offset === index,
                      );
                      if (!cell) {
                        return (
                          <td
                            key={index}
                            className="rounded bg-muted/40 px-1 py-1 text-center text-xs text-muted-foreground"
                          >
                            —
                          </td>
                        );
                      }
                      return (
                        <td
                          key={index}
                          title={`${cell.month} · ${t(
                            "admin.analytics.cohort.users",
                            { count: cell.users },
                          )}`}
                          className={cn(
                            "rounded px-1 py-1 text-center text-xs font-semibold",
                            cohortClass(cell.rate),
                          )}
                        >
                          {cell.rate}%
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr>
                  <td className="px-2 py-1 text-xs font-semibold text-muted-foreground">
                    {t("admin.analytics.cohort.average")}
                  </td>
                  <td className="px-2 py-1 text-center text-xs text-muted-foreground">
                    —
                  </td>
                  {Array.from({ length: cohorts?.months ?? 0 }).map((_, index) => {
                    const average = cohorts?.averages.find(
                      (item) => item.offset === index,
                    );
                    return (
                      <td
                        key={index}
                        className="rounded bg-secondary px-1 py-1 text-center text-xs font-bold"
                      >
                        {average ? `${average.rate}%` : "—"}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
          </>
        )}
      </Card>

      {analyticsData && derived && (
        <>
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="text-lg font-semibold">
                {t("admin.analytics.topPrograms")}
              </h2>
              {derived.topPrograms.length === 0 ? (
                <AdminEmptyState
                  icon={Target}
                  title={t("admin.analytics.empty")}
                  className="py-8"
                />
              ) : (
                <div className="mt-4 space-y-4">
                  {derived.topPrograms.map((program, index) => (
                    <div
                      key={program.programName}
                      className="border-b border-border/60 pb-4 last:border-0 last:pb-0"
                    >
                      <div className="mb-2 flex items-start justify-between gap-3">
                        <h3 className="font-semibold">{program.programName}</h3>
                        <span className="flex items-center gap-1 text-sm font-bold text-primary-strong">
                          <ArrowUpRight className="h-3.5 w-3.5" />#{index + 1}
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
                              <span className="inline-flex items-center gap-1">
                                <Star
                                  className="h-3.5 w-3.5 fill-primary text-primary"
                                  aria-hidden
                                />
                                {program.averageRating.toFixed(1)}
                              </span>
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
              {derived.topExercises.length === 0 ? (
                <AdminEmptyState
                  icon={Zap}
                  title={t("admin.analytics.empty")}
                  className="py-8"
                />
              ) : (
                <div className="mt-4 space-y-4">
                  {derived.topExercises.map((exercise, index) => (
                    <div
                      key={exercise.exerciseName}
                      className="border-b border-border/60 pb-4 last:border-0 last:pb-0"
                    >
                      <div className="mb-2 flex items-start justify-between gap-3">
                        <h3 className="font-semibold">
                          {exercise.exerciseName}
                        </h3>
                        <span className="flex items-center gap-1 text-sm font-bold text-primary-strong">
                          <ArrowDownRight className="h-3.5 w-3.5" />#{index + 1}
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
                                Math.max(
                                  1,
                                  derived.topExercises[0].timesPerformed,
                                )) *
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
              <p className="mt-1 text-xs text-muted-foreground lg:hidden">
                {t("admin.analytics.activity.scrollHint")}
              </p>
            </div>
            {analyticsData.userActivity.length === 0 ? (
              <AdminEmptyState
                icon={Users}
                title={t("admin.analytics.empty")}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px]">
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
                    {analyticsData.userActivity.slice(0, 10).map((user, index) => (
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
        </>
      )}
    </div>
  );
}
