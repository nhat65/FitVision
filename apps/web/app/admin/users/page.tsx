"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
  Users as UsersIcon,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/admin-states";
import { useI18n } from "@/components/providers/language-provider";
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
import { useDeleteUser, useUsers, type UserItem } from "@/hooks/useUsers";
import {
  formatDate,
  formatNumber,
  formatRelativeTime,
} from "@/lib/format";
import type { TranslationKey } from "@/lib/i18n";

const PAGE_SIZE = 10;

const ROLE_KEYS: Record<string, TranslationKey> = {
  admin: "admin.role.admin",
  user: "admin.role.user",
};

const GOAL_KEYS: Record<string, TranslationKey> = {
  "weight-loss": "admin.goal.weightLoss",
  "muscle-gain": "admin.goal.muscleGain",
  endurance: "admin.goal.endurance",
  flexibility: "admin.goal.flexibility",
};

const LEVEL_KEYS: Record<string, TranslationKey> = {
  beginner: "admin.level.beginner",
  intermediate: "admin.level.intermediate",
  advanced: "admin.level.advanced",
};

const GOAL_VALUES = ["weight-loss", "muscle-gain", "endurance", "flexibility"];
const LEVEL_VALUES = ["beginner", "intermediate", "advanced"];
const SORT_VALUES = [
  { value: "newest", key: "admin.users.sort.newest" },
  { value: "oldest", key: "admin.users.sort.oldest" },
  { value: "name", key: "admin.users.sort.name" },
  { value: "sessions", key: "admin.users.sort.sessions" },
  { value: "lastActive", key: "admin.users.sort.lastActive" },
] as const;

function statusOf(user: UserItem) {
  if (!user.lastActive) return "never";
  const last = new Date(user.lastActive).getTime();
  if (Number.isNaN(last)) return "never";
  const days = (Date.now() - last) / 86_400_000;
  return days <= 30 ? "active" : "inactive";
}

export default function UsersManagement() {
  const { t, locale } = useI18n();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [fitnessGoal, setFitnessGoal] = useState("all");
  const [fitnessLevel, setFitnessLevel] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<UserItem | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [search, role, fitnessGoal, fitnessLevel, sort]);

  const params = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      role: role === "all" ? undefined : role,
      fitnessGoal: fitnessGoal === "all" ? undefined : fitnessGoal,
      fitnessLevel: fitnessLevel === "all" ? undefined : fitnessLevel,
      sort,
    }),
    [page, search, role, fitnessGoal, fitnessLevel, sort],
  );

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useUsers(params);
  const deleteUserMutation = useDeleteUser();

  const users = data?.items ?? [];
  const hasActiveFilters =
    Boolean(search) ||
    role !== "all" ||
    fitnessGoal !== "all" ||
    fitnessLevel !== "all";

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setRole("all");
    setFitnessGoal("all");
    setFitnessLevel("all");
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteUserMutation.mutateAsync(pendingDelete.id);
      toast.success(t("admin.users.deleteSuccess"));
      if (selectedUser?.id === pendingDelete.id) setSelectedUser(null);
      setPendingDelete(null);
    } catch (err) {
      toast.error(
        (err as Error)?.message || t("admin.users.deleteFailed"),
      );
    }
  };

  const from = data && data.total > 0 ? (data.page - 1) * data.limit + 1 : 0;
  const to = data ? Math.min(data.page * data.limit, data.total) : 0;

  const statusLabel = (status: "active" | "inactive" | "never") =>
    t(`admin.users.status.${status}` as TranslationKey);

  return (
    <div>
      <AdminPageHeader
        title={t("admin.users.title")}
        description={t("admin.users.subtitle")}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
            />
            {t("admin.common.refresh")}
          </Button>
        }
      />

      {isError && users.length === 0 ? (
        <AdminErrorState
          message={(error as Error)?.message}
          onRetry={() => refetch()}
          className="mx-auto max-w-xl"
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-border/60 p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder={t("admin.users.searchPlaceholder")}
                  className="pl-9"
                  aria-label={t("admin.common.search")}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={role}
                  onValueChange={setRole}
                >
                  <SelectTrigger className="w-full sm:w-[150px]" aria-label={t("admin.users.filterRole")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {t("admin.users.filterRole")}: {t("admin.common.all")}
                    </SelectItem>
                    <SelectItem value="admin">{t("admin.role.admin")}</SelectItem>
                    <SelectItem value="user">{t("admin.role.user")}</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={fitnessGoal}
                  onValueChange={setFitnessGoal}
                >
                  <SelectTrigger className="w-full sm:w-[150px]" aria-label={t("admin.users.filterGoal")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {t("admin.users.filterGoal")}: {t("admin.common.all")}
                    </SelectItem>
                    {GOAL_VALUES.map((value) => (
                      <SelectItem key={value} value={value}>
                        {t(GOAL_KEYS[value])}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={fitnessLevel}
                  onValueChange={setFitnessLevel}
                >
                  <SelectTrigger className="w-full sm:w-[150px]" aria-label={t("admin.users.filterLevel")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {t("admin.users.filterLevel")}: {t("admin.common.all")}
                    </SelectItem>
                    {LEVEL_VALUES.map((value) => (
                      <SelectItem key={value} value={value}>
                        {t(LEVEL_KEYS[value])}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={sort} onValueChange={setSort}>
                  <SelectTrigger className="w-full sm:w-[170px]" aria-label={t("admin.users.sortBy")}>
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
                  <Button variant="ghost" size="sm" onClick={clearFilters}>
                    {t("admin.common.clearFilters")}
                  </Button>
                )}
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              {data
                ? t("admin.common.showing", {
                    from,
                    to,
                    total: formatNumber(data.total, locale),
                  })
                : t("admin.common.loading")}
            </p>
          </div>

          {isLoading ? (
            <AdminTableSkeleton rows={PAGE_SIZE} cols={6} />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("admin.users.col.user")}</TableHead>
                    <TableHead>{t("admin.users.col.role")}</TableHead>
                    <TableHead className="hidden md:table-cell">
                      {t("admin.users.col.goal")}
                    </TableHead>
                    <TableHead className="text-center">
                      {t("admin.users.col.sessions")}
                    </TableHead>
                    <TableHead className="hidden lg:table-cell">
                      {t("admin.users.col.program")}
                    </TableHead>
                    <TableHead className="hidden xl:table-cell">
                      {t("admin.users.col.lastActive")}
                    </TableHead>
                    <TableHead className="text-right">
                      {t("admin.common.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="p-0">
                        <AdminEmptyState
                          icon={UsersIcon}
                          title={t("admin.users.emptyTitle")}
                          description={t("admin.users.emptyDescription")}
                          action={
                            hasActiveFilters ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={clearFilters}
                              >
                                {t("admin.common.clearFilters")}
                              </Button>
                            ) : undefined
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    users.map((user) => {
                      const status = statusOf(user);
                      const roleValue = user.role || user.account?.role || "user";
                      return (
                        <TableRow key={user.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-sm font-bold text-primary-strong">
                                {(user.fullName || user.email || "U")
                                  .charAt(0)
                                  .toUpperCase()}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-semibold">
                                  {user.fullName || t("admin.common.notAvailable")}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                  {user.email}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                roleValue === "admin"
                                  ? "bg-primary/15 text-primary-strong"
                                  : "bg-secondary text-secondary-foreground"
                              }`}
                            >
                              {t(ROLE_KEYS[roleValue] || "admin.role.user")}
                            </span>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            {user.fitnessGoal ? (
                              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                                {GOAL_KEYS[user.fitnessGoal]
                                  ? t(GOAL_KEYS[user.fitnessGoal])
                                  : user.fitnessGoal}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-center font-semibold">
                            {formatNumber(user.workoutsSessions || 0, locale)}
                          </TableCell>
                          <TableCell className="hidden max-w-[200px] truncate lg:table-cell">
                            {user.currentProgram ? (
                              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary-strong">
                                {user.currentProgram}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="hidden xl:table-cell">
                            <div className="flex flex-col">
                              <span className="text-sm">
                                {user.lastActive
                                  ? formatRelativeTime(user.lastActive, locale)
                                  : t("admin.common.never")}
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                {t(`admin.users.status.${status}` as TranslationKey)}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedUser(user)}
                                aria-label={t("admin.common.view")}
                                title={t("admin.common.view")}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setPendingDelete(user)}
                                aria-label={t("admin.common.delete")}
                                title={t("admin.common.delete")}
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}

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
                disabled={
                  !data || data.page >= data.totalPages || isFetching
                }
              >
                {t("admin.common.next")}
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Detail modal */}
      <Dialog
        open={Boolean(selectedUser)}
        onOpenChange={(open) => !open && setSelectedUser(null)}
      >
        <DialogContent className="max-w-lg">
          {selectedUser && (
            <>
              <DialogHeader>
                <DialogTitle>{t("admin.users.detail.title")}</DialogTitle>
                <DialogDescription className="sr-only">
                  {t("admin.users.detail.title")}
                </DialogDescription>
              </DialogHeader>

              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-lg font-bold text-primary-strong">
                  {(selectedUser.fullName || selectedUser.email || "U")
                    .charAt(0)
                    .toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-lg font-semibold">
                    {selectedUser.fullName ||
                      t("admin.common.notAvailable")}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {selectedUser.email}
                  </p>
                </div>
                <span
                  className={`ml-auto shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    statusOf(selectedUser) === "active"
                      ? "bg-emerald-500/12 text-emerald-700"
                      : "bg-secondary text-muted-foreground"
                  }`}
                >
                  {statusLabel(statusOf(selectedUser))}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("admin.users.col.role")}
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {t(
                      ROLE_KEYS[
                        selectedUser.role ||
                          selectedUser.account?.role ||
                          "user"
                      ] || "admin.role.user",
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("admin.users.detail.fitnessLevel")}
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {selectedUser.fitnessLevel
                      ? t(
                          LEVEL_KEYS[selectedUser.fitnessLevel] ??
                            "admin.common.notAvailable",
                        )
                      : t("admin.users.detail.notSet")}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("admin.users.detail.fitnessGoal")}
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {selectedUser.fitnessGoal
                      ? t(
                          GOAL_KEYS[selectedUser.fitnessGoal] ??
                            "admin.common.notAvailable",
                        )
                      : t("admin.users.detail.notSet")}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("admin.users.detail.body")}
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {selectedUser.height ? `${selectedUser.height} cm` : "—"} /{" "}
                    {selectedUser.weight ? `${selectedUser.weight} kg` : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("admin.users.detail.sessions")}
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {formatNumber(
                      selectedUser.workoutsSessions || 0,
                      locale,
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("admin.users.detail.joined")}
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {formatDate(selectedUser.createdAt, locale)}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("admin.users.detail.program")}
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {selectedUser.currentProgram ||
                      t("admin.users.detail.noProgram")}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("admin.users.detail.lastActive")}
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {selectedUser.lastActive
                      ? `${formatRelativeTime(
                          selectedUser.lastActive,
                          locale,
                        )} · ${formatDate(selectedUser.lastActive, locale)}`
                      : t("admin.common.never")}
                  </p>
                </div>
                <div className="col-span-2 rounded-lg bg-muted/40 p-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("admin.users.detail.accountId")}
                  </p>
                  <p className="mt-0.5 break-all font-mono text-xs">
                    {selectedUser.id}
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button
                  variant="outline"
                  onClick={() => setSelectedUser(null)}
                >
                  {t("admin.common.close")}
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setPendingDelete(selectedUser)}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t("admin.users.detail.delete")}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("admin.users.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.users.deleteDescription", {
                name:
                  pendingDelete?.fullName ||
                  pendingDelete?.email ||
                  t("admin.common.unknownUser"),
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
              disabled={deleteUserMutation.isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {t("admin.common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
