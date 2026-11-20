"use client";

import { useMemo, useState } from "react";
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
import {
  Trash2,
  Eye,
  Plus,
  Pencil,
  Search,
  RefreshCw,
  ImagePlus,
  Layers,
  Gauge,
  CalendarDays,
  Images,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/providers/language-provider";
import { EditProgramModal } from "./edit-program-modal";
import {
  AddProgramModal,
  type CreateProgramPayload,
} from "./add-program-modal";
import { ProgramDetailDialog } from "./program-detail-dialog";
import { DeleteProgramDialog } from "./delete-program-dialog";
import {
  DIFFICULTY_KEYS,
  DIFFICULTY_OPTIONS,
  type ScheduleExercise,
} from "./program-form-ui";
import {
  usePrograms,
  useFetchProgramDetail,
  useCreateProgram,
  useUpdateProgram,
  useDeleteProgram,
  type ProgramItem,
} from "@/hooks/usePrograms";
import { useExercises } from "@/hooks/useExercises";
import { uploadImageToCloudinary } from "@/lib/uploadImage";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import type { TranslationKey } from "@/lib/i18n";

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const SORT_OPTIONS = [
  "newest",
  "name",
  "duration",
  "sessions",
] as const;

type SortOption = (typeof SORT_OPTIONS)[number];

const SORT_KEYS: Record<SortOption, TranslationKey> = {
  newest: "admin.programs.sort.newest",
  name: "admin.programs.sort.name",
  duration: "admin.programs.sort.duration",
  sessions: "admin.programs.sort.sessions",
};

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

function emptyDailyExercises(): Record<string, ScheduleExercise[]> {
  return Object.fromEntries(DAYS_OF_WEEK.map((day) => [day, []]));
}

function StatTile({
  icon: Icon,
  label,
  value,
  hint,
  tone = "default",
}: {
  icon: typeof Layers;
  label: string;
  value: string | number;
  hint?: string;
  tone?: "default" | "primary";
}) {
  return (
    <Card className="gap-0 p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="min-h-[2.2em] text-[11px] font-semibold uppercase leading-snug tracking-wide text-muted-foreground sm:min-h-0">
          {label}
        </p>
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9",
            tone === "primary"
              ? "bg-primary/15 text-primary-strong"
              : "bg-secondary text-muted-foreground",
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-1 text-2xl font-bold leading-tight">{value}</p>
      {hint && (
        <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground sm:line-clamp-1">
          {hint}
        </p>
      )}
    </Card>
  );
}

export default function ProgramsManagement() {
  const { t, locale } = useI18n();

  const {
    data: programs = [],
    isLoading: loadingPrograms,
    isError,
    error,
    refetch,
    isFetching,
  } = usePrograms();

  const { data: availableExercises = [] } = useExercises();

  const createProgramMutation = useCreateProgram();
  const updateProgramMutation = useUpdateProgram();
  const deleteProgramMutation = useDeleteProgram();

  // Fetch chi tiết program theo nhu cầu (dùng chung cache với useProgram)
  const fetchProgramDetail = useFetchProgramDetail();

  const [searchTerm, setSearchTerm] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [sort, setSort] = useState<SortOption>("newest");

  const [selectedProgramId, setSelectedProgramId] = useState<string | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name?: string | null;
  } | null>(null);

  // Add program
  const [showAddForm, setShowAddForm] = useState(false);

  // Edit program
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingProgram, setEditingProgram] = useState<EditingProgram | null>(
    null,
  );
  const [editingDailyExercises, setEditingDailyExercises] = useState<
    Record<string, ScheduleExercise[]>
  >(emptyDailyExercises);

  const hasActiveFilters = Boolean(searchTerm) || difficultyFilter !== "all";

  const stats = useMemo(() => {
    const total = programs.length;
    const withCover = programs.filter((p) => Boolean(p.imageUrl)).length;
    const byDifficulty = {
      beginner: 0,
      intermediate: 0,
      advanced: 0,
    } as Record<string, number>;

    programs.forEach((program) => {
      if (byDifficulty[program.difficulty] !== undefined) {
        byDifficulty[program.difficulty] += 1;
      }
    });

    const top = Object.entries(byDifficulty).sort((a, b) => b[1] - a[1])[0];
    const avgDays = total
      ? Math.round(
          programs.reduce((sum, p) => sum + (p.totalDays || 0), 0) / total,
        )
      : 0;

    return {
      total,
      withCover,
      byDifficulty,
      topDifficulty: (top?.[0] ?? "beginner") as keyof typeof DIFFICULTY_KEYS,
      topCount: top?.[1] ?? 0,
      avgDays,
    };
  }, [programs]);

  const filteredPrograms = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();

    const result = programs.filter((program) => {
      const matchesTerm =
        !term ||
        (program.name || "").toLowerCase().includes(term) ||
        (program.difficulty || "").toLowerCase().includes(term) ||
        (program.description || "").toLowerCase().includes(term);

      const matchesDifficulty =
        difficultyFilter === "all" || program.difficulty === difficultyFilter;

      return matchesTerm && matchesDifficulty;
    });

    return [...result].sort((a, b) => {
      switch (sort) {
        case "name":
          return (a.name || "").localeCompare(b.name || "", locale);
        case "duration":
          return (b.totalDays || 0) - (a.totalDays || 0);
        case "sessions":
          return (b.sessionsPerWeek || 0) - (a.sessionsPerWeek || 0);
        default:
          return (
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
          );
      }
    });
  }, [programs, searchTerm, difficultyFilter, sort, locale]);

  const clearFilters = () => {
    setSearchTerm("");
    setDifficultyFilter("all");
    setSort("newest");
  };

  /* ------------------------------- Create -------------------------------- */

  const handleCreateProgram = async (payload: CreateProgramPayload) => {
    try {
      // Upload ảnh bìa trước (nếu có) rồi mới lưu chương trình
      let imageData: { url: string; publicId: string } | null = null;
      if (payload.imageFile) {
        toast.loading(t("admin.programs.toast.uploadingImage"), {
          id: "program-image",
        });
        imageData = await uploadImageToCloudinary(
          payload.imageFile,
          undefined,
          "programs",
        );
        toast.success(t("admin.programs.toast.uploadedImage"), {
          id: "program-image",
        });
      }

      const { imageFile: _imageFile, ...rest } = payload;
      await createProgramMutation.mutateAsync({
        ...rest,
        imageUrl: imageData?.url,
        imagePublicId: imageData?.publicId,
      });

      toast.success(t("admin.programs.toast.created"));
      setShowAddForm(false);
    } catch (err: any) {
      toast.dismiss("program-image");
      toast.error(err?.message || t("admin.common.errorDescription"));
    }
  };

  /* -------------------------------- Edit --------------------------------- */

  const handleEditProgram = async (program: ProgramItem) => {
    try {
      const programData = await fetchProgramDetail(program.id);

      setEditingProgram({
        id: programData.id,
        name: programData.name,
        description: programData.description || "",
        goals: programData.goals || [],
        totalDays: programData.totalDays || 30,
        durationWeeks: programData.durationWeeks || 4,
        durationPerSession: programData.durationPerSession || "1 hour",
        caloriesPerSession: programData.caloriesPerSession || 400,
        difficulty: programData.difficulty || "beginner",
        sessionsPerWeek: (programData.sessionsPerWeek as 3 | 4 | 5 | 6) || 3,
        imageUrl: programData.imageUrl ?? null,
        imagePublicId: programData.imagePublicId ?? null,
      });

      const exercisesByDay = emptyDailyExercises();
      programData.planExercises?.forEach((exercise) => {
        const day = exercise.dayOfWeek;
        if (!exercisesByDay[day]) return;
        exercisesByDay[day].push({
          id: exercise.id ?? `temp-${exercise.exerciseId}-${exercise.order}`,
          order: exercise.order,
          exerciseId: exercise.exerciseId,
          sets: exercise.sets,
          reps: exercise.reps,
          restTime: exercise.restTime,
        });
      });

      Object.values(exercisesByDay).forEach((list) =>
        list.sort((a, b) => a.order - b.order),
      );

      setEditingDailyExercises(exercisesByDay);
      setSelectedProgramId(null);
      setShowEditForm(true);
    } catch (err: any) {
      console.error("Error fetching program for edit:", err);
      toast.error(t("admin.programs.toast.editLoadFailed"));
    }
  };

  const handleUpdateProgram = async (id: string, payload: any) => {
    try {
      const { imageFile, removeImage, ...rest } = payload;

      let imageData: { url: string; publicId: string } | null = null;
      if (imageFile) {
        toast.loading(t("admin.programs.toast.uploadingImage"), {
          id: "program-image",
        });
        imageData = await uploadImageToCloudinary(
          imageFile,
          undefined,
          "programs",
        );
        toast.success(t("admin.programs.toast.uploadedImage"), {
          id: "program-image",
        });
      }

      await updateProgramMutation.mutateAsync({
        ...rest,
        id,
        ...(imageData
          ? { imageUrl: imageData.url, imagePublicId: imageData.publicId }
          : {}),
        ...(removeImage ? { imageUrl: null, imagePublicId: null } : {}),
      });

      toast.success(t("admin.programs.toast.updated"));
      setShowEditForm(false);
      setEditingProgram(null);
    } catch (err: any) {
      console.error("Error updating program:", err);
      toast.dismiss("program-image");
      toast.error(err?.message || t("admin.common.errorDescription"));
      throw err;
    }
  };

  /* ------------------------------- Delete -------------------------------- */

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProgramMutation.mutateAsync(deleteTarget.id);
      toast.success(t("admin.programs.toast.deleted"));
      if (selectedProgramId === deleteTarget.id) {
        setSelectedProgramId(null);
      }
      if (editingProgram?.id === deleteTarget.id) {
        setShowEditForm(false);
        setEditingProgram(null);
      }
      setDeleteTarget(null);
    } catch (err: any) {
      console.error("Error deleting program:", err);
      toast.error(err?.message || t("admin.common.errorDescription"));
    }
  };

  /* -------------------------------- View --------------------------------- */

  const header = (
    <AdminPageHeader
      title={t("admin.programs.title")}
      description={t("admin.programs.subtitle")}
      actions={
        <>
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching || loadingPrograms}
          >
            <RefreshCw
              className={cn("mr-2 h-4 w-4", isFetching && "animate-spin")}
            />
            {t("admin.programs.refresh")}
          </Button>
          <Button
            className="flex items-center gap-2"
            onClick={() => setShowAddForm(true)}
          >
            <Plus className="h-5 w-5" />
            {t("admin.programs.add")}
          </Button>
        </>
      }
    />
  );

  if (loadingPrograms) {
    return (
      <div>
        {header}
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="h-[92px] animate-pulse bg-muted/40" />
          ))}
        </div>
        <Card className="overflow-hidden">
          <AdminTableSkeleton rows={5} cols={5} />
        </Card>
      </div>
    );
  }

  if (isError && programs.length === 0) {
    return (
      <div>
        {header}
        <AdminErrorState
          title={t("admin.programs.loadErrorTitle")}
          message={
            (error as Error)?.message ||
            t("admin.programs.loadErrorDescription")
          }
          onRetry={() => refetch()}
          className="mx-auto max-w-lg"
        />
      </div>
    );
  }

  const from = filteredPrograms.length ? 1 : 0;
  const to = filteredPrograms.length;

  const difficultySummary = (
    ["beginner", "intermediate", "advanced"] as const
  )
    .filter((level) => stats.byDifficulty[level] > 0)
    .map(
      (level) =>
        `${stats.byDifficulty[level]} ${t(DIFFICULTY_KEYS[level]).toLowerCase()}`,
    )
    .join(" · ");

  return (
    <div>
      {header}

      {/* KPI */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          icon={Layers}
          label={t("admin.programs.stat.total")}
          value={stats.total}
          hint={difficultySummary}
          tone="primary"
        />
        <StatTile
          icon={Images}
          label={t("admin.programs.stat.withCover")}
          value={`${stats.withCover}/${stats.total}`}
          hint={
            stats.total - stats.withCover > 0
              ? t("admin.programs.stat.withCoverHint", {
                  missing: stats.total - stats.withCover,
                })
              : t("admin.programs.stat.allCovered")
          }
        />
        <StatTile
          icon={Gauge}
          label={t("admin.programs.stat.topDifficulty")}
          value={t(DIFFICULTY_KEYS[stats.topDifficulty])}
          hint={t("admin.programs.stat.topDifficultyHint", {
            count: stats.topCount,
          })}
        />
        <StatTile
          icon={CalendarDays}
          label={t("admin.programs.stat.avgDays")}
          value={t("admin.programDetail.days", { count: stats.avgDays })}
          hint={t("admin.programs.stat.avgDaysHint")}
        />
      </div>

      <Card className="overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-border/60 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("admin.programs.searchPlaceholder")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
                aria-label={t("admin.common.search")}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={difficultyFilter}
                onValueChange={setDifficultyFilter}
              >
                <SelectTrigger
                  className="w-full sm:w-[168px]"
                  aria-label={t("admin.programs.filterDifficulty")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {t("admin.programs.filterDifficulty")}:{" "}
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
                  aria-label={t("admin.programs.sortBy")}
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
            {filteredPrograms.length === 0
              ? t("admin.programs.empty")
              : t("admin.common.showing", {
                  from,
                  to,
                  total: programs.length,
                })}
          </p>
        </div>

        {filteredPrograms.length === 0 ? (
          <AdminEmptyState
            title={
              hasActiveFilters
                ? t("admin.programs.empty")
                : t("admin.programs.emptyTitle")
            }
            description={
              hasActiveFilters
                ? t("admin.programs.emptyDescription")
                : t("admin.programs.emptyCreate")
            }
            className="border-0 bg-transparent shadow-none"
            action={
              hasActiveFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  {t("admin.common.clearFilters")}
                </Button>
              ) : (
                <Button onClick={() => setShowAddForm(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t("admin.programs.add")}
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.programs.col.name")}</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    {t("admin.programs.col.difficulty")}
                  </TableHead>
                  <TableHead className="hidden md:table-cell">
                    {t("admin.programs.col.duration")}
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">
                    {t("admin.programs.col.sessions")}
                  </TableHead>
                  <TableHead className="hidden xl:table-cell">
                    {t("admin.programs.col.updated")}
                  </TableHead>
                  <TableHead className="hidden text-right sm:table-cell">
                    {t("admin.programs.col.actions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPrograms.map((program) => (
                  <TableRow
                    key={program.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedProgramId(program.id)}
                  >
                    <TableCell className="font-semibold">
                      <div className="flex items-center gap-3">
                        {program.imageUrl ? (
                          <img
                            src={program.imageUrl}
                            alt=""
                            className="h-10 w-16 shrink-0 rounded-md border border-border/70 object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-16 shrink-0 items-center justify-center rounded-md border border-dashed border-border bg-muted/40">
                            <ImagePlus className="h-4 w-4 text-muted-foreground" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 font-semibold sm:line-clamp-1">
                            {program.name || "—"}
                          </p>
                          {program.description && (
                            <p className="mt-0.5 hidden max-w-md truncate text-xs font-normal text-muted-foreground sm:block">
                              {program.description}
                            </p>
                          )}
                        </div>
                        <ChevronRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground sm:hidden" />
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <span
                        className={cn(
                          "inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold",
                          program.difficulty === "beginner"
                            ? "border-success/30 bg-success/15 text-success"
                            : program.difficulty === "intermediate"
                              ? "border-warning/30 bg-warning/15 text-warning"
                              : "border-destructive/30 bg-destructive/10 text-destructive",
                        )}
                      >
                        {t(
                          DIFFICULTY_KEYS[
                            program.difficulty as keyof typeof DIFFICULTY_KEYS
                          ] ?? DIFFICULTY_KEYS.beginner,
                        )}
                      </span>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground md:table-cell">
                      {t("admin.programs.daysWeeks", {
                        days: program.totalDays,
                        weeks: program.durationWeeks,
                      })}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground lg:table-cell">
                      {t("admin.programs.sessionsPerWeek", {
                        count: program.sessionsPerWeek ?? 3,
                      })}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground xl:table-cell">
                      {formatDate(program.updatedAt, locale)}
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
                          onClick={() => setSelectedProgramId(program.id)}
                          title={t("admin.programs.view")}
                          aria-label={t("admin.programs.view")}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => handleEditProgram(program)}
                          title={t("admin.programs.edit")}
                          aria-label={t("admin.programs.edit")}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() =>
                            setDeleteTarget({
                              id: program.id,
                              name: program.name,
                            })
                          }
                          disabled={deleteProgramMutation.isPending}
                          title={t("admin.programs.delete")}
                          aria-label={t("admin.programs.delete")}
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

      <AddProgramModal
        isOpen={showAddForm}
        onClose={() => setShowAddForm(false)}
        onCreate={handleCreateProgram}
        availableExercises={availableExercises}
        creating={createProgramMutation.isPending}
      />

      <EditProgramModal
        isOpen={showEditForm}
        program={editingProgram}
        dailyExercises={editingDailyExercises}
        onClose={() => {
          setShowEditForm(false);
          setEditingProgram(null);
        }}
        onUpdate={handleUpdateProgram}
        availableExercises={availableExercises}
        updating={updateProgramMutation.isPending}
      />

      <ProgramDetailDialog
        programId={selectedProgramId}
        onClose={() => setSelectedProgramId(null)}
        onEdit={handleEditProgram}
        onDelete={(program) =>
          setDeleteTarget({ id: program.id, name: program.name })
        }
        deleting={deleteProgramMutation.isPending}
      />

      <DeleteProgramDialog
        target={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        deleting={deleteProgramMutation.isPending}
      />
    </div>
  );
}
