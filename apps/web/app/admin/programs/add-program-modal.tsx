"use client";

import { useEffect, useRef, useState } from "react";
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
  ImageIcon,
  ListChecks,
  Loader2,
  Plus,
  Target,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/providers/language-provider";
import {
  CoverImageField,
  DIFFICULTY_KEYS,
  DIFFICULTY_OPTIONS,
  DayScheduleEditor,
  FieldLabel,
  FormSection,
  GoalsField,
  SESSION_OPTIONS,
  StatsFields,
  getDaysBySessions,
  resolveScheduleDays,
  useDayLabel,
  type AvailableExercise,
  type ScheduleExercise,
} from "./program-form-ui";

export interface CreateProgramPayload {
  name: string;
  description: string;
  goals: string[];
  totalDays: number;
  durationWeeks: number;
  durationPerSession: string;
  caloriesPerSession: number;
  difficulty: string;
  sessionsPerWeek: 3 | 4 | 5 | 6;
  imageFile: File | null;
  planExercises: {
    exerciseId: string;
    dayOfWeek: string;
    order: number;
    sets: number;
    reps: string;
    restTime: number;
  }[];
}

interface AddProgramModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (payload: CreateProgramPayload) => Promise<void>;
  availableExercises: AvailableExercise[];
  creating: boolean;
}

const EMPTY_DAY: ScheduleExercise[] = [];

const emptyExercises = (): Record<string, ScheduleExercise[]> => ({
  Monday: [],
  Tuesday: [],
  Wednesday: [],
  Thursday: [],
  Friday: [],
  Saturday: [],
  Sunday: [],
});

export function AddProgramModal({
  isOpen,
  onClose,
  onCreate,
  availableExercises,
  creating,
}: AddProgramModalProps) {
  const { t } = useI18n();
  const dayLabel = useDayLabel();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [goals, setGoals] = useState<string[]>([]);
  const [goalInput, setGoalInput] = useState("");
  const [difficulty, setDifficulty] = useState("beginner");
  const [sessionsPerWeek, setSessionsPerWeek] = useState<3 | 4 | 5 | 6>(3);
  const [stats, setStats] = useState({
    totalDays: 30,
    durationWeeks: 4,
    durationPerSession: "1 hour",
    caloriesPerSession: 400,
  });
  const [dailyExercises, setDailyExercises] =
    useState<Record<string, ScheduleExercise[]>>(emptyExercises);
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({
    Monday: true,
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const imagePreviewRef = useRef("");

  // Mỗi lần mở form lại reset về trạng thái trống
  useEffect(() => {
    if (!isOpen) return;
    setName("");
    setDescription("");
    setGoals([]);
    setGoalInput("");
    setDifficulty("beginner");
    setSessionsPerWeek(3);
    setStats({
      totalDays: 30,
      durationWeeks: 4,
      durationPerSession: "1 hour",
      caloriesPerSession: 400,
    });
    setDailyExercises(emptyExercises());
    setExpandedDays({ Monday: true });
    setImageFile(null);
    setImagePreviewUrl("");
    if (imagePreviewRef.current) {
      URL.revokeObjectURL(imagePreviewRef.current);
      imagePreviewRef.current = "";
    }
  }, [isOpen]);

  const handleSelectImage = (file: File) => {
    if (imagePreviewRef.current) {
      URL.revokeObjectURL(imagePreviewRef.current);
    }
    const url = URL.createObjectURL(file);
    imagePreviewRef.current = url;
    setImageFile(file);
    setImagePreviewUrl(url);
  };

  const clearImage = () => {
    if (imagePreviewRef.current) {
      URL.revokeObjectURL(imagePreviewRef.current);
    }
    imagePreviewRef.current = "";
    setImageFile(null);
    setImagePreviewUrl("");
  };

  const activeDays = resolveScheduleDays(sessionsPerWeek, dailyExercises);
  const totalExercises = activeDays.reduce(
    (sum, day) => sum + (dailyExercises[day]?.length ?? 0),
    0,
  );

  const addGoal = () => {
    const value = goalInput.trim();
    if (!value) return;
    if (!goals.includes(value)) {
      setGoals((prev) => [...prev, value]);
    }
    setGoalInput("");
  };

  const addExerciseToDay = (day: string) => {
    setDailyExercises((prev) => {
      const currentExercises = prev[day] ?? EMPTY_DAY;
      return {
        ...prev,
        [day]: [
          ...currentExercises,
          {
            id: `temp-${Date.now()}-${currentExercises.length}`,
            order: currentExercises.length + 1,
            exerciseId: "",
            sets: 3,
            reps: "10-12",
            restTime: 60,
          },
        ],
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
    field: keyof ScheduleExercise,
    value: string | number,
  ) => {
    setDailyExercises((prev) => ({
      ...prev,
      [day]: (prev[day] ?? []).map((ex) =>
        ex.id === exerciseId ? { ...ex, [field]: value } : ex,
      ),
    }));
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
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

    const planExercises: CreateProgramPayload["planExercises"] = [];
    Object.entries(dailyExercises).forEach(([day, exercises]) => {
      exercises.forEach((exercise) => {
        if (exercise.exerciseId) {
          planExercises.push({
            exerciseId: exercise.exerciseId,
            dayOfWeek: day,
            order: exercise.order,
            sets: Number(exercise.sets) || 3,
            reps: String(exercise.reps || "10-12"),
            restTime: Number(exercise.restTime) || 60,
          });
        }
      });
    });

    await onCreate({
      name: name.trim(),
      description: description.trim(),
      goals,
      totalDays: Number(stats.totalDays) || 30,
      durationWeeks: Number(stats.durationWeeks) || 4,
      durationPerSession: stats.durationPerSession || "1 hour",
      caloriesPerSession: Number(stats.caloriesPerSession) || 400,
      difficulty,
      sessionsPerWeek,
      imageFile,
      planExercises,
    });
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
            <Plus className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <DialogTitle className="text-lg font-bold sm:text-xl">
              {t("admin.programForm.createTitle")}
            </DialogTitle>
            <DialogDescription className="mt-1 truncate text-sm">
              {t("admin.programForm.createSubtitle")}
            </DialogDescription>
          </div>
        </div>

        {/* Body */}
        <div className="min-h-0 overflow-y-auto px-6 py-5">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-5">
              <FormSection
                icon={ListChecks}
                title={t("admin.programForm.section.info")}
                hint={t("admin.programForm.section.infoHint")}
              >
                <div>
                  <FieldLabel htmlFor="new-program-name">
                    {t("admin.programForm.name")} *
                  </FieldLabel>
                  <Input
                    id="new-program-name"
                    placeholder={t("admin.programForm.namePlaceholder")}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel>{t("admin.programForm.difficulty")}</FieldLabel>
                    <Select value={difficulty} onValueChange={setDifficulty}>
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
                      value={String(sessionsPerWeek)}
                      onValueChange={(value) =>
                        setSessionsPerWeek(parseInt(value) as 3 | 4 | 5 | 6)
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
                  <FieldLabel htmlFor="new-program-description">
                    {t("admin.programForm.description")}
                  </FieldLabel>
                  <Textarea
                    id="new-program-description"
                    placeholder={t("admin.programForm.descriptionPlaceholder")}
                    className="min-h-24 resize-y"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
              </FormSection>

              <FormSection
                icon={CalendarDays}
                title={t("admin.programForm.schedule.title")}
                hint={t("admin.programForm.schedule.hint", {
                  count: sessionsPerWeek,
                })}
              >
                <DayScheduleEditor
                  days={activeDays}
                  exercisesByDay={dailyExercises}
                  expandedDays={expandedDays}
                  availableExercises={availableExercises}
                  onToggleDay={(day) =>
                    setExpandedDays((prev) => ({
                      ...prev,
                      [day]: !prev[day],
                    }))
                  }
                  onAddExercise={addExerciseToDay}
                  onRemoveExercise={removeExerciseFromDay}
                  onUpdateExercise={updateExerciseInDay}
                />
              </FormSection>
            </div>

            <div className="space-y-5">
              <FormSection
                icon={ImageIcon}
                title={t("admin.programForm.cover.title")}
              >
                <CoverImageField
                  previewUrl={imagePreviewUrl}
                  fileName={
                    imageFile
                      ? `${imageFile.name} · ${(
                          imageFile.size /
                          1024 /
                          1024
                        ).toFixed(1)} MB`
                      : null
                  }
                  onSelectFile={handleSelectImage}
                  onRemove={clearImage}
                />
              </FormSection>

              <FormSection
                icon={ListChecks}
                title={t("admin.programForm.stats.title")}
              >
                <StatsFields
                  values={stats}
                  onChange={(patch) =>
                    setStats((prev) => ({ ...prev, ...patch }))
                  }
                />
              </FormSection>

              <FormSection
                icon={Target}
                title={t("admin.programForm.goals.title")}
              >
                <GoalsField
                  goals={goals}
                  value={goalInput}
                  onValueChange={setGoalInput}
                  onAdd={addGoal}
                  onRemove={(index) =>
                    setGoals((prev) => prev.filter((_, i) => i !== index))
                  }
                />
              </FormSection>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-2 border-t border-border/70 bg-muted/30 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="hidden text-xs text-muted-foreground sm:block">
            {t("admin.programForm.summary", {
              sessions: sessionsPerWeek,
              exercises: totalExercises,
            })}
          </p>
          <div className="flex gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={creating}
            >
              {t("admin.programForm.cancel")}
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={creating}
              className="min-w-36"
            >
              {creating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("admin.programForm.creating")}
                </>
              ) : (
                <>
                  <Check className="mr-2 h-4 w-4" />
                  {t("admin.programForm.create")}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
