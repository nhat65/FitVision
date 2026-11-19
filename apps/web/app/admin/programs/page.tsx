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
import { DIFFICULTY_KEYS, type ScheduleExercise } from "./program-form-ui";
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

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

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

export default function ProgramsManagement() {
  const { t } = useI18n();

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

  const filteredPrograms = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return programs;
    return programs.filter(
      (p) =>
        (p.name || "").toLowerCase().includes(term) ||
        (p.difficulty || "").toLowerCase().includes(term) ||
        (p.description || "").toLowerCase().includes(term),
    );
  }, [programs, searchTerm]);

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

  if (loadingPrograms) {
    return (
      <div>
        <AdminPageHeader
          title={t("admin.programs.title")}
          description={t("admin.programs.subtitle")}
        />
        <Card className="overflow-hidden">
          <AdminTableSkeleton rows={5} cols={5} />
        </Card>
      </div>
    );
  }

  if (isError && programs.length === 0) {
    return (
      <div>
        <AdminPageHeader
          title={t("admin.programs.title")}
          description={t("admin.programs.subtitle")}
        />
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

  return (
    <div>
      <AdminPageHeader
        title={t("admin.programs.title")}
        description={t("admin.programs.subtitle")}
        actions={
          <Button
            className="flex items-center gap-2"
            onClick={() => setShowAddForm(true)}
          >
            <Plus className="h-5 w-5" />
            {t("admin.programs.add")}
          </Button>
        }
      />

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("admin.programs.searchPlaceholder")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <p className="whitespace-nowrap text-sm text-muted-foreground">
            {t("admin.programs.count", {
              filtered: filteredPrograms.length,
              total: programs.length,
            })}
          </p>
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={cn("mr-2 h-4 w-4", isFetching && "animate-spin")}
            />
            {t("admin.programs.refresh")}
          </Button>
        </div>
      </Card>

      <Card className="mt-4 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("admin.programs.col.name")}</TableHead>
              <TableHead>{t("admin.programs.col.difficulty")}</TableHead>
              <TableHead>{t("admin.programs.col.duration")}</TableHead>
              <TableHead>{t("admin.programs.col.sessions")}</TableHead>
              <TableHead className="text-right">
                {t("admin.programs.col.actions")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredPrograms.length > 0 ? (
              filteredPrograms.map((program) => (
                <TableRow key={program.id}>
                  <TableCell className="font-semibold">
                    <div className="flex items-center gap-3">
                      {program.imageUrl ? (
                        <img
                          src={program.imageUrl}
                          alt=""
                          className="h-9 w-14 shrink-0 rounded-md border border-border/70 object-cover"
                        />
                      ) : (
                        <div className="flex h-9 w-14 shrink-0 items-center justify-center rounded-md border border-dashed border-border bg-muted/40">
                          <ImagePlus className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                      <span className="min-w-0 truncate">
                        {program.name || "—"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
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
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {t("admin.programs.daysWeeks", {
                      days: program.totalDays,
                      weeks: program.durationWeeks,
                    })}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {t("admin.programs.sessionsPerWeek", {
                      count: program.sessionsPerWeek ?? 3,
                    })}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1.5">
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
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="p-0">
                  <AdminEmptyState
                    title={t("admin.programs.empty")}
                    description={t("admin.programs.emptyDescription")}
                    className="border-0 bg-transparent shadow-none"
                  />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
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
