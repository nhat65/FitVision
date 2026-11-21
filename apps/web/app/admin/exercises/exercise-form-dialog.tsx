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
  Dumbbell,
  FileText,
  Film,
  Loader2,
  Save,
} from "lucide-react";
import { useI18n } from "@/components/providers/language-provider";
import { FieldLabel, FormSection } from "@/components/admin/admin-form";
import type { ExerciseItem } from "@/hooks/useExercises";
import {
  DIFFICULTY_KEYS,
  DIFFICULTY_OPTIONS,
  MUSCLE_SUGGESTIONS,
  VideoField,
} from "./exercise-form-ui";

export interface ExerciseFormPayload {
  name: string;
  description: string;
  muscleGroup: string;
  difficulty: string;
  instructions: string;
  videoFile: File | null;
  removeVideo: boolean;
}

interface ExerciseFormDialogProps {
  open: boolean;
  mode: "create" | "edit";
  exercise: ExerciseItem | null;
  onClose: () => void;
  onSubmit: (payload: ExerciseFormPayload) => Promise<void>;
  saving: boolean;
  uploadProgress: number;
}

const EMPTY_FORM = {
  name: "",
  description: "",
  muscleGroup: "",
  difficulty: "beginner",
  instructions: "",
};

export function ExerciseFormDialog({
  open,
  mode,
  exercise,
  onClose,
  onSubmit,
  saving,
  uploadProgress,
}: ExerciseFormDialogProps) {
  const { t } = useI18n();
  const isEdit = mode === "edit";

  const [form, setForm] = useState(EMPTY_FORM);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [existingVideoUrl, setExistingVideoUrl] = useState<string | null>(null);
  const [nameError, setNameError] = useState(false);
  const previewRef = useRef("");

  // Reset form mỗi lần mở dialog
  useEffect(() => {
    if (!open) return;
    setForm(
      isEdit && exercise
        ? {
            name: exercise.name || "",
            description: exercise.description || "",
            muscleGroup: exercise.muscleGroup || "",
            difficulty: exercise.difficulty || "beginner",
            instructions: exercise.instructions || "",
          }
        : EMPTY_FORM,
    );
    setVideoFile(null);
    setPreviewUrl("");
    setExistingVideoUrl(isEdit && exercise ? exercise.videoUrl || null : null);
    setNameError(false);
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = "";
    }
  }, [open, isEdit, exercise]);

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

  const patch = (values: Partial<typeof EMPTY_FORM>) =>
    setForm((prev) => ({ ...prev, ...values }));

  const handleSelectVideo = (file: File) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const url = URL.createObjectURL(file);
    previewRef.current = url;
    setVideoFile(file);
    setPreviewUrl(url);
  };

  const handleClearSelected = () => {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = "";
    }
    setVideoFile(null);
    setPreviewUrl("");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;

    const name = form.name.trim();
    if (!name) {
      setNameError(true);
      return;
    }

    await onSubmit({
      name,
      description: form.description.trim(),
      muscleGroup: form.muscleGroup.trim(),
      difficulty: form.difficulty,
      instructions: form.instructions.trim(),
      videoFile,
      removeVideo: isEdit ? !existingVideoUrl && !videoFile : false,
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !saving) onClose();
      }}
    >
      <DialogContent
        showCloseButton
        closeLabel={t("common.close")}
        className="grid max-h-[92vh] w-full grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-2xl"
      >
        <div className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-6 py-5 pr-14">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-strong">
            <Dumbbell className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <DialogTitle className="text-lg font-bold">
              {isEdit
                ? t("admin.exerciseForm.editTitle")
                : t("admin.exerciseForm.createTitle")}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm">
              {isEdit
                ? t("admin.exerciseForm.editSubtitle")
                : t("admin.exerciseForm.createSubtitle")}
            </DialogDescription>
          </div>
        </div>

        <form
          id="exercise-form"
          onSubmit={handleSubmit}
          className="space-y-4 overflow-y-auto px-6 py-5"
        >
          <FormSection
            icon={Dumbbell}
            title={t("admin.exerciseForm.info")}
            hint={t("admin.exerciseForm.infoHint")}
          >
            <div>
              <FieldLabel htmlFor="exercise-name">
                {t("admin.exerciseForm.name")} *
              </FieldLabel>
              <Input
                id="exercise-name"
                value={form.name}
                onChange={(event) => {
                  patch({ name: event.target.value });
                  if (nameError) setNameError(false);
                }}
                placeholder={t("admin.exerciseForm.namePlaceholder")}
                aria-invalid={nameError}
                className={nameError ? "border-destructive" : undefined}
                autoFocus
              />
              {nameError && (
                <p className="mt-1 text-xs font-medium text-destructive">
                  {t("admin.exerciseForm.error.name")}
                </p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="exercise-muscle">
                  {t("admin.exerciseForm.muscle")}
                </FieldLabel>
                <Input
                  id="exercise-muscle"
                  value={form.muscleGroup}
                  onChange={(event) =>
                    patch({ muscleGroup: event.target.value })
                  }
                  placeholder={t("admin.exerciseForm.musclePlaceholder")}
                  list="muscle-group-suggestions"
                />
                <datalist id="muscle-group-suggestions">
                  {MUSCLE_SUGGESTIONS.map((group) => (
                    <option key={group} value={group} />
                  ))}
                </datalist>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {t("admin.exerciseForm.muscleHint")}
                </p>
              </div>

              <div>
                <FieldLabel>{t("admin.exerciseForm.difficulty")}</FieldLabel>
                <Select
                  value={form.difficulty}
                  onValueChange={(value) => patch({ difficulty: value })}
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
            </div>
          </FormSection>

          <FormSection
            icon={FileText}
            title={t("admin.exerciseForm.details")}
          >
            <div>
              <FieldLabel htmlFor="exercise-description">
                {t("admin.exerciseForm.description")}
              </FieldLabel>
              <Textarea
                id="exercise-description"
                value={form.description}
                onChange={(event) =>
                  patch({ description: event.target.value })
                }
                placeholder={t("admin.exerciseForm.descriptionPlaceholder")}
                className="min-h-20 resize-y"
              />
            </div>
            <div>
              <FieldLabel htmlFor="exercise-instructions">
                {t("admin.exerciseForm.instructions")}
              </FieldLabel>
              <Textarea
                id="exercise-instructions"
                value={form.instructions}
                onChange={(event) =>
                  patch({ instructions: event.target.value })
                }
                placeholder={t(
                  "admin.exerciseForm.instructionsPlaceholder",
                )}
                className="min-h-28 resize-y"
              />
            </div>
          </FormSection>

          <FormSection icon={Film} title={t("admin.exerciseForm.video")}>
            <VideoField
              file={videoFile}
              previewUrl={previewUrl}
              existingUrl={existingVideoUrl}
              progress={uploadProgress}
              onSelectFile={handleSelectVideo}
              onClearSelected={handleClearSelected}
              onRemoveExisting={() => setExistingVideoUrl(null)}
            />
          </FormSection>
        </form>

        <div className="flex flex-col-reverse gap-2 border-t border-border/70 bg-muted/30 px-6 py-4 sm:flex-row sm:items-center sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={saving}
          >
            {t("admin.common.cancel")}
          </Button>
          <Button type="submit" form="exercise-form" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t("admin.exerciseForm.saving")}
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                {isEdit
                  ? t("admin.exerciseForm.submitEdit")
                  : t("admin.exerciseForm.submitCreate")}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
