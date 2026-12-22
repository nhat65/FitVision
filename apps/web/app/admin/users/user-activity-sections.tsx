"use client";

import {
  Activity,
  Dumbbell,
  Layers,
  PlusCircle,
  RefreshCw,
} from "lucide-react";
import { FormSection } from "@/components/admin/admin-form";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/components/providers/language-provider";
import { useUserActivity, type UserActivityItem } from "@/hooks/useUsers";
import {
  formatDate,
  formatNumber,
  formatRelativeTime,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@/lib/i18n";

const STATUS_CLASS: Record<string, string> = {
  active: "border-success/30 bg-success/15 text-success",
  completed: "border-primary/30 bg-primary/15 text-primary-strong",
  paused: "border-warning/30 bg-warning/15 text-warning",
  dropped: "border-destructive/30 bg-destructive/10 text-destructive",
};

const STATUS_VALUES = ["active", "completed", "paused", "dropped"] as const;

function statusKey(status?: string): TranslationKey {
  const known = STATUS_VALUES.includes(
    status as (typeof STATUS_VALUES)[number],
  );
  return `admin.enrollments.status.${
    known ? status : "active"
  }` as TranslationKey;
}

export function UserActivitySections({
  accountId,
}: {
  accountId: string | null | undefined;
}) {
  const { t, locale } = useI18n();
  const { data, isLoading, isError, refetch, isFetching } =
    useUserActivity(accountId);

  const enrollments = data?.enrollments ?? [];
  const recentActivities = data?.recentActivities ?? [];
  const activeCount = enrollments.filter(
    (item) => item.status === "active",
  ).length;

  const minutesOf = (item: UserActivityItem) =>
    Math.max(0, Math.round((item.totalTimeSeconds ?? 0) / 60));

  const statusLabel = (status?: string) => t(statusKey(status));

  return (
    <>
      <FormSection
        icon={Layers}
        title={t("admin.users.activity.programsTitle")}
        collapsible
        defaultOpen={false}
        hint={
          !isLoading && !isError
            ? t("admin.users.activity.programsHint", {
                active: activeCount,
                total: enrollments.length,
              })
            : undefined
        }
      >
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border/70 px-3 py-5 text-center">
            <p className="text-xs text-muted-foreground">
              {t("admin.users.activity.loadError")}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw
                className={cn(
                  "mr-1.5 h-3.5 w-3.5",
                  isFetching && "animate-spin",
                )}
              />
              {t("admin.common.retry")}
            </Button>
          </div>
        ) : enrollments.length === 0 ? (
          <p className="rounded-md border border-dashed border-border/70 px-3 py-5 text-center text-xs text-muted-foreground">
            {t("admin.users.activity.programsEmpty")}
          </p>
        ) : (
          <ul className="space-y-2">
            {enrollments.map((item) => {
              const percent = Math.min(
                Math.max(item.progressPercent ?? 0, 0),
                100,
              );
              const meta: string[] = [];
              if (item.startDate) {
                meta.push(
                  t("admin.users.activity.programStarted", {
                    date: formatDate(item.startDate, locale),
                  }),
                );
              }
              meta.push(
                item.lastSessionAt
                  ? t("admin.users.activity.programLastSession", {
                      time: formatRelativeTime(item.lastSessionAt, locale),
                    })
                  : t("admin.users.activity.programNoSession"),
              );

              return (
                <li
                  key={item.id}
                  className="rounded-lg border border-border/70 bg-background p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className="min-w-0 truncate text-sm font-semibold"
                      title={item.planName ?? undefined}
                    >
                      {item.planName || t("admin.common.notAvailable")}
                    </p>
                    <span
                      className={cn(
                        "shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold",
                        STATUS_CLASS[item.status] ??
                          "border-border bg-muted text-muted-foreground",
                      )}
                    >
                      {statusLabel(item.status)}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="shrink-0 text-xs font-semibold">
                      {percent}%
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {t("admin.users.activity.programProgress", {
                      completed: item.completedSessions,
                      total: item.totalSessions,
                    })}
                    {item.totalWeeks
                      ? ` · ${t("admin.users.activity.programWeek", {
                          week: item.currentWeek ?? 1,
                          total: item.totalWeeks,
                        })}`
                      : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {meta.join(" · ")}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </FormSection>

      <FormSection
        icon={Activity}
        title={t("admin.users.activity.recentTitle")}
        collapsible
        defaultOpen={false}
      >
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-11 w-full rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <p className="rounded-md border border-dashed border-border/70 px-3 py-5 text-center text-xs text-muted-foreground">
            {t("admin.users.activity.loadError")}
          </p>
        ) : recentActivities.length === 0 ? (
          <p className="rounded-md border border-dashed border-border/70 px-3 py-5 text-center text-xs text-muted-foreground">
            {t("admin.users.activity.recentEmpty")}
          </p>
        ) : (
          <ul className="divide-y divide-border/60 rounded-lg border border-border/70 bg-background">
            {recentActivities.map((item) => {
              const isSession = item.type === "session";
              const Icon = isSession ? Dumbbell : PlusCircle;
              const title = isSession
                ? t("admin.users.activity.sessionTitle", {
                    day: item.dayNumber ?? 0,
                  })
                : t("admin.users.activity.enrollmentTitle");
              const meta = isSession
                ? t("admin.users.activity.sessionMeta", {
                    plan: item.planName || t("admin.common.notAvailable"),
                    calories: formatNumber(item.totalCalories ?? 0, locale),
                    minutes: minutesOf(item),
                  })
                : t("admin.users.activity.enrollmentMeta", {
                    plan: item.planName || t("admin.common.notAvailable"),
                    status: statusLabel(item.status),
                  });

              return (
                <li key={item.id} className="flex items-start gap-3 px-3 py-2.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary-strong">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug">
                      {title}
                    </p>
                    <p
                      className="truncate text-xs text-muted-foreground"
                      title={meta}
                    >
                      {meta}
                    </p>
                  </div>
                  <time
                    dateTime={item.timestamp}
                    title={formatDate(item.timestamp, locale)}
                    className="mt-0.5 shrink-0 text-xs text-muted-foreground"
                  >
                    {formatRelativeTime(item.timestamp, locale)}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
      </FormSection>
    </>
  );
}
