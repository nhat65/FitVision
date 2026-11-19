// components/admin/edit-program-modal.tsx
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
    [key: string]: ScheduleExercise[];
  };
  onClose: () => void;
  onUpdate: (id: string, data: any) => Promise<void>;
  availableExercises: AvailableExercise[];
  updating: boolean;
}

export function EditProgramModal({
  isOpen,
  program,
  dailyExercises: initialExercises,
  onClose,
  onUpdate,
  availableExercises,
  updating,
}: EditProgramModalProps) {
  const { t } = useI18n();
  const dayLabel = useDayLabel();
  const [formData, setFormData] = useState<EditingProgram | null>(null);
  const [dailyExercises, setDailyExercises] = useState(initialExercises);
  const [goalInput, setGoalInput] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const [removeImage, setRemoveImage] = useState(false);
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});
  const imagePreviewRef = useRef("");

  // Reset form khi program thay đổi
  useEffect(() => {
    if (program) {
      if (imagePreviewRef.current) {
        URL.revokeObjectURL(imagePreviewRef.current);
      }
      imagePreviewRef.current = "";
      setFormData(program);
      setDailyExercises(initialExercises);
      setGoalInput("");
      setImageFile(null);
      setImagePreviewUrl("");
      setRemoveImage(false);
      // Mở sẵn những ngày đã có bài tập
      setExpandedDays(
        Object.fromEntries(
          resolveScheduleDays(program.sessionsPerWeek, initialExercises).map(
            (day) => [day, (initialExercises[day]?.length ?? 0) > 0],
          ),
        ),
      );
    }
  }, [program, initialExercises]);

  const handleSelectImage = (file: File) => {
    if (imagePreviewRef.current) {
      URL.revokeObjectURL(imagePreviewRef.current);
    }
    const url = URL.createObjectURL(file);
    imagePreviewRef.current = url;
    setImageFile(file);
    setImagePreviewUrl(url);
    setRemoveImage(false);
  };

  const clearImage = () => {
    if (imagePreviewRef.current) {
      URL.revokeObjectURL(imagePreviewRef.current);
    }
    imagePreviewRef.current = "";
    setImageFile(null);
    setImagePreviewUrl("");
    setRemoveImage(true);
  };

  if (!formData) return null;

  const currentImageUrl = removeImage
    ? ""
    : imagePreviewUrl || formData.imageUrl || "";

  const activeDays = resolveScheduleDays(
    formData.sessionsPerWeek,
    dailyExercises,
  );
  const totalExercises = activeDays.reduce(
    (sum, day) => sum + (dailyExercises[day]?.length ?? 0),
    0,
  );

  const updateField = (patch: Partial<EditingProgram>) =>
    setFormData((prev) => (prev ? { ...prev, ...patch } : prev));

  const toggleDay = (day: string) =>
    setExpandedDays((prev) => ({ ...prev, [day]: !prev[day] }));

  const addGoal = () => {
    const value = goalInput.trim();
    if (!value) return;
    if (formData.goals.includes(value)) {
      setGoalInput("");
      return;
    }
    updateField({ goals: [...formData.goals, value] });
    setGoalInput("");
  };

  const removeGoal = (index: number) => {
    updateField({ goals: formData.goals.filter((_, i) => i !== index) });
  };

  const addExerciseToDay = (day: string) => {
    setDailyExercises((prev) => {
      const currentExercises = prev[day] ?? [];
      const newExercise: ScheduleExercise = {
        id: `temp-${Date.now()}-${currentExercises.length}`,
        order: currentExercises.length + 1,
        exerciseId: "",
        sets: 3,
        reps: "10-12",
        restTime: 60,
      };
      return { ...prev, [day]: [...currentExercises, newExercise] };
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

    await onUpdate(formData.id, {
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
      planExercises,
      imageFile,
      removeImage: removeImage && !imageFile,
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
              <FormSection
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
                    onChange={(e) => updateField({ name: e.target.value })}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel>{t("admin.programForm.difficulty")}</FieldLabel>
                    <Select
                      value={formData.difficulty}
                      onValueChange={(value) =>
                        updateField({ difficulty: value })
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
                        updateField({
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
                      updateField({ description: e.target.value })
                    }
                  />
                </div>
              </FormSection>

              <FormSection
                icon={CalendarDays}
                title={t("admin.programForm.schedule.title")}
                hint={t("admin.programForm.schedule.hint", {
                  count: formData.sessionsPerWeek,
                })}
              >
                <DayScheduleEditor
                  days={activeDays}
                  exercisesByDay={dailyExercises}
                  expandedDays={expandedDays}
                  availableExercises={availableExercises}
                  onToggleDay={toggleDay}
                  onAddExercise={addExerciseToDay}
                  onRemoveExercise={removeExerciseFromDay}
                  onUpdateExercise={updateExerciseInDay}
                />
              </FormSection>
            </div>

            {/* Cột phụ */}
            <div className="space-y-5">
              <FormSection
                icon={ImageIcon}
                title={t("admin.programForm.cover.title")}
              >
                <CoverImageField
                  previewUrl={currentImageUrl}
                  fileName={
                    imageFile
                      ? `${imageFile.name} · ${(
                          imageFile.size /
                          1024 /
                          1024
                        ).toFixed(1)} MB`
                      : null
                  }
                  pendingDelete={removeImage && !imageFile}
                  onSelectFile={handleSelectImage}
                  onRemove={clearImage}
                />
              </FormSection>

              <FormSection
                icon={ListChecks}
                title={t("admin.programForm.stats.title")}
              >
                <StatsFields
                  values={{
                    totalDays: formData.totalDays,
                    durationWeeks: formData.durationWeeks,
                    durationPerSession: formData.durationPerSession,
                    caloriesPerSession: formData.caloriesPerSession,
                  }}
                  onChange={updateField}
                />
              </FormSection>

              <FormSection
                icon={Target}
                title={t("admin.programForm.goals.title")}
              >
                <GoalsField
                  goals={formData.goals}
                  value={goalInput}
                  onValueChange={setGoalInput}
                  onAdd={addGoal}
                  onRemove={removeGoal}
                />
              </FormSection>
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
