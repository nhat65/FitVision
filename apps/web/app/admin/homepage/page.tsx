"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Home,
  ImagePlus,
  ListChecks,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Users,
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  useCreateHomepageExpert,
  useDeleteHomepageExpert,
  useHomepageContent,
  useReorderHomepageExperts,
  useUpdateFeaturedPrograms,
  useUpdateHomepageExpert,
  type HomepageExpertItem,
  type UpsertHomepageExpertInput,
} from "@/hooks/useHomepage";
import { usePrograms } from "@/hooks/usePrograms";
import { uploadImageToCloudinary } from "@/lib/uploadImage";
import { getExpertInitials, localizedText } from "@/lib/homepage";
import type { TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  ExpertFormDialog,
  type ExpertFormPayload,
} from "./expert-form-dialog";

const DIFFICULTY_KEYS: Record<string, TranslationKey> = {
  beginner: "workouts.difficulty.beginner",
  intermediate: "workouts.difficulty.intermediate",
  advanced: "workouts.difficulty.advanced",
};

function difficultyLabel(
  t: (key: TranslationKey) => string,
  difficulty?: string | null,
) {
  const key = DIFFICULTY_KEYS[(difficulty ?? "").toLowerCase()];
  return key ? t(key) : difficulty || "—";
}

function ExpertAvatar({ expert }: { expert: HomepageExpertItem }) {
  const { locale } = useI18n();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [expert.photoUrl]);

  const name = localizedText(locale, expert.nameVi, expert.nameEn);
  const showPhoto = Boolean(expert.photoUrl) && !failed;

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary">
      {showPhoto && expert.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={expert.photoUrl}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="font-display text-sm font-semibold text-primary-strong"
        >
          {getExpertInitials(name)}
        </span>
      )}
    </div>
  );
}

export default function HomepageManagementPage() {
  const { t, locale } = useI18n();

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useHomepageContent();
  const {
    data: programs = [],
    isLoading: programsLoading,
    isError: programsError,
    error: programsErrorObject,
    refetch: refetchPrograms,
    isFetching: programsFetching,
  } = usePrograms();

  const createExpertMutation = useCreateHomepageExpert();
  const updateExpertMutation = useUpdateHomepageExpert();
  const deleteExpertMutation = useDeleteHomepageExpert();
  const reorderExpertsMutation = useReorderHomepageExperts();
  const updateFeaturedMutation = useUpdateFeaturedPrograms();

  const [formOpen, setFormOpen] = useState(false);
  const [editingExpert, setEditingExpert] = useState<HomepageExpertItem | null>(
    null,
  );
  const [expertSaving, setExpertSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HomepageExpertItem | null>(
    null,
  );
  const [selectedProgramIds, setSelectedProgramIds] = useState<string[]>([]);
  const lastFeaturedKeyRef = useRef<string | null>(null);

  const experts = useMemo(() => data?.experts ?? [], [data]);

  const programIdsSet = useMemo(
    () => new Set(programs.map((program) => program.id)),
    [programs],
  );

  const selectedIds = useMemo(
    () =>
      selectedProgramIds.filter((id) => programIdsSet.has(id)),
    [selectedProgramIds, programIdsSet],
  );

  const remoteFeaturedIds = useMemo(
    () => data?.featuredProgramIds ?? [],
    [data],
  );

  // Đồng bộ danh sách lộ trình đã chọn khi dữ liệu server đổi (lần đầu tải,
  // lưu thành công hoặc có người khác cập nhật), nhưng giữ lựa chọn chưa lưu
  // khi query bị refetch do thao tác chuyên gia.
  useEffect(() => {
    if (!data || programsLoading) return;
    const validIds = data.featuredProgramIds.filter((id) =>
      programIdsSet.has(id),
    );
    const key = validIds.join(",");
    if (lastFeaturedKeyRef.current === key) return;
    lastFeaturedKeyRef.current = key;
    setSelectedProgramIds(validIds);
  }, [data, programsLoading, programIdsSet]);

  const programsDirty =
    Boolean(data) &&
    !programsLoading &&
    selectedIds.join(",") !== remoteFeaturedIds.join(",");

  const canSavePrograms =
    Boolean(data) &&
    !programsLoading &&
    !programsError &&
    programsDirty &&
    !updateFeaturedMutation.isPending;

  const handleRefresh = () => {
    lastFeaturedKeyRef.current = null;
    const validIds = remoteFeaturedIds.filter((id) => programIdsSet.has(id));
    setSelectedProgramIds(validIds);
    void refetch();
    void refetchPrograms();
  };

  /* ------------------------------- Experts -------------------------------- */

  const openCreateExpert = () => {
    setEditingExpert(null);
    setFormOpen(true);
  };

  const openEditExpert = (expert: HomepageExpertItem) => {
    setEditingExpert(expert);
    setFormOpen(true);
  };

  const handleExpertDialogChange = (open: boolean) => {
    if (open) {
      setFormOpen(true);
      return;
    }
    setFormOpen(false);
    setEditingExpert(null);
  };

  const submitExpert = async (payload: ExpertFormPayload) => {
    setExpertSaving(true);
    try {
      let photoUrl = payload.removePhoto
        ? null
        : editingExpert?.photoUrl ?? null;
      let photoPublicId = payload.removePhoto
        ? null
        : editingExpert?.photoPublicId ?? null;

      if (payload.photoFile) {
        toast.loading(t("admin.homepage.expertForm.uploadingPhoto"), {
          id: "homepage-expert-photo",
        });
        const uploaded = await uploadImageToCloudinary(
          payload.photoFile,
          undefined,
          "experts",
        );
        toast.dismiss("homepage-expert-photo");
        photoUrl = uploaded.url;
        photoPublicId = uploaded.publicId;
      }

      const body: UpsertHomepageExpertInput = {
        ...payload.values,
        photoUrl,
        photoPublicId,
      };

      if (editingExpert) {
        await updateExpertMutation.mutateAsync({
          id: editingExpert.id,
          ...body,
        });
        toast.success(t("admin.homepage.experts.toast.updated"));
      } else {
        await createExpertMutation.mutateAsync(body);
        toast.success(t("admin.homepage.experts.toast.created"));
      }

      setFormOpen(false);
      setEditingExpert(null);
    } catch (submitError: unknown) {
      toast.dismiss("homepage-expert-photo");
      console.error("Save homepage expert failed:", submitError);
      const message =
        submitError instanceof Error
          ? submitError.message
          : t("admin.common.errorDescription");
      toast.error(message);
    } finally {
      setExpertSaving(false);
    }
  };

  const handleMoveExpert = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= experts.length) return;

    const reordered = [...experts];
    [reordered[index], reordered[targetIndex]] = [
      reordered[targetIndex],
      reordered[index],
    ];

    try {
      await reorderExpertsMutation.mutateAsync(
        reordered.map((expert) => expert.id),
      );
      toast.success(t("admin.homepage.experts.toast.reordered"));
    } catch (reorderError: unknown) {
      console.error("Reorder homepage experts failed:", reorderError);
      toast.error(
        reorderError instanceof Error
          ? reorderError.message
          : t("admin.common.errorDescription"),
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteExpertMutation.mutateAsync(deleteTarget.id);
      toast.success(t("admin.homepage.experts.toast.deleted"));
      if (editingExpert?.id === deleteTarget.id) {
        setFormOpen(false);
        setEditingExpert(null);
      }
      setDeleteTarget(null);
    } catch (deleteError: unknown) {
      console.error("Delete homepage expert failed:", deleteError);
      toast.error(
        deleteError instanceof Error
          ? deleteError.message
          : t("admin.common.errorDescription"),
      );
    }
  };

  /* --------------------------- Featured programs --------------------------- */

  const handleToggleProgram = (id: string, checked: boolean) => {
    if (!checked) {
      setSelectedProgramIds((prev) =>
        prev.filter((programId) => programId !== id),
      );
      return;
    }
    if (selectedIds.includes(id)) return;
    if (selectedIds.length >= 3) {
      toast.error(t("admin.homepage.programs.limit"));
      return;
    }
    setSelectedProgramIds((prev) =>
      prev.includes(id) ? prev : [...prev, id],
    );
  };

  const handleMoveProgram = (id: string, direction: -1 | 1) => {
    setSelectedProgramIds((prev) => {
      const index = prev.indexOf(id);
      const targetIndex = index + direction;
      if (index < 0 || targetIndex < 0 || targetIndex >= prev.length) {
        return prev;
      }
      const next = [...prev];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
  };

  const handleSavePrograms = async () => {
    if (!canSavePrograms) return;
    try {
      await updateFeaturedMutation.mutateAsync(selectedIds);
      toast.success(t("admin.homepage.programs.saved"));
    } catch (saveError: unknown) {
      console.error("Update featured programs failed:", saveError);
      toast.error(
        saveError instanceof Error
          ? saveError.message
          : t("admin.common.errorDescription"),
      );
    }
  };

  /* --------------------------------- Render -------------------------------- */

  const header = (
    <AdminPageHeader
      title={t("admin.homepage.title")}
      description={t("admin.homepage.subtitle")}
      actions={
        <>
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={isLoading || isFetching || programsFetching}
          >
            <RefreshCw
              className={cn(
                "h-4 w-4",
                (isFetching || programsFetching) && "animate-spin",
              )}
            />
            {t("admin.homepage.refresh")}
          </Button>
          <Button onClick={openCreateExpert}>
            <Plus className="h-4 w-4" />
            {t("admin.homepage.experts.add")}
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
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <AdminTableSkeleton rows={3} cols={4} />
          </Card>
          <Card className="overflow-hidden">
            <AdminTableSkeleton rows={4} cols={3} />
          </Card>
        </div>
      </div>
    );
  }

  if ((isError && !data) || !data) {
    return (
      <div>
        {header}
        <AdminErrorState
          title={t("admin.homepage.loadErrorTitle")}
          message={
            (error as Error | null)?.message ||
            t("admin.homepage.loadErrorDescription")
          }
          onRetry={handleRefresh}
          className="mx-auto max-w-lg"
        />
      </div>
    );
  }

  return (
    <div>
      {header}

      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 shadow-sm">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Home className="h-4 w-4 text-primary-strong" />
          {t("admin.homepage.summary.title")}
        </span>
        <span
          className="hidden h-4 w-px bg-border sm:block"
          aria-hidden="true"
        />
        <span className="text-sm text-muted-foreground">
          {t("admin.homepage.summary.experts", { count: experts.length })}
        </span>
        <span
          className="hidden h-4 w-px bg-border sm:block"
          aria-hidden="true"
        />
        <span className="text-sm text-muted-foreground">
          {t("admin.homepage.summary.programs", {
            count: selectedIds.length,
          })}
        </span>
      </div>

      <div className="space-y-6">
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-2 border-b border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Users className="h-4 w-4 text-primary-strong" />
                {t("admin.homepage.experts.title")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("admin.homepage.experts.description")}
              </p>
            </div>
            <span className="shrink-0 text-xs font-medium text-muted-foreground sm:ml-4">
              {t("admin.homepage.experts.count", { count: experts.length })}
            </span>
          </div>

          {experts.length === 0 ? (
            <AdminEmptyState
              icon={Users}
              title={t("admin.homepage.experts.emptyTitle")}
              description={t("admin.homepage.experts.emptyDescription")}
              className="border-0 bg-transparent shadow-none"
              action={
                <Button onClick={openCreateExpert}>
                  <Plus className="h-4 w-4" />
                  {t("admin.homepage.experts.add")}
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <Table className="min-w-[620px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      {t("admin.homepage.experts.col.expert")}
                    </TableHead>
                    <TableHead className="hidden md:table-cell">
                      {t("admin.homepage.experts.col.credential")}
                    </TableHead>
                    <TableHead className="hidden sm:table-cell">
                      {t("admin.homepage.experts.col.order")}
                    </TableHead>
                    <TableHead className="text-right">
                      {t("admin.common.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {experts.map((expert, index) => {
                    const name = localizedText(
                      locale,
                      expert.nameVi,
                      expert.nameEn,
                    );
                    const role = localizedText(
                      locale,
                      expert.roleVi,
                      expert.roleEn,
                    );
                    const credential = localizedText(
                      locale,
                      expert.credentialVi,
                      expert.credentialEn,
                    );
                    return (
                      <TableRow key={expert.id}>
                        <TableCell className="whitespace-normal">
                          <div className="flex items-center gap-3">
                            <ExpertAvatar expert={expert} />
                            <div className="min-w-0">
                              <p className="font-semibold">{name}</p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {role}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="hidden max-w-[260px] whitespace-normal text-sm text-muted-foreground md:table-cell">
                          {credential || t("admin.common.notAvailable")}
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground sm:table-cell">
                          <span className="font-mono tabular-nums">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => handleMoveExpert(index, -1)}
                              disabled={
                                index === 0 || reorderExpertsMutation.isPending
                              }
                              title={t("admin.homepage.experts.moveUp")}
                              aria-label={t("admin.homepage.experts.moveUp")}
                            >
                              <ArrowUp className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => handleMoveExpert(index, 1)}
                              disabled={
                                index === experts.length - 1 ||
                                reorderExpertsMutation.isPending
                              }
                              title={t("admin.homepage.experts.moveDown")}
                              aria-label={t("admin.homepage.experts.moveDown")}
                            >
                              <ArrowDown className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => openEditExpert(expert)}
                              title={t("admin.homepage.experts.edit")}
                              aria-label={t("admin.homepage.experts.edit")}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              onClick={() => setDeleteTarget(expert)}
                              disabled={deleteExpertMutation.isPending}
                              title={t("admin.homepage.experts.delete")}
                              aria-label={t("admin.homepage.experts.delete")}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-border/60 p-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <ListChecks className="h-4 w-4 text-primary-strong" />
                {t("admin.homepage.programs.title")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("admin.homepage.programs.description")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
              {programsDirty && !updateFeaturedMutation.isPending ? (
                <span className="inline-flex items-center rounded-full bg-warning/10 px-2.5 py-1 text-xs font-semibold text-warning">
                  {t("admin.homepage.programs.unsaved")}
                </span>
              ) : null}
              <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-foreground">
                {t("admin.homepage.programs.selectedCount", {
                  count: selectedIds.length,
                })}
              </span>
              <Button
                size="sm"
                onClick={handleSavePrograms}
                disabled={!canSavePrograms}
              >
                {updateFeaturedMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {updateFeaturedMutation.isPending
                  ? t("admin.homepage.programs.saving")
                  : t("admin.homepage.programs.save")}
              </Button>
            </div>
          </div>

          {programsLoading ? (
            <AdminTableSkeleton rows={4} cols={3} />
          ) : programsError ? (
            <AdminErrorState
              title={t("admin.homepage.programs.loadErrorTitle")}
              message={
                (programsErrorObject as Error | null)?.message ||
                t("admin.homepage.programs.loadErrorDescription")
              }
              onRetry={() => refetchPrograms()}
              className="border-0 bg-transparent shadow-none"
            />
          ) : programs.length === 0 ? (
            <AdminEmptyState
              icon={ListChecks}
              title={t("admin.homepage.programs.emptyTitle")}
              description={t("admin.homepage.programs.emptyDescription")}
              className="border-0 bg-transparent shadow-none"
              action={
                <Button asChild variant="outline">
                  <Link href="/admin/programs">
                    {t("admin.homepage.programs.openPrograms")}
                  </Link>
                </Button>
              }
            />
          ) : (
            <>
              {selectedIds.length === 0 ? (
                <div className="border-b border-border/60 bg-warning/10 px-4 py-3 text-xs font-medium leading-5 text-warning">
                  {t("admin.homepage.programs.fallbackNote")}
                </div>
              ) : null}
              <div className="overflow-x-auto">
                <Table className="min-w-[560px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">
                        {t("admin.homepage.programs.col.select")}
                      </TableHead>
                      <TableHead>
                        {t("admin.homepage.programs.col.program")}
                      </TableHead>
                      <TableHead className="text-right">
                        {t("admin.homepage.programs.col.order")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {programs.map((program) => {
                      const orderIndex = selectedIds.indexOf(program.id);
                      const selected = orderIndex !== -1;
                      return (
                        <TableRow
                          key={program.id}
                          className={cn(selected && "bg-primary/5")}
                        >
                          <TableCell>
                            <Checkbox
                              checked={selected}
                              onCheckedChange={(checked) =>
                                handleToggleProgram(
                                  program.id,
                                  checked === true,
                                )
                              }
                              disabled={updateFeaturedMutation.isPending}
                              aria-label={t(
                                "admin.homepage.programs.select",
                                { name: program.name },
                              )}
                            />
                          </TableCell>
                          <TableCell className="whitespace-normal">
                            <div className="flex items-center gap-3">
                              {program.imageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={program.imageUrl}
                                  alt=""
                                  loading="lazy"
                                  className="hidden h-10 w-16 shrink-0 rounded-md border border-border/70 object-cover sm:block"
                                />
                              ) : (
                                <div className="hidden h-10 w-16 shrink-0 items-center justify-center rounded-md border border-dashed border-border bg-muted/40 sm:flex">
                                  <ImagePlus
                                    className="h-4 w-4 text-muted-foreground"
                                    aria-hidden="true"
                                  />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-semibold">
                                  {program.name}
                                </p>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  {difficultyLabel(t, program.difficulty)} ·{" "}
                                  {t("admin.homepage.programs.daysCount", {
                                    count: program.totalDays,
                                  })}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            {selected ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <span className="inline-flex min-w-9 items-center justify-center rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary-strong">
                                  {t(
                                    "admin.homepage.programs.orderBadge",
                                    { order: orderIndex + 1 },
                                  )}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  onClick={() =>
                                    handleMoveProgram(program.id, -1)
                                  }
                                  disabled={
                                    orderIndex === 0 ||
                                    updateFeaturedMutation.isPending
                                  }
                                  title={t(
                                    "admin.homepage.programs.moveUp",
                                  )}
                                  aria-label={t(
                                    "admin.homepage.programs.moveUp",
                                  )}
                                >
                                  <ArrowUp className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  onClick={() =>
                                    handleMoveProgram(program.id, 1)
                                  }
                                  disabled={
                                    orderIndex === selectedIds.length - 1 ||
                                    updateFeaturedMutation.isPending
                                  }
                                  title={t(
                                    "admin.homepage.programs.moveDown",
                                  )}
                                  aria-label={t(
                                    "admin.homepage.programs.moveDown",
                                  )}
                                >
                                  <ArrowDown className="h-4 w-4" />
                                </Button>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {t("admin.homepage.programs.notSelected")}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </Card>
      </div>

      <ExpertFormDialog
        open={formOpen}
        expert={editingExpert}
        saving={expertSaving}
        onOpenChange={handleExpertDialogChange}
        onSubmit={submitExpert}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteExpertMutation.isPending) {
            setDeleteTarget(null);
          }
        }}
      >
        <AlertDialogContent className="max-w-md gap-0 p-0">
          <div className="flex items-start gap-3 border-b border-border/70 bg-destructive/5 px-6 py-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <AlertDialogHeader className="gap-1">
              <AlertDialogTitle className="text-base font-bold sm:text-lg">
                {t("admin.homepage.experts.deleteTitle")}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm">
                {t("admin.homepage.experts.deleteDescription", {
                  name: localizedText(
                    locale,
                    deleteTarget?.nameVi,
                    deleteTarget?.nameEn,
                  ),
                })}
              </AlertDialogDescription>
            </AlertDialogHeader>
          </div>

          <div className="flex flex-col-reverse gap-2 px-6 py-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteExpertMutation.isPending}
            >
              {t("admin.common.cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteExpertMutation.isPending}
            >
              {deleteExpertMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t("admin.homepage.experts.deleting")}
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  {t("admin.common.delete")}
                </>
              )}
            </Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
