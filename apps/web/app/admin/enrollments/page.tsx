"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminFilterPanel } from "@/components/admin/admin-filter-panel";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/admin-states";
import { FieldLabel, FormSection } from "@/components/admin/admin-form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { usePrograms } from "@/hooks/usePrograms";
import { useUsers } from "@/hooks/useUsers";
import {
  useAdminEnrollments,
  useCreateAdminEnrollment,
  useDeleteAdminEnrollment,
  useUpdateAdminEnrollment,
  type AdminEnrollmentItem,
} from "@/hooks/useAdminManagement";
import { formatDate, formatRelativeTime, nameFromEmail } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@/lib/i18n";

const PAGE_SIZE = 10;

const STATUS_VALUES = ["active", "completed", "paused", "dropped"] as const;

const STATUS_CLASS: Record<string, string> = {
  active: "border-success/30 bg-success/15 text-success",
  completed: "border-primary/30 bg-primary/15 text-primary-strong",
  paused: "border-warning/30 bg-warning/15 text-warning",
  dropped: "border-destructive/30 bg-destructive/10 text-destructive",
};

const SORT_VALUES = [
  { value: "newest", key: "admin.enrollments.sort.newest" },
  { value: "oldest", key: "admin.enrollments.sort.oldest" },
  { value: "user", key: "admin.enrollments.sort.user" },
  { value: "progress", key: "admin.enrollments.sort.progress" },
] as const;

function statusLabel(t: (key: TranslationKey) => string, status: string) {
  return t(`admin.enrollments.status.${status}` as TranslationKey);
}

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
      <div
        className="h-full rounded-full bg-primary transition-[width]"
        style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }}
      />
    </div>
  );
}

export default function AdminEnrollmentsPage() {
  const { t, locale } = useI18n();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState<AdminEnrollmentItem | null>(null);
  const [editTarget, setEditTarget] = useState<AdminEnrollmentItem | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<AdminEnrollmentItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    status: "active",
    currentWeek: 1,
    startDate: "",
    notes: "",
  });
  const [createForm, setCreateForm] = useState({
    accountId: "",
    planId: "",
    notes: "",
  });

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [search, status, sort]);

  useEffect(() => {
    if (!editTarget) return;
    setForm({
      status: editTarget.status,
      currentWeek: editTarget.currentWeek,
      startDate: editTarget.startDate?.slice(0, 10) ?? "",
      notes: editTarget.notes ?? "",
    });
  }, [editTarget]);

  const params = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      status: status === "all" ? undefined : status,
      sort,
    }),
    [page, search, status, sort],
  );

  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminEnrollments(params);
  const { data: programs = [] } = usePrograms();
  const { data: usersData } = useUsers({ limit: 100 });
  const createEnrollment = useCreateAdminEnrollment();
  const updateEnrollment = useUpdateAdminEnrollment();
  const deleteEnrollment = useDeleteAdminEnrollment();

  const items = data?.items ?? [];
  const stats = data?.stats;
  const hasActiveFilters = Boolean(search) || status !== "all";

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("all");
    setSort("newest");
  };

  const from = data && data.total > 0 ? (data.page - 1) * data.limit + 1 : 0;
  const to = data ? Math.min(data.page * data.limit, data.total) : 0;

  const handleUpdate = async () => {
    if (!editTarget) return;
    try {
      await updateEnrollment.mutateAsync({
        id: editTarget.id,
        status: form.status,
        currentWeek: Number(form.currentWeek) || 1,
        startDate: form.startDate || undefined,
        notes: form.notes,
      });
      toast.success(t("admin.enrollments.toast.updated"));
      setEditTarget(null);
      setSelected(null);
    } catch (err) {
      toast.error(
        (err as Error)?.message || t("admin.enrollments.toast.failed"),
      );
    }
  };

  const handleCreate = async () => {
    if (!createForm.accountId || !createForm.planId) return;
    try {
      await createEnrollment.mutateAsync({
        accountId: createForm.accountId,
        planId: createForm.planId,
        notes: createForm.notes || undefined,
      });
      toast.success(t("admin.enrollments.toast.created"));
      setCreateOpen(false);
      setCreateForm({ accountId: "", planId: "", notes: "" });
    } catch (err) {
      toast.error(
        (err as Error)?.message || t("admin.enrollments.toast.failed"),
      );
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteEnrollment.mutateAsync(pendingDelete.id);
      toast.success(t("admin.enrollments.toast.deleted"));
      if (selected?.id === pendingDelete.id) setSelected(null);
      setPendingDelete(null);
    } catch (err) {
      toast.error(
        (err as Error)?.message || t("admin.enrollments.toast.failed"),
      );
    }
  };

  const header = (
    <AdminPageHeader
      title={t("admin.enrollments.title")}
      description={t("admin.enrollments.subtitle")}
      actions={
        <>
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={cn("mr-2 h-4 w-4", isFetching && "animate-spin")}
            />
            {t("admin.common.refresh")}
          </Button>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            {t("admin.enrollments.create.title")}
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
          <AdminTableSkeleton rows={6} cols={6} />
        </Card>
      </div>
    );
  }

  if (isError && items.length === 0) {
    return (
      <div>
        {header}
        <AdminErrorState
          title={t("admin.enrollments.loadErrorTitle")}
          message={
            (error as Error)?.message ||
            t("admin.enrollments.loadErrorDescription")
          }
          onRetry={() => refetch()}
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
          <ClipboardList className="h-4 w-4 text-primary-strong" />
          {t("admin.enrollments.summary.total", {
            count: stats?.total ?? 0,
          })}
        </span>
        <span className="hidden h-4 w-px bg-border sm:block" aria-hidden />
        <span className="text-sm text-muted-foreground">
          {t("admin.enrollments.summary.meta", {
            active: stats?.active ?? 0,
            completed: stats?.completed ?? 0,
          })}
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-warning/10 px-2.5 py-1 text-xs font-semibold text-warning">
          {t("admin.enrollments.summary.paused", {
            count: stats?.paused ?? 0,
          })}
        </span>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border/60 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder={t("admin.enrollments.searchPlaceholder")}
                className="pl-9"
                aria-label={t("admin.common.search")}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <AdminFilterPanel
                activeCount={status !== "all" ? 1 : 0}
                onClear={clearFilters}
              >
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger
                    className="w-full sm:w-[180px]"
                    aria-label={t("admin.enrollments.filterStatus")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {t("admin.enrollments.filterStatus")}:{" "}
                      {t("admin.common.all")}
                    </SelectItem>
                    {STATUS_VALUES.map((value) => (
                      <SelectItem key={value} value={value}>
                        {statusLabel(t, value)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </AdminFilterPanel>

              <Select value={sort} onValueChange={setSort}>
                <SelectTrigger
                  className="w-full sm:w-[170px]"
                  aria-label={t("admin.enrollments.sortBy")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORT_VALUES.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {t(option.key)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="hidden lg:inline-flex"
                  onClick={clearFilters}
                >
                  {t("admin.common.clearFilters")}
                </Button>
              )}
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            {data
              ? t("admin.common.showing", { from, to, total: data.total })
              : t("admin.common.loading")}
          </p>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("admin.enrollments.col.user")}</TableHead>
                <TableHead className="hidden sm:table-cell">
                  {t("admin.enrollments.col.program")}
                </TableHead>
                <TableHead className="hidden sm:table-cell">
                  {t("admin.enrollments.col.status")}
                </TableHead>
                <TableHead className="hidden md:table-cell">
                  {t("admin.enrollments.col.progress")}
                </TableHead>
                <TableHead className="hidden lg:table-cell">
                  {t("admin.enrollments.col.week")}
                </TableHead>
                <TableHead className="hidden xl:table-cell">
                  {t("admin.enrollments.col.started")}
                </TableHead>
                <TableHead className="text-right">
                  {t("admin.enrollments.col.actions")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="p-0">
                    <AdminEmptyState
                      icon={ClipboardList}
                      title={
                        hasActiveFilters
                          ? t("admin.common.emptyTitle")
                          : t("admin.enrollments.emptyTitle")
                      }
                      description={
                        hasActiveFilters
                          ? t("admin.common.emptyDescription")
                          : t("admin.enrollments.emptyDescription")
                      }
                      action={
                        hasActiveFilters ? (
                          <Button variant="outline" onClick={clearFilters}>
                            {t("admin.common.clearFilters")}
                          </Button>
                        ) : undefined
                      }
                    />
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => (
                  <TableRow
                    key={item.id}
                    className="cursor-pointer"
                    onClick={() => setSelected(item)}
                  >
                    <TableCell className="max-w-[210px] sm:max-w-none">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-sm font-bold text-primary-strong">
                          {(item.fullName ||
                            nameFromEmail(item.email) ||
                            item.email ||
                            "U")
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold">
                            {item.fullName ||
                              nameFromEmail(item.email) ||
                              t("admin.common.notAvailable")}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.email || "—"}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground sm:hidden">
                            {item.planName}
                          </p>
                          <span
                            className={cn(
                              "mt-1 inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold sm:hidden",
                              STATUS_CLASS[item.status] ??
                                "border-border bg-muted text-muted-foreground",
                            )}
                          >
                            {statusLabel(t, item.status)}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <p className="max-w-[220px] truncate font-medium">
                        {item.planName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t("admin.enrollments.perWeek", {
                          count: item.sessionsPerWeek,
                        })}
                      </p>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <span
                        className={cn(
                          "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                          STATUS_CLASS[item.status] ??
                            "border-border bg-muted text-muted-foreground",
                        )}
                      >
                        {statusLabel(t, item.status)}
                      </span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="w-32">
                        <ProgressBar value={item.progressPercentage} />
                        <p className="mt-1 text-xs text-muted-foreground">
                          {t("admin.enrollments.progress.detail", {
                            completed: item.completedSessions,
                            total: item.totalSessions,
                          })}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                        {t("admin.enrollments.week.value", {
                          week: item.currentWeek,
                          total: item.totalWeeks || "—",
                        })}
                      </span>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground xl:table-cell">
                      {formatDate(item.startDate, locale)}
                    </TableCell>
                    <TableCell>
                      <div
                        className="flex justify-end gap-1"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => setSelected(item)}
                          title={t("admin.common.view")}
                          aria-label={t("admin.common.view")}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => setEditTarget(item)}
                          title={t("admin.enrollments.detail.edit")}
                          aria-label={t("admin.enrollments.detail.edit")}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-col gap-3 border-t border-border/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            {data
              ? t("admin.common.pageOf", {
                  page: data.page,
                  total: data.totalPages,
                })
              : ""}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={!data || data.page <= 1 || isFetching}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              {t("admin.common.previous")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setPage((current) =>
                  Math.min(data?.totalPages ?? current, current + 1),
                )
              }
              disabled={!data || data.page >= data.totalPages || isFetching}
            >
              {t("admin.common.next")}
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Detail dialog */}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent
          className="grid max-h-[92vh] w-full grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-lg"
          closeLabel={t("common.close")}
        >
          {selected && (
            <>
              <div className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-6 py-5 pr-14">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-strong">
                  <ClipboardList className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <DialogTitle className="text-lg font-bold">
                    {t("admin.enrollments.detail.title")}
                  </DialogTitle>
                  <DialogDescription className="mt-1 truncate text-sm">
                    {selected.fullName ||
                      nameFromEmail(selected.email) ||
                      selected.email}{" "}
                    · {selected.planName}
                  </DialogDescription>
                </div>
              </div>

              <div className="space-y-4 overflow-y-auto px-6 py-5">
                <div className="rounded-xl border border-border/70 bg-card p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold">
                      {t("admin.enrollments.detail.progress")}
                    </span>
                    <span className="font-bold text-primary-strong">
                      {selected.progressPercentage}%
                    </span>
                  </div>
                  <div className="mt-2">
                    <ProgressBar value={selected.progressPercentage} />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {t("admin.enrollments.progress.detail", {
                      completed: selected.completedSessions,
                      total: selected.totalSessions,
                    })}
                    {" · "}
                    {t("admin.enrollments.week.value", {
                      week: selected.currentWeek,
                      total: selected.totalWeeks || "—",
                    })}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.enrollments.col.status")}
                    </p>
                    <span
                      className={cn(
                        "mt-1 inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                        STATUS_CLASS[selected.status] ??
                          "border-border bg-muted text-muted-foreground",
                      )}
                    >
                      {statusLabel(t, selected.status)}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.enrollments.detail.lastSession")}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {selected.lastSessionAt
                        ? formatRelativeTime(selected.lastSessionAt, locale)
                        : t("admin.enrollments.detail.noSession")}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.users.col.user")}
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold">
                      {selected.fullName ||
                        nameFromEmail(selected.email) ||
                        t("admin.common.notAvailable")}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {selected.email}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.enrollments.col.started")}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {formatDate(selected.startDate, locale)}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.enrollments.col.program")}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {selected.planName}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.enrollments.detail.notes")}
                    </p>
                    <p className="mt-1 text-sm">
                      {selected.notes || t("admin.enrollments.detail.noNotes")}
                    </p>
                  </div>
                </div>
              </div>

              <DialogFooter className="border-t border-border/70 bg-muted/30 px-6 py-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditTarget(selected);
                    setSelected(null);
                  }}
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  {t("admin.enrollments.detail.edit")}
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setPendingDelete(selected)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t("admin.enrollments.detail.delete")}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog
        open={Boolean(editTarget)}
        onOpenChange={(open) => !open && setEditTarget(null)}
      >
        <DialogContent
          className="grid max-h-[92vh] w-full grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-lg"
          closeLabel={t("common.close")}
        >
          <div className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-6 py-5 pr-14">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-strong">
              <Pencil className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-bold">
                {t("admin.enrollments.form.editTitle")}
              </DialogTitle>
              <DialogDescription className="mt-1 truncate text-sm">
                {editTarget?.fullName ||
                  nameFromEmail(editTarget?.email) ||
                  editTarget?.email}{" "}
                · {editTarget?.planName}
              </DialogDescription>
            </div>
          </div>

          <div className="space-y-4 overflow-y-auto px-6 py-5">
            <FormSection
              icon={CalendarDays}
              title={t("admin.enrollments.detail.title")}
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel htmlFor="enrollment-status">
                    {t("admin.enrollments.form.status")}
                  </FieldLabel>
                  <Select
                    value={form.status}
                    onValueChange={(value) =>
                      setForm((prev) => ({ ...prev, status: value }))
                    }
                  >
                    <SelectTrigger id="enrollment-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_VALUES.map((value) => (
                        <SelectItem key={value} value={value}>
                          {statusLabel(t, value)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="enrollment-week">
                    {t("admin.enrollments.form.currentWeek")}
                  </FieldLabel>
                  <Input
                    id="enrollment-week"
                    type="number"
                    min={1}
                    max={editTarget?.totalWeeks || 52}
                    value={form.currentWeek}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        currentWeek: Number(event.target.value) || 1,
                      }))
                    }
                  />
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="enrollment-start">
                  {t("admin.enrollments.form.startDate")}
                </FieldLabel>
                <Input
                  id="enrollment-start"
                  type="date"
                  value={form.startDate}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      startDate: event.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <FieldLabel htmlFor="enrollment-notes">
                  {t("admin.enrollments.form.notes")}
                </FieldLabel>
                <textarea
                  id="enrollment-notes"
                  rows={3}
                  value={form.notes}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, notes: event.target.value }))
                  }
                  placeholder={t("admin.enrollments.form.notesPlaceholder")}
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                />
              </div>
            </FormSection>
          </div>

          <DialogFooter className="border-t border-border/70 bg-muted/30 px-6 py-4">
            <Button
              variant="outline"
              onClick={() => setEditTarget(null)}
              disabled={updateEnrollment.isPending}
            >
              {t("admin.common.cancel")}
            </Button>
            <Button
              onClick={handleUpdate}
              disabled={updateEnrollment.isPending}
            >
              {updateEnrollment.isPending
                ? t("admin.enrollments.form.saving")
                : t("admin.enrollments.form.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent
          className="grid max-h-[92vh] w-full grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-lg"
          closeLabel={t("common.close")}
        >
          <div className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-6 py-5 pr-14">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-strong">
              <Plus className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-bold">
                {t("admin.enrollments.create.title")}
              </DialogTitle>
              <DialogDescription className="mt-1 text-sm">
                {t("admin.enrollments.create.description")}
              </DialogDescription>
            </div>
          </div>

          <div className="space-y-4 overflow-y-auto px-6 py-5">
            <FormSection icon={UserRound} title={t("admin.enrollments.create.user")}>
              <div>
                <FieldLabel htmlFor="enrollment-user">
                  {t("admin.enrollments.create.user")}
                </FieldLabel>
                <Select
                  value={createForm.accountId}
                  onValueChange={(value) =>
                    setCreateForm((prev) => ({ ...prev, accountId: value }))
                  }
                >
                  <SelectTrigger id="enrollment-user">
                    <SelectValue
                      placeholder={t("admin.enrollments.create.userPlaceholder")}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {(usersData?.items ?? []).map((user) => (
                      <SelectItem
                        key={user.accountId || user.id}
                        value={user.accountId || user.id}
                      >
                        {user.fullName
                          ? `${user.fullName} · ${user.email}`
                          : user.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <FieldLabel htmlFor="enrollment-program">
                  {t("admin.enrollments.create.program")}
                </FieldLabel>
                <Select
                  value={createForm.planId}
                  onValueChange={(value) =>
                    setCreateForm((prev) => ({ ...prev, planId: value }))
                  }
                >
                  <SelectTrigger id="enrollment-program">
                    <SelectValue
                      placeholder={t(
                        "admin.enrollments.create.programPlaceholder",
                      )}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {programs.map((program) => (
                      <SelectItem key={program.id} value={program.id}>
                        {program.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <FieldLabel htmlFor="enrollment-create-notes">
                  {t("admin.enrollments.form.notes")}
                </FieldLabel>
                <textarea
                  id="enrollment-create-notes"
                  rows={2}
                  value={createForm.notes}
                  onChange={(event) =>
                    setCreateForm((prev) => ({
                      ...prev,
                      notes: event.target.value,
                    }))
                  }
                  placeholder={t("admin.enrollments.form.notesPlaceholder")}
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                />
              </div>
            </FormSection>
          </div>

          <DialogFooter className="border-t border-border/70 bg-muted/30 px-6 py-4">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              {t("admin.common.cancel")}
            </Button>
            <Button
              onClick={handleCreate}
              disabled={
                createEnrollment.isPending ||
                !createForm.accountId ||
                !createForm.planId
              }
            >
              {createEnrollment.isPending
                ? t("admin.enrollments.create.creating")
                : t("admin.enrollments.create.submit")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("admin.enrollments.delete.title")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.enrollments.delete.description", {
                name:
                  pendingDelete?.fullName ||
                  nameFromEmail(pendingDelete?.email) ||
                  pendingDelete?.email ||
                  t("admin.common.unknownUser"),
                program: pendingDelete?.planName || "",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleDelete();
              }}
              disabled={deleteEnrollment.isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {t("admin.enrollments.delete.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
