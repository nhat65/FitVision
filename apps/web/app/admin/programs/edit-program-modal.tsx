// components/admin/edit-program-modal.tsx
"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ImageIcon,
  ImagePlus,
  ListChecks,
  Loader2,
  Plus,
  Target,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/providers/language-provider";

interface AvailableExercise {
  id: string;
  name: string;
  muscleGroup?: string | null;
  difficulty?: string;
}

interface PlanExercise {
  id: string;
  order: number;
  exerciseId: string;
  sets: number;
  reps: string;
  restTime: number;
}

interface EditingProgram {
  id: string;
  name: string;
  description: string;
  goals: string[];
  totalDays: number;
  durationWeeks: number;
  durationPerSession: string;
  caloriesPerSession: number;
  difficulty: string;
  sessionsPerWeek: 3 | 4 | 5 | 6;
  imageUrl?: string | null;
  imagePublicId?: string | null;
}

interface EditProgramModalProps {
  isOpen: boolean;
  program: EditingProgram | null;
  dailyExercises: {
    [key: string]: PlanExercise[];
  };
  onClose: () => void;
  onUpdate: (id: string, data: any) => Promise<void>;
  availableExercises: AvailableExercise[];
  updating: boolean;
}

const SESSION_OPTIONS = [3, 4, 5, 6] as const;
const DIFFICULTY_OPTIONS = ["beginner", "intermediate", "advanced"] as const;

const DIFFICULTY_KEYS = {
  beginner: "admin.programForm.difficulty.beginner",
  intermediate: "admin.programForm.difficulty.intermediate",
  advanced: "admin.programForm.difficulty.advanced",
} as const;

const getDaysBySessions = (sessions: number): string[] => {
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
};

const DAY_DATE: Record<string, Date> = {
  Monday: new Date(2024, 0, 1),
  Tuesday: new Date(2024, 0, 2),
  Wednesday: new Date(2024, 0, 3),
  Thursday: new Date(2024, 0, 4),
  Friday: new Date(2024, 0, 5),
  Saturday: new Date(2024, 0, 6),
  Sunday: new Date(2024, 0, 7),
};

const WEEK_ORDER = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

/* -------------------------------------------------------------------------- */
/* Layout helpers                                                             */
/* -------------------------------------------------------------------------- */

function Section({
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

function FieldLabel({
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

/* -------------------------------------------------------------------------- */

export function EditProgramModal({
  isOpen,
  program,
  dailyExercises: initialExercises,
  onClose,
  onUpdate,
  availableExercises,
  updating,
}: EditProgramModalProps) {
  const { t, locale } = useI18n();
  const [formData, setFormData] = useState<EditingProgram | null>(null);
  const [dailyExercises, setDailyExercises] = useState(initialExercises);
  const [goalInput, setGoalInput] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const [removeImage, setRemoveImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [expandedDays, setExpandedDays] = useState<{ [key: string]: boolean }>(
    {},
  );

  // Reset form khi program thay đổi
  useEffect(() => {
    if (program) {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
      setFormData(program);
      setDailyExercises(initialExercises);
      setGoalInput("");
      setImageFile(null);
      setImagePreviewUrl("");
      setRemoveImage(false);
      // Mở sẵn những ngày đã có bài tập
      const daysWithData = Array.from(
        new Set([
          ...getDaysBySessions(program.sessionsPerWeek),
          ...Object.keys(initialExercises).filter(
            (day) => (initialExercises[day]?.length ?? 0) > 0,
          ),
        ]),
      );
      setExpandedDays(
        Object.fromEntries(
          daysWithData.map((day) => [
            day,
            (initialExercises[day]?.length ?? 0) > 0,
          ]),
        ),
      );
      if (imageInputRef.current) {
        imageInputRef.current.value = "";
      }
    }
    // imagePreviewUrl cố tình không đưa vào deps: chỉ dọn khi đổi program
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [program, initialExercises]);

  const fmt = useMemo(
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

  const dayLabel = (day: string, style: "long" | "short") =>
    fmt[style].format(DAY_DATE[day] ?? DAY_DATE.Monday);

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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

    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    setRemoveImage(false);
  };

  const clearImage = () => {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImageFile(null);
    setImagePreviewUrl("");
    setRemoveImage(true);
    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

  if (!formData) return null;

  const currentImageUrl = removeImage
    ? ""
    : imagePreviewUrl || formData.imageUrl || "";

  const scheduledDays = getDaysBySessions(formData.sessionsPerWeek);
  // Ngày đã có bài tập nhưng nằm ngoài khung buổi/tuần vẫn phải hiển thị,
  // nếu không admin sẽ không thấy và không sửa được bài tập đó.
  const activeDays = Array.from(
    new Set([
      ...scheduledDays,
      ...Object.keys(dailyExercises).filter(
        (day) => (dailyExercises[day]?.length ?? 0) > 0,
      ),
    ]),
  ).sort((a, b) => WEEK_ORDER.indexOf(a) - WEEK_ORDER.indexOf(b));
  const totalExercises = activeDays.reduce(
    (sum, day) => sum + (dailyExercises[day]?.length ?? 0),
    0,
  );

  const toggleDay = (day: string) => {
    setExpandedDays((prev) => ({
      ...prev,
      [day]: !prev[day],
    }));
  };

  const addGoal = () => {
    const value = goalInput.trim();
    if (!value) return;
    if (formData.goals.includes(value)) {
      setGoalInput("");
      return;
    }
    setFormData({
      ...formData,
      goals: [...formData.goals, value],
    });
    setGoalInput("");
  };

  const removeGoal = (index: number) => {
    setFormData({
      ...formData,
      goals: formData.goals.filter((_, i) => i !== index),
    });
  };

  const addExerciseToDay = (day: string) => {
    setDailyExercises((prev) => {
      const currentExercises = prev[day] ?? [];
      const newExercise = {
        id: `temp-${Date.now()}-${currentExercises.length}`,
        order: currentExercises.length + 1,
        exerciseId: "",
        sets: 3,
        reps: "10-12",
        restTime: 60,
      };
      return {
        ...prev,
        [day]: [...currentExercises, newExercise],
      };
    });
    setExpandedDays((prev) => ({ ...prev, [day]: true }));
  };

  const removeExerciseFromDay = (day: string, exerciseId: string) => {
    setDailyExercises((prev) => ({
      ...prev,
      [day]: (prev[day] ?? []).filter((ex) => ex.id !== exerciseId),
    }));
  };

  const updateExerciseInDay = (
    day: string,
    exerciseId: string,
    field: string,
    value: any,
  ) => {
    setDailyExercises((prev) => ({
      ...prev,
      [day]: (prev[day] ?? []).map((ex) =>
        ex.id === exerciseId ? { ...ex, [field]: value } : ex,
      ),
    }));
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast.error(t("admin.programForm.error.name"));
      return;
    }

    const hasUnassignedExercise = activeDays.some((day) =>
      (dailyExercises[day] ?? []).some((exercise) => !exercise.exerciseId),
    );
    if (hasUnassignedExercise) {
      toast.error(t("admin.programForm.error.exercise"));
      return;
    }

    // Tạo planExercises từ dailyExercises (chỉ gửi JSON, không có FormData)
    const planExercises: any[] = [];

    Object.entries(dailyExercises).forEach(([day, exercises]) => {
      exercises.forEach((exercise) => {
        if (exercise.exerciseId) {
          planExercises.push({
            // Chỉ gửi id nếu không phải là exercise mới thêm (không có id tạm thời)
            ...(exercise.id.startsWith("temp-") ? {} : { id: exercise.id }),
            exerciseId: exercise.exerciseId,
            dayOfWeek: day,
            order: exercise.order,
            sets: exercise.sets,
            reps: exercise.reps,
            restTime: exercise.restTime,
          });
        }
      });
    });

    const payload = {
      id: formData.id,
      name: formData.name,
      description: formData.description,
      goals: formData.goals,
      totalDays: formData.totalDays,
      durationWeeks: formData.durationWeeks,
      durationPerSession: formData.durationPerSession,
      caloriesPerSession: formData.caloriesPerSession,
      difficulty: formData.difficulty,
      sessionsPerWeek: formData.sessionsPerWeek,
      planExercises: planExercises,
      imageFile,
      removeImage: removeImage && !imageFile,
    };

    await onUpdate(formData.id, payload);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton
        closeLabel={t("common.close")}
        className="grid max-h-[92vh] w-full grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-5xl"
      >
        {/* Header */}
        <div className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-6 py-5 pr-14">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-strong">
            <CalendarDays className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <DialogTitle className="text-lg font-bold sm:text-xl">
              {t("admin.programForm.title")}
            </DialogTitle>
            <DialogDescription className="mt-1 truncate text-sm">
              {t("admin.programForm.subtitle")}
            </DialogDescription>
          </div>
        </div>

        {/* Body */}
        <div className="min-h-0 overflow-y-auto px-6 py-5">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
            {/* Cột chính */}
            <div className="space-y-5">
              <Section
                icon={ListChecks}
                title={t("admin.programForm.section.info")}
                hint={t("admin.programForm.section.infoHint")}
              >
                <div>
                  <FieldLabel htmlFor="program-name">
                    {t("admin.programForm.name")} *
                  </FieldLabel>
                  <Input
                    id="program-name"
                    placeholder={t("admin.programForm.namePlaceholder")}
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel>{t("admin.programForm.difficulty")}</FieldLabel>
                    <Select
                      value={formData.difficulty}
                      onValueChange={(value) =>
                        setFormData({ ...formData, difficulty: value })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DIFFICULTY_OPTIONS.map((level) => (
                          <SelectItem key={level} value={level}>
                            {t(DIFFICULTY_KEYS[level])}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <FieldLabel>{t("admin.programForm.sessions")}</FieldLabel>
                    <Select
                      value={String(formData.sessionsPerWeek)}
                      onValueChange={(value) =>
                        setFormData({
                          ...formData,
                          sessionsPerWeek: parseInt(value) as 3 | 4 | 5 | 6,
                        })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SESSION_OPTIONS.map((count) => (
                          <SelectItem key={count} value={String(count)}>
                            {t("admin.programForm.sessionsOption", {
                              count,
                              days: getDaysBySessions(count)
                                .map((day) => dayLabel(day, "short"))
                                .join(", "),
                            })}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="program-description">
                    {t("admin.programForm.description")}
                  </FieldLabel>
                  <Textarea
                    id="program-description"
                    placeholder={t("admin.programForm.descriptionPlaceholder")}
                    className="min-h-24 resize-y"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                  />
                </div>
              </Section>

              <Section
                icon={CalendarDays}
                title={t("admin.programForm.schedule.title")}
                hint={t("admin.programForm.schedule.hint", {
                  count: formData.sessionsPerWeek,
                })}
              >
                <div className="space-y-2.5">
                  {activeDays.map((day, dayIndex) => {
                    const exercises = dailyExercises[day] ?? [];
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
                          onClick={() => toggleDay(day)}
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
                                      onClick={() =>
                                        removeExerciseFromDay(
                                          day,
                                          exercise.id,
                                        )
                                      }
                                      title={t(
                                        "admin.programForm.exercise.remove",
                                      )}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>

                                  <div className="space-y-2">
                                    <div>
                                      <FieldLabel>
                                        {t(
                                          "admin.programForm.exercise.select",
                                        )}{" "}
                                        *
                                      </FieldLabel>
                                      <Select
                                        value={exercise.exerciseId || undefined}
                                        onValueChange={(value) =>
                                          updateExerciseInDay(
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
                                            <SelectItem
                                              key={ex.id}
                                              value={ex.id}
                                            >
                                              {ex.name}
                                              {ex.muscleGroup
                                                ? ` · ${ex.muscleGroup}`
                                                : ""}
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
                                            updateExerciseInDay(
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
                                            updateExerciseInDay(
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
                                            updateExerciseInDay(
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
                                            updateExerciseInDay(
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
                              onClick={() => addExerciseToDay(day)}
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
              </Section>
            </div>

            {/* Cột phụ */}
            <div className="space-y-5">
              <Section icon={ImageIcon} title={t("admin.programForm.cover.title")}>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleImageFileChange}
                />

                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-dashed border-border bg-muted/40">
                  {currentImageUrl ? (
                    <>
                      <img
                        src={currentImageUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={clearImage}
                        className="absolute right-2 top-2 rounded-full bg-stage/70 p-1.5 text-stage-foreground backdrop-blur transition-colors hover:bg-stage"
                        title={t("admin.programForm.cover.remove")}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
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
                    onClick={() => imageInputRef.current?.click()}
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    {imageFile
                      ? t("admin.programForm.cover.change")
                      : t("admin.programForm.cover.upload")}
                  </Button>
                  {removeImage && !imageFile && (
                    <span className="text-xs font-medium text-destructive">
                      {t("admin.programForm.cover.pendingDelete")}
                    </span>
                  )}
                </div>

                {imageFile && (
                  <p className="truncate text-xs text-muted-foreground">
                    {t("admin.programForm.cover.selected", {
                      name: imageFile.name,
                      size: (imageFile.size / 1024 / 1024).toFixed(1),
                    })}
                  </p>
                )}
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {t("admin.programForm.cover.hint")}
                </p>
              </Section>

              <Section icon={ListChecks} title={t("admin.programForm.stats.title")}>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="program-total-days">
                      {t("admin.programForm.stats.totalDays")}
                    </FieldLabel>
                    <Input
                      id="program-total-days"
                      type="number"
                      min={1}
                      value={formData.totalDays}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          totalDays: parseInt(e.target.value) || 0,
                        })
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
                      value={formData.durationWeeks}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          durationWeeks: parseInt(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="program-session-length">
                      {t("admin.programForm.stats.perSession")}
                    </FieldLabel>
                    <Input
                      id="program-session-length"
                      placeholder={t(
                        "admin.programForm.stats.perSessionPlaceholder",
                      )}
                      value={formData.durationPerSession}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          durationPerSession: e.target.value,
                        })
                      }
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
                      value={formData.caloriesPerSession}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          caloriesPerSession: parseInt(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                </div>
              </Section>

              <Section icon={Target} title={t("admin.programForm.goals.title")}>
                <div className="flex gap-2">
                  <Input
                    placeholder={t("admin.programForm.goals.placeholder")}
                    value={goalInput}
                    onChange={(e) => setGoalInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addGoal();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={addGoal}
                    disabled={!goalInput.trim()}
                    title={t("admin.programForm.goals.add")}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>

                {formData.goals.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    {t("admin.programForm.goals.empty")}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {formData.goals.map((goal, idx) => (
                      <span
                        key={`${goal}-${idx}`}
                        className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 py-1 pl-2.5 pr-1 text-xs font-medium text-primary-strong"
                      >
                        {goal}
                        <button
                          type="button"
                          onClick={() => removeGoal(idx)}
                          className="rounded-full p-0.5 transition-colors hover:bg-primary/20"
                          title={t("admin.programForm.exercise.remove")}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </Section>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-2 border-t border-border/70 bg-muted/30 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="hidden text-xs text-muted-foreground sm:block">
            {t("admin.programForm.summary", {
              sessions: formData.sessionsPerWeek,
              exercises: totalExercises,
            })}
          </p>
          <div className="flex gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={updating}
            >
              {t("admin.programForm.cancel")}
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={updating}
              className="min-w-36"
            >
              {updating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("admin.programForm.saving")}
                </>
              ) : (
                <>
                  <Check className="mr-2 h-4 w-4" />
                  {t("admin.programForm.save")}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
