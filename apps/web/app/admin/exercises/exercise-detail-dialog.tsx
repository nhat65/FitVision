"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Dumbbell,
  FileText,
  Film,
  Gauge,
  Layers,
  Loader2,
  Pencil,
  Tag,
  Trash2,
} from "lucide-react";
import { useI18n } from "@/components/providers/language-provider";
import { FormSection } from "@/components/admin/admin-form";
import type { ExerciseItem } from "@/hooks/useExercises";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  DIFFICULTY_KEYS,
  difficultyBadgeClass,
  resolveVideoSrc,
} from "./exercise-form-ui";

interface ExerciseDetailDialogProps {
  exercise: ExerciseItem | null;
  onClose: () => void;
  onEdit: (exercise: ExerciseItem) => void;
  onDelete: (exercise: ExerciseItem) => void;
  deleting: boolean;
}

export function ExerciseDetailDialog({
  exercise,
  onClose,
  onEdit,
  onDelete,
  deleting,
}: ExerciseDetailDialogProps) {
  const { t, locale } = useI18n();
  const open = Boolean(exercise);
  const videoSrc = resolveVideoSrc(exercise?.videoUrl);
  const planCount = exercise?.planCount ?? 0;

  const createdAt = formatDate(exercise?.createdAt, locale);
  const updatedAt = formatDate(exercise?.updatedAt, locale);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        showCloseButton
        closeLabel={t("common.close")}
        className="grid max-h-[92vh] w-full grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-2xl"
      >
        <div className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-6 py-5 pr-14">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-strong">
            <Dumbbell className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <DialogTitle className="truncate text-lg font-bold sm:text-xl">
              {exercise?.name || t("admin.exerciseDetail.title")}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm">
              {t("admin.exerciseDetail.subtitle", { count: planCount })}
            </DialogDescription>
          </div>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-2 gap-3">
            <StatCard
              icon={Tag}
              label={t("admin.exerciseDetail.muscle")}
              value={exercise?.muscleGroup || t("admin.exercises.muscleNone")}
              hint={t("admin.exerciseDetail.muscleHint")}
            />
            <StatCard
              icon={Gauge}
              label={t("admin.exerciseDetail.difficulty")}
              value={
                <span
                  className={cn(
                    "inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold",
                    difficultyBadgeClass(exercise?.difficulty),
                  )}
                >
                  {t(
                    DIFFICULTY_KEYS[
                      (exercise?.difficulty || "beginner") as keyof typeof DIFFICULTY_KEYS
                    ] ?? DIFFICULTY_KEYS.beginner,
                  )}
                </span>
              }
            />
            <StatCard
              icon={Layers}
              label={t("admin.exerciseDetail.usedIn")}
              value={t("admin.exercises.usedIn", { count: planCount })}
            />
            <StatCard
              icon={Film}
              label={t("admin.exerciseDetail.video")}
              value={
                exercise?.videoUrl
                  ? t("admin.exerciseDetail.videoAvailable")
                  : t("admin.exerciseDetail.videoMissing")
              }
              tone={exercise?.videoUrl ? "primary" : "muted"}
            />
          </div>

          <FormSection
            icon={FileText}
            title={t("admin.exerciseDetail.description")}
          >
            {exercise?.description ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                {exercise.description}
              </p>
            ) : (
              <p className="text-sm italic text-muted-foreground">
                {t("admin.exerciseDetail.emptyDescription")}
              </p>
            )}
          </FormSection>

          <FormSection
            icon={FileText}
            title={t("admin.exerciseDetail.instructions")}
          >
            {exercise?.instructions ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                {exercise.instructions}
              </p>
            ) : (
              <p className="text-sm italic text-muted-foreground">
                {t("admin.exerciseDetail.emptyInstructions")}
              </p>
            )}
          </FormSection>

          {videoSrc && (
            <FormSection icon={Film} title={t("admin.exerciseDetail.video")}>
              <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border/70 bg-stage">
                <video
                  key={videoSrc}
                  src={videoSrc}
                  controls
                  preload="metadata"
                  controlsList="nodownload"
                  className="absolute inset-0 h-full w-full"
                />
              </div>
            </FormSection>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-border/70 bg-muted/30 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="hidden text-xs text-muted-foreground sm:block">
            {createdAt && t("admin.exerciseDetail.created", { date: createdAt })}
            {createdAt && updatedAt && " · "}
            {updatedAt && t("admin.exerciseDetail.updated", { date: updatedAt })}
          </p>
          <div className="flex flex-col gap-2 [&>button]:w-full sm:flex-row sm:flex-wrap sm:justify-end sm:[&>button]:w-auto">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("admin.exerciseDetail.close")}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="text-destructive hover:text-destructive"
              disabled={!exercise || deleting}
              onClick={() => exercise && onDelete(exercise)}
            >
              {deleting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              {t("admin.exerciseDetail.delete")}
            </Button>
            <Button
              type="button"
              disabled={!exercise}
              onClick={() => exercise && onEdit(exercise)}
            >
              <Pencil className="mr-2 h-4 w-4" />
              {t("admin.exerciseDetail.edit")}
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
  tone = "default",
}: {
  icon: typeof Tag;
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: "default" | "primary" | "muted";
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-card p-3">
      <div className="mb-1.5 flex items-center gap-1.5 text-muted-foreground">
        <Icon
          className={cn(
            "h-3.5 w-3.5",
            tone === "primary" && "text-primary-strong",
          )}
        />
        <span className="text-[10px] font-semibold uppercase tracking-wide">
          {label}
        </span>
      </div>
      <p
        className={cn(
          "text-sm font-bold leading-tight",
          tone === "muted" && "text-muted-foreground",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
