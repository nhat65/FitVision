"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  KeyRound,
  Lock,
  LockOpen,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users as UsersIcon,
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
  DialogFooter,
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
import {
  useAdminResetPassword,
  useDeleteUser,
  useSetUserLocked,
  useUpdateUserRole,
  useUsers,
  type UserItem,
} from "@/hooks/useUsers";
import { UserActivitySections } from "./user-activity-sections";
import { getStoredUser } from "@/lib/auth-store";
import {
  formatDate,
  formatNumber,
  formatRelativeTime,
  nameFromEmail,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@/lib/i18n";

type StatusFilter = "all" | "active" | "locked";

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

function activityOf(user: UserItem) {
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
  const [status, setStatus] = useState<StatusFilter>("all");
  const [fitnessGoal, setFitnessGoal] = useState("all");
  const [fitnessLevel, setFitnessLevel] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<UserItem | null>(null);
  const [lockTarget, setLockTarget] = useState<UserItem | null>(null);
  const [lockReason, setLockReason] = useState("");
  const [roleDraft, setRoleDraft] = useState("user");
  const [resetPassword, setResetPassword] = useState("");
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [currentAccountId, setCurrentAccountId] = useState<string | null>(null);

  useEffect(() => {
    const user = getStoredUser();
    setCurrentAccountId(user?.id ?? null);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [search, role, status, fitnessGoal, fitnessLevel, sort]);

  useEffect(() => {
    if (!selectedUser) return;
    setRoleDraft(selectedUser.role || selectedUser.account?.role || "user");
    setResetPassword("");
    setTempPassword(null);
    setCopied(false);
  }, [selectedUser]);

  const params = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      role: role === "all" ? undefined : role,
      status: status === "all" ? undefined : status,
      fitnessGoal: fitnessGoal === "all" ? undefined : fitnessGoal,
      fitnessLevel: fitnessLevel === "all" ? undefined : fitnessLevel,
      sort,
    }),
    [page, search, role, status, fitnessGoal, fitnessLevel, sort],
  );

  const { data, isLoading, isError, error, refetch, isFetching } =
    useUsers(params);
  const deleteUserMutation = useDeleteUser();
  const updateRole = useUpdateUserRole();
  const setLocked = useSetUserLocked();
  const adminReset = useAdminResetPassword();

  const users = data?.items ?? [];
  const stats = data?.stats;
  const hasActiveFilters =
    Boolean(search) ||
    role !== "all" ||
    status !== "all" ||
    fitnessGoal !== "all" ||
    fitnessLevel !== "all";
  const filterCount = [
    role !== "all",
    status !== "all",
    fitnessGoal !== "all",
    fitnessLevel !== "all",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setRole("all");
    setStatus("all");
    setFitnessGoal("all");
    setFitnessLevel("all");
  };

  const selectedAccountId = selectedUser?.accountId || selectedUser?.id;
  const isSelf = Boolean(
    currentAccountId &&
      selectedAccountId &&
      currentAccountId === selectedAccountId,
  );

  const handleDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteUserMutation.mutateAsync(
        pendingDelete.accountId || pendingDelete.id,
      );
      toast.success(t("admin.users.deleteSuccess"));
      if (selectedUser?.id === pendingDelete.id) setSelectedUser(null);
      setPendingDelete(null);
    } catch (err) {
      toast.error((err as Error)?.message || t("admin.users.deleteFailed"));
    }
  };

  const handleRole = async () => {
    if (!selectedUser) return;
    try {
      await updateRole.mutateAsync({
        accountId: selectedAccountId!,
        role: roleDraft,
      });
      toast.success(t("admin.users.role.toast"));
      setSelectedUser(null);
    } catch (err) {
      toast.error((err as Error)?.message || t("admin.users.action.failed"));
    }
  };

  const handleLock = async () => {
    if (!lockTarget) return;
    const locking = !lockTarget.lockedAt;
    try {
      await setLocked.mutateAsync({
        accountId: lockTarget.accountId || lockTarget.id,
        locked: locking,
        reason: locking ? lockReason || undefined : undefined,
      });
      toast.success(
        locking
          ? t("admin.users.lock.toast")
          : t("admin.users.unlock.toast"),
      );
      setSelectedUser(null);
      setLockTarget(null);
      setLockReason("");
    } catch (err) {
      toast.error((err as Error)?.message || t("admin.users.action.failed"));
    }
  };

  const handleReset = async () => {
    if (!selectedUser) return;
    try {
      const result = await adminReset.mutateAsync({
        accountId: selectedAccountId!,
        password: resetPassword.trim() || undefined,
      });
      toast.success(t("admin.users.reset.toast"));
      setTempPassword(result?.tempPassword ?? null);
      setResetPassword("");
    } catch (err) {
      toast.error((err as Error)?.message || t("admin.users.action.failed"));
    }
  };

  const copyTempPassword = async () => {
    if (!tempPassword) return;
    try {
      await navigator.clipboard.writeText(tempPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const from = data && data.total > 0 ? (data.page - 1) * data.limit + 1 : 0;
  const to = data ? Math.min(data.page * data.limit, data.total) : 0;

  const roleValueOf = (user: UserItem) =>
    user.role || user.account?.role || "user";

  const header = (
    <AdminPageHeader
      title={t("admin.users.title")}
      description={t("admin.users.subtitle")}
      actions={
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
      }
    />
  );

  if (isLoading) {
    return (
      <div>
        {header}
        <div className="mb-4 h-[46px] animate-pulse rounded-2xl bg-muted/40" />
        <Card className="overflow-hidden">
          <AdminTableSkeleton rows={PAGE_SIZE} cols={7} />
        </Card>
      </div>
    );
  }

  if (isError && users.length === 0) {
    return (
      <div>
        {header}
        <AdminErrorState
          message={(error as Error)?.message}
          onRetry={() => refetch()}
          className="mx-auto max-w-xl"
        />
      </div>
    );
  }

  return (
    <div>
      {header}

      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 shadow-sm">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <UsersIcon className="h-4 w-4 text-primary-strong" />
          {t("admin.users.summary.total", { count: stats?.total ?? 0 })}
        </span>
        <span className="hidden h-4 w-px bg-border sm:block" aria-hidden />
        <span className="text-sm text-muted-foreground">
          {t("admin.users.summary.meta", {
            admins: stats?.admins ?? 0,
            locked: stats?.locked ?? 0,
          })}
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary-strong">
          <ShieldCheck className="h-3.5 w-3.5" />
          {t("admin.users.summary.new30d", { count: stats?.new30d ?? 0 })}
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
                placeholder={t("admin.users.searchPlaceholder")}
                className="pl-9"
                aria-label={t("admin.common.search")}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <AdminFilterPanel
                activeCount={filterCount}
                onClear={clearFilters}
              >
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger
                    className="w-full sm:w-[180px]"
                    aria-label={t("admin.users.filterRole")}
                  >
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
                  value={status}
                  onValueChange={(value) => setStatus(value as StatusFilter)}
                >
                  <SelectTrigger
                    className="w-full sm:w-[180px]"
                    aria-label={t("admin.users.filterStatus")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {t("admin.users.filterStatus")}: {t("admin.common.all")}
                    </SelectItem>
                    <SelectItem value="active">
                      {t("admin.users.status.activeAccount")}
                    </SelectItem>
                    <SelectItem value="locked">
                      {t("admin.users.status.locked")}
                    </SelectItem>
                  </SelectContent>
                </Select>

                <Select value={fitnessGoal} onValueChange={setFitnessGoal}>
                  <SelectTrigger
                    className="w-full sm:w-[180px]"
                    aria-label={t("admin.users.filterGoal")}
                  >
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

                <Select value={fitnessLevel} onValueChange={setFitnessLevel}>
                  <SelectTrigger
                    className="w-full sm:w-[180px]"
                    aria-label={t("admin.users.filterLevel")}
                  >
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
              </AdminFilterPanel>

              <Select value={sort} onValueChange={setSort}>
                <SelectTrigger
                  className="w-full sm:w-[170px]"
                  aria-label={t("admin.users.sortBy")}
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
              ? t("admin.common.showing", {
                  from,
                  to,
                  total: formatNumber(data.total, locale),
                })
              : t("admin.common.loading")}
          </p>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("admin.users.col.user")}</TableHead>
                <TableHead className="hidden sm:table-cell">
                  {t("admin.users.col.role")}
                </TableHead>
                <TableHead className="hidden sm:table-cell">
                  {t("admin.users.col.status")}
                </TableHead>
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
                  const activity = activityOf(user);
                  const roleValue = roleValueOf(user);
                  const locked = Boolean(user.lockedAt);
                  return (
                    <TableRow
                      key={user.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedUser(user)}
                    >
                      <TableCell className="max-w-[210px] sm:max-w-none">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-sm font-bold text-primary-strong">
                            {(user.fullName ||
                              nameFromEmail(user.email) ||
                              user.email ||
                              "U")
                              .charAt(0)
                              .toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold">
                              {user.fullName ||
                                nameFromEmail(user.email) ||
                                t("admin.common.notAvailable")}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {user.email || "—"}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1 sm:hidden">
                              <span
                                className={cn(
                                  "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold",
                                  roleValue === "admin"
                                    ? "bg-primary/15 text-primary-strong"
                                    : "bg-secondary text-secondary-foreground",
                                )}
                              >
                                {t(ROLE_KEYS[roleValue] || "admin.role.user")}
                              </span>
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold",
                                  locked
                                    ? "border-destructive/30 bg-destructive/10 text-destructive"
                                    : "border-success/30 bg-success/15 text-success",
                                )}
                              >
                                {locked
                                  ? t("admin.users.status.locked")
                                  : t("admin.users.status.activeAccount")}
                              </span>
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                            roleValue === "admin"
                              ? "bg-primary/15 text-primary-strong"
                              : "bg-secondary text-secondary-foreground",
                          )}
                        >
                          {t(ROLE_KEYS[roleValue] || "admin.role.user")}
                        </span>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {locked ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-0.5 text-xs font-semibold text-destructive">
                            <Lock className="h-3 w-3" />
                            {t("admin.users.status.locked")}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/15 px-2.5 py-0.5 text-xs font-semibold text-success">
                            {t("admin.users.status.activeAccount")}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {user.fitnessGoal ? (
                          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                            {GOAL_KEYS[user.fitnessGoal]
                              ? t(GOAL_KEYS[user.fitnessGoal])
                              : user.fitnessGoal}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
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
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="hidden xl:table-cell">
                        <div className="flex flex-col">
                          <span className="text-sm">
                            {user.lastActive
                              ? formatRelativeTime(user.lastActive, locale)
                              : t("admin.common.never")}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {t(
                              `admin.users.status.${activity}` as TranslationKey,
                            )}
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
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

      {/* Detail + management dialog */}
      <Dialog
        open={Boolean(selectedUser)}
        onOpenChange={(open) => !open && setSelectedUser(null)}
      >
        <DialogContent
          className="grid max-h-[92vh] w-full grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-2xl"
          closeLabel={t("common.close")}
        >
          {selectedUser && (
            <>
              <div className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-6 py-5 pr-14">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/15 text-lg font-bold text-primary-strong">
                  {(selectedUser.fullName ||
                    nameFromEmail(selectedUser.email) ||
                    selectedUser.email ||
                    "U")
                    .charAt(0)
                    .toUpperCase()}
                </span>
                <div className="min-w-0">
                  <DialogTitle className="truncate text-lg font-bold">
                    {selectedUser.fullName ||
                      nameFromEmail(selectedUser.email) ||
                      t("admin.common.notAvailable")}
                  </DialogTitle>
                  <DialogDescription className="mt-0.5 truncate text-sm">
                    {selectedUser.email}
                  </DialogDescription>
                </div>
                <span
                  className={cn(
                    "ml-auto shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                    selectedUser.lockedAt
                      ? "border-destructive/30 bg-destructive/10 text-destructive"
                      : "border-success/30 bg-success/15 text-success",
                  )}
                >
                  {selectedUser.lockedAt
                    ? t("admin.users.status.locked")
                    : t("admin.users.status.activeAccount")}
                </span>
              </div>

              <div className="space-y-4 overflow-y-auto px-6 py-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.users.col.role")}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {t(
                        ROLE_KEYS[roleValueOf(selectedUser)] ||
                          "admin.role.user",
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
                      {selectedUser.height
                        ? `${selectedUser.height} cm`
                        : "—"}{" "}
                      / {selectedUser.weight ? `${selectedUser.weight} kg` : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.users.detail.sessions")}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {formatNumber(selectedUser.workoutsSessions || 0, locale)}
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
                  {selectedUser.lockedAt && (
                    <>
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">
                          {t("admin.users.detail.lockedAt")}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-destructive">
                          {formatDate(selectedUser.lockedAt, locale)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">
                          {t("admin.users.detail.lockedReason")}
                        </p>
                        <p className="mt-1 text-sm font-semibold">
                          {selectedUser.lockedReason ||
                            t("admin.users.detail.noReason")}
                        </p>
                      </div>
                    </>
                  )}
                  <div className="col-span-2 rounded-lg bg-muted/40 p-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("admin.users.detail.accountId")}
                    </p>
                    <p className="mt-0.5 break-all font-mono text-xs">
                      {selectedAccountId}
                    </p>
                  </div>
                </div>

                <UserActivitySections accountId={selectedAccountId} />

                <FormSection
                  icon={ShieldCheck}
                  title={t("admin.users.manage.title")}
                  hint={
                    isSelf ? t("admin.users.manage.self") : undefined
                  }
                >
                  <div className="space-y-3">
                    <div>
                      <FieldLabel htmlFor="user-role">
                        {t("admin.users.manage.role")}
                      </FieldLabel>
                      <div className="flex gap-2">
                        <Select
                          value={roleDraft}
                          onValueChange={setRoleDraft}
                          disabled={isSelf}
                        >
                          <SelectTrigger id="user-role" className="flex-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="user">
                              {t("admin.role.user")}
                            </SelectItem>
                            <SelectItem value="admin">
                              {t("admin.role.admin")}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          onClick={handleRole}
                          disabled={
                            isSelf ||
                            updateRole.isPending ||
                            roleDraft === roleValueOf(selectedUser)
                          }
                        >
                          {t("admin.users.manage.saveRole")}
                        </Button>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {t("admin.users.manage.roleHint")}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        disabled={isSelf}
                        onClick={() => {
                          setLockTarget(selectedUser);
                          setLockReason("");
                        }}
                      >
                        {selectedUser.lockedAt ? (
                          <LockOpen className="mr-2 h-4 w-4" />
                        ) : (
                          <Lock className="mr-2 h-4 w-4" />
                        )}
                        {selectedUser.lockedAt
                          ? t("admin.users.manage.unlock")
                          : t("admin.users.manage.lock")}
                      </Button>
                    </div>

                    <div className="rounded-lg border border-border/70 bg-muted/20 p-3">
                      <FieldLabel htmlFor="user-reset">
                        {t("admin.users.manage.reset")}
                      </FieldLabel>
                      <div className="flex gap-2">
                        <Input
                          id="user-reset"
                          type="text"
                          value={resetPassword}
                          onChange={(event) =>
                            setResetPassword(event.target.value)
                          }
                          placeholder={t(
                            "admin.users.manage.resetPlaceholder",
                          )}
                          autoComplete="new-password"
                          className="flex-1"
                        />
                        <Button
                          onClick={handleReset}
                          disabled={adminReset.isPending}
                        >
                          <KeyRound className="mr-2 h-4 w-4" />
                          {t("admin.users.manage.resetSubmit")}
                        </Button>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {t("admin.users.manage.resetHint")}
                      </p>

                      {tempPassword && (
                        <div className="mt-3 rounded-lg border border-primary/30 bg-primary/10 p-3">
                          <p className="text-xs font-semibold uppercase tracking-wide text-primary-strong">
                            {t("admin.users.manage.tempPassword")}
                          </p>
                          <div className="mt-1 flex items-center gap-2">
                            <code className="flex-1 break-all rounded bg-background px-2 py-1 font-mono text-sm font-bold">
                              {tempPassword}
                            </code>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={copyTempPassword}
                            >
                              <Copy className="mr-1 h-3.5 w-3.5" />
                              {copied
                                ? t("admin.users.manage.copied")
                                : t("admin.users.manage.copy")}
                            </Button>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {t("admin.users.manage.tempOnce")}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </FormSection>
              </div>

              <DialogFooter className="border-t border-border/70 bg-muted/30 px-6 py-4">
                <Button
                  variant="outline"
                  onClick={() => setSelectedUser(null)}
                >
                  {t("admin.common.close")}
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setPendingDelete(selectedUser)}
                  disabled={isSelf}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {t("admin.users.detail.delete")}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Lock / unlock confirmation */}
      <AlertDialog
        open={Boolean(lockTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setLockTarget(null);
            setLockReason("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {lockTarget?.lockedAt
                ? t("admin.users.unlock.title")
                : t("admin.users.lock.title")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {lockTarget?.lockedAt
                ? t("admin.users.unlock.description", {
                    name:
                      lockTarget?.fullName ||
                      lockTarget?.email ||
                      t("admin.common.unknownUser"),
                  })
                : t("admin.users.lock.description", {
                    name:
                      lockTarget?.fullName ||
                      lockTarget?.email ||
                      t("admin.common.unknownUser"),
                  })}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {lockTarget && !lockTarget.lockedAt && (
            <div>
              <FieldLabel htmlFor="lock-reason">
                {t("admin.users.lock.reason")}
              </FieldLabel>
              <Input
                id="lock-reason"
                value={lockReason}
                onChange={(event) => setLockReason(event.target.value)}
                placeholder={t("admin.users.lock.reasonPlaceholder")}
              />
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleLock();
              }}
              disabled={setLocked.isPending}
              className={
                lockTarget?.lockedAt
                  ? undefined
                  : "bg-destructive text-white hover:bg-destructive/90"
              }
            >
              {lockTarget?.lockedAt
                ? t("admin.users.unlock.confirm")
                : t("admin.users.lock.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
