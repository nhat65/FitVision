"use client";

import { useMemo, useState } from "react";
import {
  ChevronRight,
  Dumbbell,
  Eye,
  Film,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/admin-states";
import { Card } from "@/components/ui/card";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useI18n } from "@/components/providers/language-provider";
import {
  useCreateExercise,
  useDeleteExercise,
  useExercises,
  useUpdateExercise,
  type ExerciseItem,
} from "@/hooks/useExercises";
import { uploadVideoToCloudinary } from "@/lib/uploadVideo";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@/lib/i18n";
import { ExerciseFormDialog, type ExerciseFormPayload } from "./exercise-form-dialog";
import { ExerciseDetailDialog } from "./exercise-detail-dialog";
import { DeleteExerciseDialog } from "./delete-exercise-dialog";
import {
  DIFFICULTY_KEYS,
  DIFFICULTY_OPTIONS,
  difficultyBadgeClass,
} from "./exercise-form-ui";

const SORT_OPTIONS = ["newest", "name", "usage"] as const;

type SortOption = (typeof SORT_OPTIONS)[number];

const SORT_KEYS: Record<SortOption, TranslationKey> = {
  newest: "admin.exercises.sort.newest",
  name: "admin.exercises.sort.name",
  usage: "admin.exercises.sort.usage",
};

const NONE_MUSCLE = "__none__";

export default function ExercisesManagement() {
  const { t, locale } = useI18n();

  const {
    data: exercises = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useExercises();

  const createExerciseMutation = useCreateExercise();
  const updateExerciseMutation = useUpdateExercise();
  const deleteExerciseMutation = useDeleteExercise();

  const [searchTerm, setSearchTerm] = useState("");
  const [muscleFilter, setMuscleFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [sort, setSort] = useState<SortOption>("newest");

  const [detailExercise, setDetailExercise] = useState<ExerciseItem | null>(null);
  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [editingExercise, setEditingExercise] = useState<ExerciseItem | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name?: string | null;
    planCount?: number;
  } | null>(null);

  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const muscleGroups = useMemo(() => {
    const groups = new Set<string>();
    exercises.forEach((exercise) => {
      const group = (exercise.muscleGroup || "").trim();
      if (group) groups.add(group);
    });
    return [...groups].sort((a, b) => a.localeCompare(b, locale));
  }, [exercises, locale]);

  const hasUnassignedMuscle = useMemo(
    () => exercises.some((exercise) => !(exercise.muscleGroup || "").trim()),
    [exercises],
  );

  const stats = useMemo(() => {
    const total = exercises.length;
    const withVideo = exercises.filter((exercise) => Boolean(exercise.videoUrl))
      .length;
    const used = exercises.filter((exercise) => (exercise.planCount ?? 0) > 0)
      .length;
    const missingInstructions = exercises.filter(
      (exercise) => !(exercise.instructions || "").trim(),
    ).length;

    return { total, withVideo, used, missingInstructions };
  }, [exercises]);

  const filteredExercises = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();

    const result = exercises.filter((exercise) => {
      const matchesTerm =
        !term ||
        (exercise.name || "").toLowerCase().includes(term) ||
        (exercise.muscleGroup || "").toLowerCase().includes(term) ||
        (exercise.description || "").toLowerCase().includes(term) ||
        (exercise.difficulty || "").toLowerCase().includes(term);

      const group = (exercise.muscleGroup || "").trim();
      const matchesMuscle =
        muscleFilter === "all" ||
        (muscleFilter === NONE_MUSCLE ? !group : group === muscleFilter);

      const matchesDifficulty =
        difficultyFilter === "all" || exercise.difficulty === difficultyFilter;

      return matchesTerm && matchesMuscle && matchesDifficulty;
    });

    return [...result].sort((a, b) => {
      switch (sort) {
        case "name":
          return (a.name || "").localeCompare(b.name || "", locale);
        case "usage":
          return (b.planCount ?? 0) - (a.planCount ?? 0);
        default:
          return (
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
          );
      }
    });
  }, [exercises, searchTerm, muscleFilter, difficultyFilter, sort, locale]);

  const hasActiveFilters =
    Boolean(searchTerm) ||
    muscleFilter !== "all" ||
    difficultyFilter !== "all";

  const clearFilters = () => {
    setSearchTerm("");
    setMuscleFilter("all");
    setDifficultyFilter("all");
    setSort("newest");
  };

  /* ------------------------------- Upload -------------------------------- */

  const uploadVideo = async (file: File) => {
    const toastId = "exercise-video";
    toast.loading(t("admin.exercises.toast.uploadingVideo"), { id: toastId });
    setUploadProgress(1);
    const data = await uploadVideoToCloudinary(file, (percent) => {
      setUploadProgress(percent);
      toast.loading(
        `${t("admin.exercises.toast.uploadingVideo")} ${percent}%`,
        { id: toastId },
      );
    });
    toast.success(t("admin.exercises.toast.uploadedVideo"), { id: toastId });
    return data;
  };

  /* ------------------------------- Create -------------------------------- */

  const handleCreate = async (payload: ExerciseFormPayload) => {
    try {
      setSaving(true);
      const videoData = payload.videoFile
        ? await uploadVideo(payload.videoFile)
        : null;

      await createExerciseMutation.mutateAsync({
        name: payload.name,
        description: payload.description,
        muscleGroup: payload.muscleGroup,
        difficulty: payload.difficulty,
        instructions: payload.instructions,
        videoUrl: videoData?.url,
        videoPublicId: videoData?.publicId,
        videoDuration: videoData?.duration,
      });

      toast.success(t("admin.exercises.toast.created"));
      setFormMode(null);
    } catch (err: any) {
      toast.dismiss("exercise-video");
      toast.error(err?.message || t("admin.common.errorDescription"));
    } finally {
      setSaving(false);
      setUploadProgress(0);
    }
  };

  /* -------------------------------- Update ------------------------------- */

  const handleUpdate = async (payload: ExerciseFormPayload) => {
    if (!editingExercise) return;
    try {
      setSaving(true);
      const videoData = payload.videoFile
        ? await uploadVideo(payload.videoFile)
        : null;

      await updateExerciseMutation.mutateAsync({
        id: editingExercise.id,
        name: payload.name,
        description: payload.description,
        muscleGroup: payload.muscleGroup,
        difficulty: payload.difficulty,
        instructions: payload.instructions,
        ...(videoData
          ? {
              videoUrl: videoData.url,
              videoPublicId: videoData.publicId,
              videoDuration: videoData.duration,
            }
          : payload.removeVideo
            ? { videoUrl: "", videoPublicId: "" }
            : {}),
      });

      toast.success(t("admin.exercises.toast.updated"));
      setFormMode(null);
      setEditingExercise(null);
    } catch (err: any) {
      toast.dismiss("exercise-video");
      toast.error(err?.message || t("admin.common.errorDescription"));
    } finally {
      setSaving(false);
      setUploadProgress(0);
    }
  };

  /* -------------------------------- Delete ------------------------------- */

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteExerciseMutation.mutateAsync(deleteTarget.id);
      toast.success(t("admin.exercises.toast.deleted"));
      if (detailExercise?.id === deleteTarget.id) setDetailExercise(null);
      if (editingExercise?.id === deleteTarget.id) {
        setEditingExercise(null);
        setFormMode(null);
      }
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err?.message || t("admin.common.errorDescription"));
    }
  };

  /* -------------------------------- Render ------------------------------- */

  const header = (
    <AdminPageHeader
      title={t("admin.exercises.title")}
      description={t("admin.exercises.subtitle")}
      actions={
        <>
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching || isLoading}
          >
            <RefreshCw
              className={cn("mr-2 h-4 w-4", isFetching && "animate-spin")}
            />
            {t("admin.exercises.refresh")}
          </Button>
          <Button
            className="flex items-center gap-2"
            onClick={() => {
              setEditingExercise(null);
              setFormMode("create");
            }}
          >
            <Plus className="h-5 w-5" />
            {t("admin.exercises.add")}
          </Button>
        </>
      }
    />
  );

  if (isLoading) {
    return (
      <div>
        {header}
        <div className="mb-4 h-[46px] animate-pulse rounded-2xl bg-muted/40" />
        <Card className="overflow-hidden">
          <AdminTableSkeleton rows={6} cols={5} />
        </Card>
      </div>
    );
  }

  if (isError && exercises.length === 0) {
    return (
      <div>
        {header}
        <AdminErrorState
          title={t("admin.exercises.loadErrorTitle")}
          message={
            (error as Error)?.message ||
            t("admin.exercises.loadErrorDescription")
          }
          onRetry={() => refetch()}
          className="mx-auto max-w-lg"
        />
      </div>
    );
  }

  const from = filteredExercises.length ? 1 : 0;
  const to = filteredExercises.length;

  return (
    <div>
      {header}

      {/* Summary */}
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 shadow-sm">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Dumbbell className="h-4 w-4 text-primary-strong" />
          {t("admin.exercises.summary.total", { count: stats.total })}
        </span>
        <span
          className="hidden h-4 w-px bg-border sm:block"
          aria-hidden="true"
        />
        <span className="text-sm text-muted-foreground">
          {t("admin.exercises.summary.meta", {
            video: stats.withVideo,
            used: stats.used,
          })}
        </span>
        {stats.missingInstructions > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/15 px-2.5 py-1 text-xs font-semibold text-warning sm:ml-auto">
            <TriangleAlert className="h-3.5 w-3.5" />
            {t("admin.exercises.summary.missingInstructions", {
              count: stats.missingInstructions,
            })}
          </span>
        )}
      </div>

      <Card className="overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-border/60 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("admin.exercises.searchPlaceholder")}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="pl-9"
                aria-label={t("admin.common.search")}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={muscleFilter} onValueChange={setMuscleFilter}>
                <SelectTrigger
                  className="w-full sm:w-[190px]"
                  aria-label={t("admin.exercises.filterMuscle")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {t("admin.exercises.filterMuscle")}:{" "}
                    {t("admin.common.all")}
                  </SelectItem>
                  {muscleGroups.map((group) => (
                    <SelectItem key={group} value={group}>
                      {group}
                    </SelectItem>
                  ))}
                  {hasUnassignedMuscle && (
                    <SelectItem value={NONE_MUSCLE}>
                      {t("admin.exercises.muscleNone")}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>

              <Select
                value={difficultyFilter}
                onValueChange={setDifficultyFilter}
              >
                <SelectTrigger
                  className="w-full sm:w-[168px]"
                  aria-label={t("admin.exercises.filterDifficulty")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {t("admin.exercises.filterDifficulty")}:{" "}
                    {t("admin.common.all")}
                  </SelectItem>
                  {DIFFICULTY_OPTIONS.map((level) => (
                    <SelectItem key={level} value={level}>
                      {t(DIFFICULTY_KEYS[level])}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={sort}
                onValueChange={(value) => setSort(value as SortOption)}
              >
                <SelectTrigger
                  className="w-full sm:w-[180px]"
                  aria-label={t("admin.exercises.sortBy")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {t(SORT_KEYS[option])}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  {t("admin.common.clearFilters")}
                </Button>
              )}
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            {filteredExercises.length === 0
              ? t("admin.exercises.empty")
              : t("admin.common.showing", {
                  from,
                  to,
                  total: exercises.length,
                })}
          </p>
        </div>

        {filteredExercises.length === 0 ? (
          <AdminEmptyState
            title={
              hasActiveFilters
                ? t("admin.exercises.empty")
                : t("admin.exercises.emptyTitle")
            }
            description={
              hasActiveFilters
                ? t("admin.exercises.emptyDescription")
                : t("admin.exercises.emptyCreate")
            }
            className="border-0 bg-transparent shadow-none"
            action={
              hasActiveFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  {t("admin.common.clearFilters")}
                </Button>
              ) : (
                <Button onClick={() => setFormMode("create")}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t("admin.exercises.add")}
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.exercises.col.name")}</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    {t("admin.exercises.col.muscle")}
                  </TableHead>
                  <TableHead className="hidden md:table-cell">
                    {t("admin.exercises.col.difficulty")}
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">
                    {t("admin.exercises.col.video")}
                  </TableHead>
                  <TableHead className="hidden xl:table-cell">
                    {t("admin.exercises.col.used")}
                  </TableHead>
                  <TableHead className="hidden xl:table-cell">
                    {t("admin.exercises.col.updated")}
                  </TableHead>
                  <TableHead className="hidden text-right sm:table-cell">
                    {t("admin.exercises.col.actions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredExercises.map((exercise) => (
                  <TableRow
                    key={exercise.id}
                    className="cursor-pointer"
                    onClick={() => setDetailExercise(exercise)}
                  >
                    <TableCell className="font-semibold">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/40 text-muted-foreground">
                          <Dumbbell className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 font-semibold sm:line-clamp-1">
                            {exercise.name || "—"}
                          </p>
                          {exercise.description && (
                            <p className="mt-0.5 hidden max-w-md truncate text-xs font-normal text-muted-foreground sm:block">
                              {exercise.description}
                            </p>
                          )}
                        </div>
                        <ChevronRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground sm:hidden" />
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        {exercise.muscleGroup || t("admin.exercises.muscleNone")}
                      </span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <span
                        className={cn(
                          "inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold",
                          difficultyBadgeClass(exercise.difficulty),
                        )}
                      >
                        {t(
                          DIFFICULTY_KEYS[
                            (exercise.difficulty ||
                              "beginner") as keyof typeof DIFFICULTY_KEYS
                          ] ?? DIFFICULTY_KEYS.beginner,
                        )}
                      </span>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {exercise.videoUrl ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-strong">
                          <Film className="h-3.5 w-3.5" />
                          {t("admin.exercises.video.yes")}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {t("admin.exercises.video.no")}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground xl:table-cell">
                      {t("admin.exercises.usedIn", {
                        count: exercise.planCount ?? 0,
                      })}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground xl:table-cell">
                      {formatDate(exercise.updatedAt, locale)}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <div
                        className="flex items-center justify-end gap-1.5"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => setDetailExercise(exercise)}
                          title={t("admin.exercises.view")}
                          aria-label={t("admin.exercises.view")}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => {
                            setEditingExercise(exercise);
                            setFormMode("edit");
                          }}
                          title={t("admin.exercises.edit")}
                          aria-label={t("admin.exercises.edit")}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() =>
                            setDeleteTarget({
                              id: exercise.id,
                              name: exercise.name,
                              planCount: exercise.planCount ?? 0,
                            })
                          }
                          disabled={deleteExerciseMutation.isPending}
                          title={t("admin.exercises.delete")}
                          aria-label={t("admin.exercises.delete")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      <ExerciseFormDialog
        open={formMode !== null}
        mode={formMode === "edit" ? "edit" : "create"}
        exercise={formMode === "edit" ? editingExercise : null}
        onClose={() => {
          if (saving) return;
          setFormMode(null);
          setEditingExercise(null);
        }}
        onSubmit={formMode === "edit" ? handleUpdate : handleCreate}
        saving={saving}
        uploadProgress={uploadProgress}
      />

      <ExerciseDetailDialog
        exercise={detailExercise}
        onClose={() => setDetailExercise(null)}
        onEdit={(exercise) => {
          setDetailExercise(null);
          setEditingExercise(exercise);
          setFormMode("edit");
        }}
        onDelete={(exercise) =>
          setDeleteTarget({
            id: exercise.id,
            name: exercise.name,
            planCount: exercise.planCount ?? 0,
          })
        }
        deleting={deleteExerciseMutation.isPending}
      />

      <DeleteExerciseDialog
        target={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        deleting={deleteExerciseMutation.isPending}
      />
    </div>
  );
}
