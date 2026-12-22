"use client";

import {
  Activity,
  Dumbbell,
  PlusCircle,
  RefreshCw,
  Users,
} from "lucide-react";
import { FormSection } from "@/components/admin/admin-form";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/components/providers/language-provider";
import {
  useProgramActivity,
  type ProgramActivityItem,
} from "@/hooks/usePrograms";
import {
  formatDate,
  formatNumber,
  formatRelativeTime,
  nameFromEmail,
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

export function ProgramActivitySections({
  programId,
}: {
  programId: string;
}) {
  const { t, locale } = useI18n();
  const { data, isLoading, isError, refetch, isFetching } =
    useProgramActivity(programId);

  const participants = data?.participants ?? [];
  const recentActivities = data?.recentActivities ?? [];
  const activeCount = participants.filter(
    (item) => item.status === "active",
  ).length;

  const statusLabel = (status?: string) => t(statusKey(status));

  const displayName = (item: {
    fullName?: string | null;
    email?: string | null;
  }) =>
    item.fullName ||
    nameFromEmail(item.email) ||
    item.email ||
    t("admin.common.unknownUser");

  const minutesOf = (item: ProgramActivityItem) =>
    Math.max(0, Math.round((item.totalTimeSeconds ?? 0) / 60));

  return (
    <>
      <FormSection
        icon={Users}
        title={t("admin.programs.activity.participantsTitle")}
        collapsible
        defaultOpen={false}
        hint={
          !isLoading && !isError
            ? t("admin.programs.activity.participantsHint", {
                active: activeCount,
                total: participants.length,
              })
            : undefined
        }
      >
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border/70 px-3 py-5 text-center">
            <p className="text-xs text-muted-foreground">
              {t("admin.programs.activity.loadError")}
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
        ) : participants.length === 0 ? (
          <p className="rounded-md border border-dashed border-border/70 px-3 py-5 text-center text-xs text-muted-foreground">
            {t("admin.programs.activity.participantsEmpty")}
          </p>
        ) : (
          <ul className="divide-y divide-border/60 rounded-lg border border-border/70 bg-background">
            {participants.map((item) => {
              const percent = Math.min(
                Math.max(item.progressPercent ?? 0, 0),
                100,
              );
              const name = displayName(item);
              return (
                <li
                  key={item.enrollmentId}
                  className="flex items-start gap-3 px-3 py-3"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary-strong">
                    {name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {name}
                        </p>
                        {item.email && (
                          <p className="truncate text-xs text-muted-foreground">
                            {item.email}
                          </p>
                        )}
                      </div>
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
                      {t("admin.programs.activity.participantProgress", {
                        completed: item.completedSessions,
                        total: item.totalSessions,
                      })}
                      {item.totalWeeks
                        ? ` · ${t("admin.programs.activity.participantWeek", {
                            week: item.currentWeek ?? 1,
                            total: item.totalWeeks,
                          })}`
                        : ""}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {item.startDate
                        ? `${t("admin.programs.activity.participantStarted", {
                            date: formatDate(item.startDate, locale),
                          })} · `
                        : ""}
                      {item.lastActive
                        ? t(
                            "admin.programs.activity.participantLastActive",
                            {
                              time: formatRelativeTime(
                                item.lastActive,
                                locale,
                              ),
                            },
                          )
                        : t("admin.programs.activity.participantNoActivity")}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </FormSection>

      <FormSection
        icon={Activity}
        title={t("admin.programs.activity.recentTitle")}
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
            {t("admin.programs.activity.loadError")}
          </p>
        ) : recentActivities.length === 0 ? (
          <p className="rounded-md border border-dashed border-border/70 px-3 py-5 text-center text-xs text-muted-foreground">
            {t("admin.programs.activity.recentEmpty")}
          </p>
        ) : (
          <ul className="divide-y divide-border/60 rounded-lg border border-border/70 bg-background">
            {recentActivities.map((item) => {
              const isSession = item.type === "session";
              const Icon = isSession ? Dumbbell : PlusCircle;
              const name = displayName(item);
              const title = isSession
                ? t("admin.programs.activity.sessionTitle", {
                    day: item.dayNumber ?? 0,
                  })
                : t("admin.programs.activity.enrollmentTitle");
              const meta = isSession
                ? t("admin.programs.activity.sessionMeta", {
                    calories: formatNumber(item.totalCalories ?? 0, locale),
                    minutes: minutesOf(item),
                  })
                : t("admin.programs.activity.enrollmentMeta", {
                    status: statusLabel(item.status),
                  });

              return (
                <li key={item.id} className="flex items-start gap-3 px-3 py-2.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary-strong">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm leading-snug">
                      <span className="font-semibold">{name}</span>
                      <span className="text-muted-foreground">
                        {" · "}
                        {title}
                      </span>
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
