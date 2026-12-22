"use client";

import { useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CalendarDays,
  Clock,
  Dumbbell,
  Flame,
  Gauge,
  Loader2,
  Pencil,
  PlayCircle,
  Target,
  Trash2,
} from "lucide-react";
import { useI18n } from "@/components/providers/language-provider";
import { useProgram, type ProgramItem } from "@/hooks/usePrograms";
import { ProgramActivitySections } from "./program-activity-sections";
import {
  DIFFICULTY_KEYS,
  WEEK_ORDER,
  FormSection,
  useDayLabel,
} from "./program-form-ui";
import { cn } from "@/lib/utils";

interface ProgramDetailDialogProps {
  programId: string | null;
  onClose: () => void;
  onEdit: (program: ProgramItem) => void;
  onDelete: (program: ProgramItem) => void;
  deleting: boolean;
}

export function ProgramDetailDialog({
  programId,
  onClose,
  onEdit,
  onDelete,
  deleting,
}: ProgramDetailDialogProps) {
  const { t, locale } = useI18n();
  const dayLabel = useDayLabel();
  const { data: program, isLoading } = useProgram(programId);

  const schedule = useMemo(() => {
    const grouped = new Map<string, NonNullable<ProgramItem["planExercises"]>>();

    (program?.planExercises ?? []).forEach((item) => {
      const day = item.dayOfWeek || "Unassigned";
      const list = grouped.get(day) ?? [];
      list.push(item);
      grouped.set(day, list);
    });

    return Array.from(grouped.entries())
      .map(([day, items]) => ({
        day,
        items: [...items].sort((a, b) => (a.order || 0) - (b.order || 0)),
      }))
      .sort(
        (a, b) => WEEK_ORDER.indexOf(a.day) - WEEK_ORDER.indexOf(b.day),
      );
  }, [program]);

  const totalExercises =
    program?.planExercises?.length ??
    schedule.reduce((sum, group) => sum + group.items.length, 0);

  const formatDate = (value?: string) => {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  };

  const createdAt = formatDate(program?.createdAt);
  const updatedAt = formatDate(program?.updatedAt);

  const difficultyClass =
    program?.difficulty === "beginner"
      ? "bg-success/15 text-success border-success/30"
      : program?.difficulty === "intermediate"
        ? "bg-warning/15 text-warning border-warning/30"
        : "bg-destructive/10 text-destructive border-destructive/30";

  return (
    <Dialog open={Boolean(programId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton
        closeLabel={t("common.close")}
        className="grid max-h-[92vh] w-full grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-3xl"
      >
        {/* Header */}
        <div className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-6 py-5 pr-14">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-strong">
            <Dumbbell className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <DialogTitle className="truncate text-lg font-bold sm:text-xl">
              {program?.name || t("admin.programDetail.title")}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm">
              {program
                ? t("admin.programDetail.subtitle", {
                    exercises: totalExercises,
                    sessions: program.sessionsPerWeek ?? 0,
                  })
                : t("admin.programDetail.title")}
            </DialogDescription>
          </div>
          {program?.difficulty && (
            <span
              className={cn(
                "hidden shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold sm:inline-flex",
                difficultyClass,
              )}
            >
              {t(
                DIFFICULTY_KEYS[
                  program.difficulty as keyof typeof DIFFICULTY_KEYS
                ] ?? DIFFICULTY_KEYS.beginner,
              )}
            </span>
          )}
        </div>

        {/* Body */}
        <div className="min-h-0 overflow-y-auto px-6 py-5">
          {isLoading || !program ? (
            <div className="space-y-4">
              <Skeleton className="h-40 w-full rounded-xl" />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 rounded-xl" />
                ))}
              </div>
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-40 w-full rounded-xl" />
            </div>
          ) : (
            <div className="space-y-5">
              {program.imageUrl && (
                <div className="overflow-hidden rounded-xl border border-border/70">
                  <img
                    src={program.imageUrl}
                    alt=""
                    className="h-[clamp(140px,26vw,240px)] w-full object-cover"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatCard
                  icon={CalendarDays}
                  label={t("admin.programDetail.duration")}
                  value={t("admin.programDetail.days", {
                    count: program.totalDays,
                  })}
                  hint={t("admin.programDetail.weeks", {
                    count: program.durationWeeks,
                  })}
                />
                <StatCard
                  icon={Clock}
                  label={t("admin.programDetail.perSession")}
                  value={program.durationPerSession || "—"}
                />
                <StatCard
                  icon={Flame}
                  label={t("admin.programDetail.calories")}
                  value={t("admin.programDetail.caloriesValue", {
                    count: program.caloriesPerSession || 0,
                  })}
                />
                <StatCard
                  icon={Gauge}
                  label={t("admin.programDetail.difficulty")}
                  value={
                    <span
                      className={cn(
                        "inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold",
                        difficultyClass,
                      )}
                    >
                      {t(
                        DIFFICULTY_KEYS[
                          program.difficulty as keyof typeof DIFFICULTY_KEYS
                        ] ?? DIFFICULTY_KEYS.beginner,
                      )}
                    </span>
                  }
                />
              </div>

              {program.description && (
                <FormSection
                  icon={Dumbbell}
                  title={t("admin.programDetail.description")}
                >
                  <p className="text-sm leading-relaxed text-foreground/90">
                    {program.description}
                  </p>
                </FormSection>
              )}

              {program.goals?.length > 0 && (
                <FormSection icon={Target} title={t("admin.programDetail.goals")}>
                  <div className="flex flex-wrap gap-1.5">
                    {program.goals.map((goal, index) => (
                      <span
                        key={`${goal}-${index}`}
                        className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary-strong"
                      >
                        {goal}
                      </span>
                    ))}
                  </div>
                </FormSection>
              )}

              <ProgramActivitySections programId={program.id} />

              <FormSection
                icon={CalendarDays}
                title={t("admin.programDetail.schedule")}
              >
                {schedule.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border/70 px-3 py-6 text-center text-xs text-muted-foreground">
                    {t("admin.programDetail.emptySchedule")}
                  </p>
                ) : (
                  <div className="space-y-4">
                    {schedule.map((group) => (
                      <div key={group.day}>
                        <div className="mb-2 flex items-center gap-2">
                          <span className="text-sm font-semibold">
                            {dayLabel(group.day)}
                          </span>
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                            {t("admin.programForm.schedule.exerciseCount", {
                              count: group.items.length,
                            })}
                          </span>
                        </div>

                        <div className="space-y-2">
                          {group.items.map((item, idx) => (
                            <div
                              key={item.id || `${group.day}-${idx}`}
                              className="flex flex-wrap items-center gap-2 rounded-lg border border-border/70 bg-background px-3 py-2"
                            >
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-muted text-xs font-bold text-muted-foreground">
                                {idx + 1}
                              </span>
                              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                                {item.exercise?.name || "—"}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {t("admin.programDetail.sets")} {item.sets}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {t("admin.programDetail.reps")} {item.reps}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {t("admin.programDetail.rest")} {item.restTime}s
                              </span>
                              {item.exercise?.videoUrl && (
                                <a
                                  href={item.exercise.videoUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary-strong hover:underline"
                                >
                                  <PlayCircle className="h-3.5 w-3.5" />
                                  {t("admin.programDetail.watchDemo")}
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </FormSection>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-2 border-t border-border/70 bg-muted/30 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="hidden text-xs text-muted-foreground sm:block">
            {createdAt &&
              t("admin.programDetail.created", { date: createdAt })}
            {createdAt && updatedAt && " · "}
            {updatedAt &&
              t("admin.programDetail.updated", { date: updatedAt })}
          </p>
          <div className="flex flex-col gap-2 [&>button]:w-full sm:flex-row sm:flex-wrap sm:justify-end sm:[&>button]:w-auto">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("admin.programDetail.close")}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="text-destructive hover:text-destructive"
              disabled={!program || deleting}
              onClick={() => program && onDelete(program)}
            >
              {deleting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              {t("admin.programDetail.delete")}
            </Button>
            <Button
              type="button"
              disabled={!program}
              onClick={() => program && onEdit(program)}
            >
              <Pencil className="mr-2 h-4 w-4" />
              {t("admin.programDetail.edit")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof CalendarDays;
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-card p-3">
      <div className="mb-1.5 flex items-center gap-1.5 text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        <span className="text-xs font-semibold uppercase tracking-wide">
          {label}
        </span>
      </div>
      <p className="text-sm font-bold leading-tight">{value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
