"use client";

import { useMemo, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CalendarDays,
  ChevronDown,
  ImagePlus,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/providers/language-provider";

/* -------------------------------------------------------------------------- */
/* Types & helpers dùng chung cho form chương trình                           */
/* -------------------------------------------------------------------------- */

export interface ScheduleExercise {
  id: string;
  order: number;
  exerciseId: string;
  sets: number;
  reps: string;
  restTime: number;
}

export interface AvailableExercise {
  id: string;
  name: string;
  muscleGroup?: string | null;
  difficulty?: string;
}

export const WEEK_ORDER = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const DAY_DATE: Record<string, Date> = {
  Monday: new Date(2024, 0, 1),
  Tuesday: new Date(2024, 0, 2),
  Wednesday: new Date(2024, 0, 3),
  Thursday: new Date(2024, 0, 4),
  Friday: new Date(2024, 0, 5),
  Saturday: new Date(2024, 0, 6),
  Sunday: new Date(2024, 0, 7),
};

export const SESSION_OPTIONS = [3, 4, 5, 6] as const;

export const DIFFICULTY_OPTIONS = [
  "beginner",
  "intermediate",
  "advanced",
] as const;

export const DIFFICULTY_KEYS = {
  beginner: "admin.programForm.difficulty.beginner",
  intermediate: "admin.programForm.difficulty.intermediate",
  advanced: "admin.programForm.difficulty.advanced",
} as const;

export function getDaysBySessions(sessions: number): string[] {
  switch (sessions) {
    case 3:
      return ["Monday", "Wednesday", "Friday"];
    case 4:
      return ["Monday", "Tuesday", "Friday", "Saturday"];
    case 5:
      return ["Monday", "Tuesday", "Wednesday", "Saturday", "Sunday"];
    case 6:
      return [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ];
    default:
      return ["Monday", "Wednesday", "Friday"];
  }
}

/** Ngày theo khung buổi/tuần + ngày đã có bài tập (tránh ẩn dữ liệu cũ). */
export function resolveScheduleDays(
  sessionsPerWeek: number,
  exercisesByDay: Record<string, ScheduleExercise[] | undefined>,
): string[] {
  return Array.from(
    new Set([
      ...getDaysBySessions(sessionsPerWeek),
      ...Object.keys(exercisesByDay).filter(
        (day) => (exercisesByDay[day]?.length ?? 0) > 0,
      ),
    ]),
  ).sort((a, b) => WEEK_ORDER.indexOf(a) - WEEK_ORDER.indexOf(b));
}

export function useDayLabel() {
  const { locale } = useI18n();
  const formatters = useMemo(
    () => ({
      long: new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", {
        weekday: "long",
      }),
      short: new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", {
        weekday: "short",
      }),
    }),
    [locale],
  );

  return (day: string, style: "long" | "short" = "long") =>
    formatters[style].format(DAY_DATE[day] ?? DAY_DATE.Monday);
}

/* -------------------------------------------------------------------------- */
/* Khối giao diện                                                             */
/* -------------------------------------------------------------------------- */

export function FormSection({
  icon: Icon,
  title,
  hint,
  children,
}: {
  icon: typeof CalendarDays;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(31,24,18,0.04)]">
      <header className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
        <Icon className="h-4 w-4 shrink-0 text-primary-strong" />
        <h3 className="text-sm font-semibold">{title}</h3>
        {hint ? (
          <span className="ml-auto text-xs text-muted-foreground">{hint}</span>
        ) : null}
      </header>
      <div className="space-y-4 px-4 py-4">{children}</div>
    </section>
  );
}

export function FieldLabel({
  children,
  htmlFor,
}: {
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
    >
      {children}
    </label>
  );
}

export function CoverImageField({
  previewUrl,
  fileName,
  progress,
  pendingDelete,
  onSelectFile,
  onRemove,
}: {
  previewUrl: string;
  fileName?: string | null;
  progress?: number;
  pendingDelete?: boolean;
  onSelectFile: (file: File) => void;
  onRemove: () => void;
}) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error(t("admin.programForm.error.imageType"));
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(t("admin.programForm.error.imageSize"));
      e.target.value = "";
      return;
    }

    onSelectFile(file);
    e.target.value = "";
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleChange}
      />

      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-dashed border-border bg-muted/40">
        {previewUrl ? (
          <>
            <img
              src={previewUrl}
              alt=""
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={onRemove}
              className="absolute right-2 top-2 rounded-full bg-stage/70 p-1.5 text-stage-foreground backdrop-blur transition-colors hover:bg-stage"
              title={t("admin.programForm.cover.remove")}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-muted-foreground transition-colors hover:bg-muted/60"
          >
            <ImagePlus className="h-7 w-7" />
            <span className="text-xs font-medium">
              {t("admin.programForm.cover.empty")}
            </span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
        >
          <Upload className="mr-2 h-4 w-4" />
          {fileName
            ? t("admin.programForm.cover.change")
            : t("admin.programForm.cover.upload")}
        </Button>
        {pendingDelete && (
          <span className="text-xs font-medium text-destructive">
            {t("admin.programForm.cover.pendingDelete")}
          </span>
        )}
      </div>

      {fileName && (
        <p className="truncate text-xs text-muted-foreground">{fileName}</p>
      )}

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {t("admin.programForm.cover.hint")}
      </p>

      {typeof progress === "number" && progress > 0 && progress < 100 && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </>
  );
}

export function StatsFields({
  values,
  onChange,
}: {
  values: {
    totalDays: number;
    durationWeeks: number;
    durationPerSession: string;
    caloriesPerSession: number;
  };
  onChange: (patch: Partial<StatsFieldsValues>) => void;
}) {
  const { t } = useI18n();

  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <FieldLabel htmlFor="program-total-days">
          {t("admin.programForm.stats.totalDays")}
        </FieldLabel>
        <Input
          id="program-total-days"
          type="number"
          min={1}
          value={values.totalDays}
          onChange={(e) =>
            onChange({ totalDays: parseInt(e.target.value) || 0 })
          }
        />
      </div>
      <div>
        <FieldLabel htmlFor="program-weeks">
          {t("admin.programForm.stats.durationWeeks")}
        </FieldLabel>
        <Input
          id="program-weeks"
          type="number"
          min={1}
          value={values.durationWeeks}
          onChange={(e) =>
            onChange({ durationWeeks: parseInt(e.target.value) || 0 })
          }
        />
      </div>
      <div>
        <FieldLabel htmlFor="program-session-length">
          {t("admin.programForm.stats.perSession")}
        </FieldLabel>
        <Input
          id="program-session-length"
          placeholder={t("admin.programForm.stats.perSessionPlaceholder")}
          value={values.durationPerSession}
          onChange={(e) => onChange({ durationPerSession: e.target.value })}
        />
      </div>
      <div>
        <FieldLabel htmlFor="program-calories">
          {t("admin.programForm.stats.calories")}
        </FieldLabel>
        <Input
          id="program-calories"
          type="number"
          min={0}
          value={values.caloriesPerSession}
          onChange={(e) =>
            onChange({ caloriesPerSession: parseInt(e.target.value) || 0 })
          }
        />
      </div>
    </div>
  );
}

interface StatsFieldsValues {
  totalDays: number;
  durationWeeks: number;
  durationPerSession: string;
  caloriesPerSession: number;
}

export function GoalsField({
  goals,
  value,
  onValueChange,
  onAdd,
  onRemove,
}: {
  goals: string[];
  value: string;
  onValueChange: (value: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}) {
  const { t } = useI18n();

  return (
    <>
      <div className="flex gap-2">
        <Input
          placeholder={t("admin.programForm.goals.placeholder")}
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onAdd();
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onAdd}
          disabled={!value.trim()}
          title={t("admin.programForm.goals.add")}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {goals.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          {t("admin.programForm.goals.empty")}
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {goals.map((goal, index) => (
            <span
              key={`${goal}-${index}`}
              className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 py-1 pl-2.5 pr-1 text-xs font-medium text-primary-strong"
            >
              {goal}
              <button
                type="button"
                onClick={() => onRemove(index)}
                className="rounded-full p-0.5 transition-colors hover:bg-primary/20"
                title={t("admin.programForm.goal.remove")}
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </>
  );
}

export function DayScheduleEditor({
  days,
  exercisesByDay,
  expandedDays,
  availableExercises,
  onToggleDay,
  onAddExercise,
  onRemoveExercise,
  onUpdateExercise,
}: {
  days: string[];
  exercisesByDay: Record<string, ScheduleExercise[] | undefined>;
  expandedDays: Record<string, boolean>;
  availableExercises: AvailableExercise[];
  onToggleDay: (day: string) => void;
  onAddExercise: (day: string) => void;
  onRemoveExercise: (day: string, exerciseId: string) => void;
  onUpdateExercise: (
    day: string,
    exerciseId: string,
    field: keyof ScheduleExercise,
    value: string | number,
  ) => void;
}) {
  const { t } = useI18n();
  const dayLabel = useDayLabel();

  return (
    <div className="space-y-2.5">
      {days.map((day, dayIndex) => {
        const exercises = exercisesByDay[day] ?? [];
        const isExpanded = Boolean(expandedDays[day]);

        return (
          <div
            key={day}
            className={cn(
              "overflow-hidden rounded-lg border transition-colors",
              isExpanded
                ? "border-primary/40 bg-primary/[0.03]"
                : "border-border/70",
            )}
          >
            <button
              type="button"
              onClick={() => onToggleDay(day)}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted/40"
            >
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold",
                  isExpanded
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-background text-muted-foreground",
                )}
              >
                {dayIndex + 1}
              </span>
              <span className="truncate text-sm font-semibold">
                {dayLabel(day, "long")}
              </span>
              {dayLabel(day, "long") !== day && (
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  {day}
                </span>
              )}
              <span
                className={cn(
                  "ml-auto shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                  exercises.length
                    ? "bg-primary/15 text-primary-strong"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {t("admin.programForm.schedule.exerciseCount", {
                  count: exercises.length,
                })}
              </span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                  isExpanded && "rotate-180",
                )}
              />
            </button>

            {isExpanded && (
              <div className="space-y-2.5 border-t border-border/60 px-3 py-3">
                {exercises.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border/70 px-3 py-6 text-center text-xs text-muted-foreground">
                    {t("admin.programForm.schedule.emptyDay")}
                  </p>
                ) : (
                  exercises.map((exercise, idx) => (
                    <div
                      key={exercise.id}
                      className="rounded-lg border border-border/70 bg-background p-3"
                    >
                      <div className="mb-2 flex items-center gap-2">
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          {t("admin.programForm.exercise.title", {
                            index: idx + 1,
                          })}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="ml-auto h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                          onClick={() => onRemoveExercise(day, exercise.id)}
                          title={t("admin.programForm.exercise.remove")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="space-y-2">
                        <div>
                          <FieldLabel>
                            {t("admin.programForm.exercise.select")} *
                          </FieldLabel>
                          <Select
                            value={exercise.exerciseId || undefined}
                            onValueChange={(value) =>
                              onUpdateExercise(
                                day,
                                exercise.id,
                                "exerciseId",
                                value,
                              )
                            }
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue
                                placeholder={t(
                                  "admin.programForm.exercise.select",
                                )}
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {availableExercises.map((ex) => (
                                <SelectItem key={ex.id} value={ex.id}>
                                  {ex.name}
                                  {ex.muscleGroup ? ` · ${ex.muscleGroup}` : ""}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <div>
                            <FieldLabel>
                              {t("admin.programForm.exercise.sets")}
                            </FieldLabel>
                            <Input
                              type="number"
                              min={1}
                              value={exercise.sets}
                              onChange={(e) =>
                                onUpdateExercise(
                                  day,
                                  exercise.id,
                                  "sets",
                                  parseInt(e.target.value) || 0,
                                )
                              }
                            />
                          </div>
                          <div>
                            <FieldLabel>
                              {t("admin.programForm.exercise.reps")}
                            </FieldLabel>
                            <Input
                              placeholder="10-12"
                              value={exercise.reps}
                              onChange={(e) =>
                                onUpdateExercise(
                                  day,
                                  exercise.id,
                                  "reps",
                                  e.target.value,
                                )
                              }
                            />
                          </div>
                          <div>
                            <FieldLabel>
                              {t("admin.programForm.exercise.rest")}
                            </FieldLabel>
                            <Input
                              type="number"
                              min={0}
                              value={exercise.restTime}
                              onChange={(e) =>
                                onUpdateExercise(
                                  day,
                                  exercise.id,
                                  "restTime",
                                  parseInt(e.target.value) || 0,
                                )
                              }
                            />
                          </div>
                          <div>
                            <FieldLabel>
                              {t("admin.programForm.exercise.order")}
                            </FieldLabel>
                            <Input
                              type="number"
                              min={1}
                              value={exercise.order}
                              onChange={(e) =>
                                onUpdateExercise(
                                  day,
                                  exercise.id,
                                  "order",
                                  parseInt(e.target.value) || 0,
                                )
                              }
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full border-dashed"
                  onClick={() => onAddExercise(day)}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  {t("admin.programForm.schedule.addExercise")}
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
