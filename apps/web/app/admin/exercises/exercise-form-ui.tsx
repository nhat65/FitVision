"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Video, Upload, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/providers/language-provider";

/* -------------------------------------------------------------------------- */
/* Types & hằng số dùng chung cho form bài tập                                */
/* -------------------------------------------------------------------------- */

export const DIFFICULTY_OPTIONS = [
  "beginner",
  "intermediate",
  "advanced",
] as const;

export const DIFFICULTY_KEYS = {
  beginner: "admin.exercises.difficulty.beginner",
  intermediate: "admin.exercises.difficulty.intermediate",
  advanced: "admin.exercises.difficulty.advanced",
} as const;

export function difficultyBadgeClass(level?: string | null) {
  if (level === "beginner") {
    return "border-success/30 bg-success/15 text-success";
  }
  if (level === "intermediate") {
    return "border-warning/30 bg-warning/15 text-warning";
  }
  return "border-destructive/30 bg-destructive/10 text-destructive";
}

export const MUSCLE_SUGGESTIONS = [
  "Chest",
  "Back",
  "Legs",
  "Shoulders",
  "Arms",
  "Core",
  "Cardio",
  "Full Body",
  "General",
];

const VIDEO_TYPES = ["video/mp4", "video/webm", "video/ogg", "video/quicktime"];
const MAX_VIDEO_BYTES = 200 * 1024 * 1024;

export function resolveVideoSrc(url?: string | null): string {
  if (!url) return "";
  if (/^(https?:|blob:|data:)/.test(url)) return url;
  const base = process.env.NEXT_PUBLIC_API_URL || "";
  return `${base}${url}`;
}

/* -------------------------------------------------------------------------- */
/* Ô chọn / xem trước video                                                   */
/* -------------------------------------------------------------------------- */

export function VideoField({
  file,
  previewUrl,
  existingUrl,
  progress,
  onSelectFile,
  onClearSelected,
  onRemoveExisting,
}: {
  file: File | null;
  previewUrl: string;
  existingUrl?: string | null;
  progress?: number;
  onSelectFile: (file: File) => void;
  onClearSelected: () => void;
  onRemoveExisting?: () => void;
}) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const source = file ? previewUrl : resolveVideoSrc(existingUrl);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    if (!picked) return;

    if (!VIDEO_TYPES.includes(picked.type)) {
      toast.error(t("admin.exerciseForm.error.videoType"));
      event.target.value = "";
      return;
    }
    if (picked.size > MAX_VIDEO_BYTES) {
      toast.error(t("admin.exerciseForm.error.videoSize"));
      event.target.value = "";
      return;
    }

    onSelectFile(picked);
    event.target.value = "";
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={VIDEO_TYPES.join(",")}
        className="hidden"
        onChange={handleChange}
      />

      {source ? (
        <div className="space-y-2">
          <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border/70 bg-stage">
            <video
              key={source}
              src={source}
              controls
              preload="metadata"
              controlsList="nodownload"
              className="absolute inset-0 h-full w-full"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
              {file
                ? `${t("admin.exerciseForm.video.new")}: ${file.name} · ${(
                    file.size /
                    (1024 * 1024)
                  ).toFixed(2)} MB`
                : t("admin.exerciseForm.video.current")}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={Boolean(progress && progress > 0 && progress < 100)}
            >
              <Upload className="mr-2 h-4 w-4" />
              {t("admin.exerciseForm.video.change")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={file ? onClearSelected : onRemoveExisting}
              disabled={Boolean(progress && progress > 0 && progress < 100)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {file
                ? t("admin.exerciseForm.video.remove")
                : t("admin.exerciseForm.video.removeCurrent")}
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/40 text-muted-foreground transition-colors hover:bg-muted/60"
        >
          <Video className="h-7 w-7" />
          <span className="text-xs font-medium">
            {t("admin.exerciseForm.video.empty")}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-semibold">
            <Upload className="h-3.5 w-3.5" />
            {t("admin.exerciseForm.video.choose")}
          </span>
        </button>
      )}

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {t("admin.exerciseForm.videoHint")}
      </p>

      {typeof progress === "number" && progress > 0 && progress < 100 && (
        <>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full bg-primary transition-[width]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {t("admin.exerciseForm.video.uploading", { percent: progress })}
          </p>
        </>
      )}
    </>
  );
}
