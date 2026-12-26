"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BadgeDollarSign,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Crown,
  RefreshCw,
  RotateCcw,
  Search,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminFilterPanel } from "@/components/admin/admin-filter-panel";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/admin-states";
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
import { useI18n } from "@/components/providers/language-provider";
import {
  useAdminPayments,
  useAdminSubscriptions,
  useRefundPayment,
  useUpdateAdminSubscription,
  type AdminPaymentItem,
  type AdminSubscriptionItem,
} from "@/hooks/useAdminManagement";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  nameFromEmail,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@/lib/i18n";

const PAGE_SIZE = 10;

const PAYMENT_STATUS_VALUES = [
  "completed",
  "pending",
  "failed",
  "refunded",
] as const;
const PAYMENT_TYPE_VALUES = ["course", "ai_monitoring"] as const;
const PAYMENT_METHOD_VALUES = ["paypal", "other"] as const;
const SUB_STATUS_VALUES = ["active", "expired", "cancelled", "pending"] as const;

const PAYMENT_STATUS_CLASS: Record<string, string> = {
  completed: "border-success/30 bg-success/15 text-success",
  pending: "border-warning/30 bg-warning/15 text-warning",
  failed: "border-destructive/30 bg-destructive/10 text-destructive",
  refunded: "border-border bg-muted text-muted-foreground",
  cancelled: "border-border bg-muted text-muted-foreground",
};

const SUB_STATUS_CLASS: Record<string, string> = {
  active: "border-success/30 bg-success/15 text-success",
  pending: "border-warning/30 bg-warning/15 text-warning",
  expired: "border-border bg-muted text-muted-foreground",
  cancelled: "border-destructive/30 bg-destructive/10 text-destructive",
};

function paymentStatusLabel(t: (key: TranslationKey) => string, value: string) {
  return t(`admin.billing.paymentStatus.${value}` as TranslationKey);
}

function subStatusLabel(t: (key: TranslationKey) => string, value: string) {
  return t(`admin.billing.subStatus.${value}` as TranslationKey);
}

function typeLabel(t: (key: TranslationKey) => string, value: string) {
  return PAYMENT_TYPE_VALUES.includes(value as any)
    ? t(`admin.billing.type.${value}` as TranslationKey)
    : value;
}

function methodLabel(t: (key: TranslationKey) => string, value: string) {
  return PAYMENT_METHOD_VALUES.includes(value as any)
    ? t(`admin.billing.method.${value}` as TranslationKey)
    : value;
}

function AdminBillingPageContent() {
  const { t, locale } = useI18n();
  const searchParams = useSearchParams();

  const [tab, setTab] = useState<"payments" | "subscriptions">("payments");

  const [paySearchInput, setPaySearchInput] = useState("");
  const [paySearch, setPaySearch] = useState("");
  const [payStatus, setPayStatus] = useState("all");
  const [payType, setPayType] = useState("all");
  const [payMethod, setPayMethod] = useState("all");
  const [payPage, setPayPage] = useState(1);

  const [subSearchInput, setSubSearchInput] = useState("");
  const [subSearch, setSubSearch] = useState("");
  const [subStatus, setSubStatus] = useState("all");
  const [subPage, setSubPage] = useState(1);

  const [selectedPayment, setSelectedPayment] =
    useState<AdminPaymentItem | null>(null);
  const [selectedSub, setSelectedSub] = useState<AdminSubscriptionItem | null>(
    null,
  );
  const [refundTarget, setRefundTarget] = useState<AdminPaymentItem | null>(
    null,
  );
  const [refundNote, setRefundNote] = useState("");

  // Mở đúng tab / bộ lọc khi đi từ liên kết trên dashboard (?tab=...&status=...)
  const tabParam = searchParams.get("tab");
  const statusParam = searchParams.get("status");

  useEffect(() => {
    if (tabParam === "subscriptions") {
      setTab("subscriptions");
      if (
        statusParam &&
        (SUB_STATUS_VALUES as readonly string[]).includes(statusParam)
      ) {
        setSubStatus(statusParam);
      }
    } else if (tabParam === "payments") {
      setTab("payments");
      if (
        statusParam &&
        (PAYMENT_STATUS_VALUES as readonly string[]).includes(statusParam)
      ) {
        setPayStatus(statusParam);
      }
    }
  }, [tabParam, statusParam]);

  useEffect(() => {
    const timer = setTimeout(() => setPaySearch(paySearchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [paySearchInput]);

  useEffect(() => {
    const timer = setTimeout(() => setSubSearch(subSearchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [subSearchInput]);

  useEffect(() => setPayPage(1), [paySearch, payStatus, payType, payMethod]);
  useEffect(() => setSubPage(1), [subSearch, subStatus]);

  const paymentParams = useMemo(
    () => ({
      page: payPage,
      limit: PAGE_SIZE,
      search: paySearch || undefined,
      status: payStatus === "all" ? undefined : payStatus,
      type: payType === "all" ? undefined : payType,
      method: payMethod === "all" ? undefined : payMethod,
    }),
    [payPage, paySearch, payStatus, payType, payMethod],
  );

  const subscriptionParams = useMemo(
    () => ({
      page: subPage,
      limit: PAGE_SIZE,
      search: subSearch || undefined,
      status: subStatus === "all" ? undefined : subStatus,
    }),
    [subPage, subSearch, subStatus],
  );

  const paymentsQuery = useAdminPayments(paymentParams);
  const subscriptionsQuery = useAdminSubscriptions(subscriptionParams);
  const refundPayment = useRefundPayment();
  const updateSubscription = useUpdateAdminSubscription();

  const payments = paymentsQuery.data?.items ?? [];
  const paymentSummary = paymentsQuery.data?.summary;
  const subscriptions = subscriptionsQuery.data?.items ?? [];
  const subStats = subscriptionsQuery.data?.stats;

  const hasPayFilters =
    Boolean(paySearch) || payStatus !== "all" || payType !== "all" || payMethod !== "all";
  const hasSubFilters = Boolean(subSearch) || subStatus !== "all";

  const clearPayFilters = () => {
    setPaySearchInput("");
    setPaySearch("");
    setPayStatus("all");
    setPayType("all");
    setPayMethod("all");
  };

  const clearSubFilters = () => {
    setSubSearchInput("");
    setSubSearch("");
    setSubStatus("all");
  };

  const handleRefund = async () => {
    if (!refundTarget) return;
    try {
      await refundPayment.mutateAsync({
        id: refundTarget.id,
        note: refundNote || undefined,
      });
      toast.success(t("admin.billing.toast.refunded"));
      setRefundTarget(null);
      setRefundNote("");
      setSelectedPayment(null);
    } catch (err) {
      toast.error((err as Error)?.message || t("admin.billing.toast.failed"));
    }
  };

  const handleSubscriptionAction = async (
    action: "extend" | "cancel" | "activate",
  ) => {
    if (!selectedSub) return;
    try {
      if (action === "extend") {
        await updateSubscription.mutateAsync({
          id: selectedSub.id,
          extendDays: 30,
        });
      } else if (action === "cancel") {
        await updateSubscription.mutateAsync({
          id: selectedSub.id,
          status: "cancelled",
          isActive: false,
        });
      } else {
        await updateSubscription.mutateAsync({
          id: selectedSub.id,
          status: "active",
          isActive: true,
        });
      }
      toast.success(t("admin.billing.toast.updated"));
      setSelectedSub(null);
    } catch (err) {
      toast.error((err as Error)?.message || t("admin.billing.toast.failed"));
    }
  };

  const payFrom =
    paymentsQuery.data && paymentsQuery.data.total > 0
      ? (paymentsQuery.data.page - 1) * paymentsQuery.data.limit + 1
      : 0;
  const payTo = paymentsQuery.data
    ? Math.min(
        paymentsQuery.data.page * paymentsQuery.data.limit,
        paymentsQuery.data.total,
      )
    : 0;

  const subFrom =
    subscriptionsQuery.data && subscriptionsQuery.data.total > 0
      ? (subscriptionsQuery.data.page - 1) * subscriptionsQuery.data.limit + 1
      : 0;
  const subTo = subscriptionsQuery.data
    ? Math.min(
        subscriptionsQuery.data.page * subscriptionsQuery.data.limit,
        subscriptionsQuery.data.total,
      )
    : 0;

  const header = (
    <AdminPageHeader
      title={t("admin.billing.title")}
      description={t("admin.billing.subtitle")}
      actions={
        <Button
          variant="outline"
          onClick={() =>
            tab === "payments"
              ? paymentsQuery.refetch()
              : subscriptionsQuery.refetch()
          }
          disabled={
            tab === "payments"
              ? paymentsQuery.isFetching
              : subscriptionsQuery.isFetching
          }
        >
          <RefreshCw
            className={cn(
              "mr-2 h-4 w-4",
              (tab === "payments"
                ? paymentsQuery.isFetching
                : subscriptionsQuery.isFetching) && "animate-spin",
            )}
          />
          {t("admin.common.refresh")}
        </Button>
      }
    />
  );

  const tabs = (
    <div className="mb-4 inline-flex rounded-full border border-border/70 bg-card p-1">
      {(
        [
          { value: "payments", key: "admin.billing.tab.payments", icon: Wallet },
          {
            value: "subscriptions",
            key: "admin.billing.tab.subscriptions",
            icon: Crown,
          },
        ] as const
      ).map((item) => {
        const active = tab === item.value;
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => setTab(item.value)}
            aria-pressed={active}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
              active
                ? "bg-primary/15 text-primary-strong"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
            {t(item.key)}
          </button>
        );
      })}
    </div>
  );

  const loading =
    tab === "payments" ? paymentsQuery.isLoading : subscriptionsQuery.isLoading;
  const errored =
    tab === "payments"
      ? paymentsQuery.isError && payments.length === 0
      : subscriptionsQuery.isError && subscriptions.length === 0;

  if (loading) {
    return (
      <div>
        {header}
        {tabs}
        <div className="mb-4 h-[46px] animate-pulse rounded-2xl bg-muted/40" />
        <Card className="overflow-hidden">
          <AdminTableSkeleton rows={6} cols={6} />
        </Card>
      </div>
    );
  }

  if (errored) {
    return (
      <div>
        {header}
        {tabs}
        <AdminErrorState
          title={t("admin.billing.loadErrorTitle")}
          message={
            ((tab === "payments"
              ? paymentsQuery.error
              : subscriptionsQuery.error) as Error)?.message ||
            t("admin.billing.loadErrorDescription")
          }
          onRetry={() =>
            tab === "payments"
              ? paymentsQuery.refetch()
              : subscriptionsQuery.refetch()
          }
          className="mx-auto max-w-lg"
        />
      </div>
    );
  }

  return (
    <div>
      {header}
      {tabs}

      {tab === "payments" ? (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 shadow-sm">
            <span className="flex items-center gap-2 text-sm font-semibold text-success">
              <BadgeDollarSign className="h-4 w-4" />
              {t("admin.billing.summary.completed", {
                amount: formatCurrency(
                  paymentSummary?.completedAmount ?? 0,
                  locale,
                ),
              })}
            </span>
            <span className="hidden h-4 w-px bg-border sm:block" aria-hidden />
            <span className="text-sm text-muted-foreground">
              {t("admin.billing.summary.pending", {
                amount: formatCurrency(
                  paymentSummary?.pendingAmount ?? 0,
                  locale,
                ),
              })}
            </span>
            <span className="text-sm text-muted-foreground">
              {t("admin.billing.summary.refunded", {
                amount: formatCurrency(
                  paymentSummary?.refundedAmount ?? 0,
                  locale,
                ),
              })}
            </span>
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary-strong">
              <CreditCard className="h-3.5 w-3.5" />
              {t("admin.billing.summary.count", {
                count: paymentSummary?.count ?? 0,
              })}
            </span>
          </div>

          <Card className="overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-border/60 p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={paySearchInput}
                    onChange={(event) => setPaySearchInput(event.target.value)}
                    placeholder={t("admin.billing.searchPayments")}
                    className="pl-9"
                    aria-label={t("admin.common.search")}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <AdminFilterPanel
                    activeCount={
                      [payStatus !== "all", payType !== "all", payMethod !== "all"].filter(
                        Boolean,
                      ).length
                    }
                    onClear={clearPayFilters}
                  >
                    <Select value={payStatus} onValueChange={setPayStatus}>
                      <SelectTrigger
                        className="w-full sm:w-[180px]"
                        aria-label={t("admin.billing.filterStatus")}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">
                          {t("admin.billing.filterStatus")}:{" "}
                          {t("admin.common.all")}
                        </SelectItem>
                        {PAYMENT_STATUS_VALUES.map((value) => (
                          <SelectItem key={value} value={value}>
                            {paymentStatusLabel(t, value)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select value={payType} onValueChange={setPayType}>
                      <SelectTrigger
                        className="w-full sm:w-[170px]"
                        aria-label={t("admin.billing.filterType")}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">
                          {t("admin.billing.filterType")}:{" "}
                          {t("admin.common.all")}
                        </SelectItem>
                        {PAYMENT_TYPE_VALUES.map((value) => (
                          <SelectItem key={value} value={value}>
                            {typeLabel(t, value)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select value={payMethod} onValueChange={setPayMethod}>
                      <SelectTrigger
                        className="w-full sm:w-[180px]"
                        aria-label={t("admin.billing.filterMethod")}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">
                          {t("admin.billing.filterMethod")}:{" "}
                          {t("admin.common.all")}
                        </SelectItem>
                        {PAYMENT_METHOD_VALUES.map((value) => (
                          <SelectItem key={value} value={value}>
                            {methodLabel(t, value)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </AdminFilterPanel>

                  {hasPayFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="hidden lg:inline-flex"
                      onClick={clearPayFilters}
                    >
                      {t("admin.common.clearFilters")}
                    </Button>
                  )}
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                {paymentsQuery.data
                  ? t("admin.common.showing", {
                      from: payFrom,
                      to: payTo,
                      total: paymentsQuery.data.total,
                    })
                  : t("admin.common.loading")}
              </p>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="hidden sm:table-cell">
                      {t("admin.billing.col.transaction")}
                    </TableHead>
                    <TableHead>{t("admin.billing.col.customer")}</TableHead>
                    <TableHead className="hidden md:table-cell">
                      {t("admin.billing.col.type")}
                    </TableHead>
                    <TableHead className="hidden lg:table-cell">
                      {t("admin.billing.col.method")}
                    </TableHead>
                    <TableHead>{t("admin.billing.col.amount")}</TableHead>
                    <TableHead>{t("admin.billing.col.status")}</TableHead>
                    <TableHead className="hidden xl:table-cell">
                      {t("admin.billing.col.date")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="p-0">
                        <AdminEmptyState
                          icon={Wallet}
                          title={
                            hasPayFilters
                              ? t("admin.common.emptyTitle")
                              : t("admin.billing.emptyPayments")
                          }
                          description={
                            hasPayFilters
                              ? t("admin.common.emptyDescription")
                              : t("admin.billing.emptyDescription")
                          }
                          action={
                            hasPayFilters ? (
                              <Button
                                variant="outline"
                                onClick={clearPayFilters}
                              >
                                {t("admin.common.clearFilters")}
                              </Button>
                            ) : undefined
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    payments.map((payment) => (
                      <TableRow
                        key={payment.id}
                        className="cursor-pointer"
                        onClick={() => setSelectedPayment(payment)}
                      >
                        <TableCell className="hidden sm:table-cell">
                          <p className="font-mono text-xs font-semibold">
                            {payment.paypalOrderId ||
                              payment.id.slice(0, 12)}
                          </p>
                          <p className="max-w-[200px] truncate text-xs text-muted-foreground">
                            {payment.description ||
                              t("admin.common.notAvailable")}
                          </p>
                        </TableCell>
                        <TableCell className="max-w-[190px] sm:max-w-none">
                          <p className="max-w-[170px] truncate font-semibold sm:max-w-[220px]">
                            {payment.fullName ||
                              nameFromEmail(payment.email) ||
                              t("admin.common.notAvailable")}
                          </p>
                          <p className="max-w-[170px] truncate text-xs text-muted-foreground sm:max-w-[220px]">
                            {payment.email || "—"}
                          </p>
                          <span className="mt-1 inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium sm:hidden">
                            {typeLabel(t, payment.paymentType)}
                          </span>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                            {typeLabel(t, payment.paymentType)}
                          </span>
                        </TableCell>
                        <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                          {methodLabel(t, payment.paymentMethod)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap font-semibold">
                          {formatCurrency(payment.amount, locale, payment.currency)}
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                              PAYMENT_STATUS_CLASS[payment.status] ??
                                "border-border bg-muted text-muted-foreground",
                            )}
                          >
                            {paymentStatusLabel(t, payment.status)}
                          </span>
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground xl:table-cell">
                          {formatDate(payment.createdAt, locale)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-col gap-3 border-t border-border/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                {paymentsQuery.data
                  ? t("admin.common.pageOf", {
                      page: paymentsQuery.data.page,
                      total: paymentsQuery.data.totalPages,
                    })
                  : ""}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPayPage((current) => Math.max(1, current - 1))
                  }
                  disabled={
                    !paymentsQuery.data ||
                    paymentsQuery.data.page <= 1 ||
                    paymentsQuery.isFetching
                  }
                >
                  <ChevronLeft className="mr-1 h-4 w-4" />
                  {t("admin.common.previous")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPayPage((current) =>
                      Math.min(
                        paymentsQuery.data?.totalPages ?? current,
                        current + 1,
                      ),
                    )
                  }
                  disabled={
                    !paymentsQuery.data ||
                    paymentsQuery.data.page >= paymentsQuery.data.totalPages ||
                    paymentsQuery.isFetching
                  }
                >
                  {t("admin.common.next")}
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        </>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 shadow-sm">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Crown className="h-4 w-4 text-primary-strong" />
              {t("admin.billing.summary.active", {
                count: subStats?.active ?? 0,
              })}
            </span>
            <span className="hidden h-4 w-px bg-border sm:block" aria-hidden />
            <span className="text-sm text-muted-foreground">
              {t("admin.billing.summary.expiring", {
                count:
                  subscriptions.filter(
                    (item) => item.isActive && item.remainingDays <= 7,
                  ).length,
              })}
            </span>
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary-strong">
              {subStats?.total ?? 0} {t("admin.billing.tab.subscriptions")}
            </span>
          </div>

          <Card className="overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-border/60 p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={subSearchInput}
                    onChange={(event) => setSubSearchInput(event.target.value)}
                    placeholder={t("admin.billing.searchSubs")}
                    className="pl-9"
                    aria-label={t("admin.common.search")}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <AdminFilterPanel
                    activeCount={subStatus !== "all" ? 1 : 0}
                    onClear={clearSubFilters}
                  >
                    <Select value={subStatus} onValueChange={setSubStatus}>
                      <SelectTrigger
                        className="w-full sm:w-[180px]"
                        aria-label={t("admin.billing.filterStatus")}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">
                          {t("admin.billing.filterStatus")}:{" "}
                          {t("admin.common.all")}
                        </SelectItem>
                        {SUB_STATUS_VALUES.map((value) => (
                          <SelectItem key={value} value={value}>
                            {subStatusLabel(t, value)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </AdminFilterPanel>

                  {hasSubFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="hidden lg:inline-flex"
                      onClick={clearSubFilters}
                    >
                      {t("admin.common.clearFilters")}
                    </Button>
                  )}
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                {subscriptionsQuery.data
                  ? t("admin.common.showing", {
                      from: subFrom,
                      to: subTo,
                      total: subscriptionsQuery.data.total,
                    })
                  : t("admin.common.loading")}
              </p>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("admin.billing.col.customer")}</TableHead>
                    <TableHead>{t("admin.billing.col.status")}</TableHead>
                    <TableHead className="hidden md:table-cell">
                      {t("admin.billing.col.period")}
                    </TableHead>
                    <TableHead className="hidden lg:table-cell">
                      {t("admin.billing.col.amount")}
                    </TableHead>
                    <TableHead>{t("admin.billing.col.remaining")}</TableHead>
                    <TableHead className="hidden xl:table-cell">
                      {t("admin.billing.col.date")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subscriptions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="p-0">
                        <AdminEmptyState
                          icon={Crown}
                          title={
                            hasSubFilters
                              ? t("admin.common.emptyTitle")
                              : t("admin.billing.emptySubs")
                          }
                          description={
                            hasSubFilters
                              ? t("admin.common.emptyDescription")
                              : t("admin.billing.emptyDescription")
                          }
                          action={
                            hasSubFilters ? (
                              <Button
                                variant="outline"
                                onClick={clearSubFilters}
                              >
                                {t("admin.common.clearFilters")}
                              </Button>
                            ) : undefined
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    subscriptions.map((sub) => (
                      <TableRow
                        key={sub.id}
                        className="cursor-pointer"
                        onClick={() => setSelectedSub(sub)}
                      >
                        <TableCell className="max-w-[190px] sm:max-w-none">
                          <p className="max-w-[170px] truncate font-semibold sm:max-w-[220px]">
                            {sub.fullName ||
                              nameFromEmail(sub.email) ||
                              t("admin.common.notAvailable")}
                          </p>
                          <p className="max-w-[170px] truncate text-xs text-muted-foreground sm:max-w-[220px]">
                            {sub.email || "—"}
                          </p>
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                              SUB_STATUS_CLASS[sub.status] ??
                                "border-border bg-muted text-muted-foreground",
                            )}
                          >
                            {subStatusLabel(t, sub.status)}
                          </span>
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground md:table-cell">
                          {formatDate(sub.startDate, locale)} →{" "}
                          {formatDate(sub.endDate, locale)}
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap font-semibold lg:table-cell">
                          {sub.paymentAmount != null
                            ? formatCurrency(
                                sub.paymentAmount,
                                locale,
                                sub.paymentCurrency || "USD",
                              )
                            : "—"}
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "whitespace-nowrap text-sm font-semibold",
                              sub.remainingDays <= 7 && sub.isActive
                                ? "text-warning"
                                : "text-foreground",
                            )}
                          >
                            {sub.isExpired
                              ? t("admin.billing.expired")
                              : t("admin.billing.days", {
                                  count: sub.remainingDays,
                                })}
                          </span>
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground xl:table-cell">
                          {formatDate(sub.createdAt, locale)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-col gap-3 border-t border-border/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                {subscriptionsQuery.data
                  ? t("admin.common.pageOf", {
                      page: subscriptionsQuery.data.page,
                      total: subscriptionsQuery.data.totalPages,
                    })
                  : ""}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setSubPage((current) => Math.max(1, current - 1))
                  }
                  disabled={
                    !subscriptionsQuery.data ||
                    subscriptionsQuery.data.page <= 1 ||
                    subscriptionsQuery.isFetching
                  }
                >
                  <ChevronLeft className="mr-1 h-4 w-4" />
                  {t("admin.common.previous")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setSubPage((current) =>
                      Math.min(
                        subscriptionsQuery.data?.totalPages ?? current,
                        current + 1,
                      ),
                    )
                  }
                  disabled={
                    !subscriptionsQuery.data ||
                    subscriptionsQuery.data.page >=
                      subscriptionsQuery.data.totalPages ||
                    subscriptionsQuery.isFetching
                  }
                >
                  {t("admin.common.next")}
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        </>
      )}

      {/* Payment detail */}
      <Dialog
        open={Boolean(selectedPayment)}
        onOpenChange={(open) => !open && setSelectedPayment(null)}
      >
        <DialogContent
          className="grid max-h-[92vh] w-full grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-lg"
          closeLabel={t("common.close")}
        >
          {selectedPayment && (
            <>
              <div className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-6 py-5 pr-14">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-strong">
                  <Wallet className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <DialogTitle className="text-lg font-bold">
                    {t("admin.billing.detail.paymentTitle")}
                  </DialogTitle>
                  <DialogDescription className="mt-1 truncate text-sm">
                    {formatCurrency(
                      selectedPayment.amount,
                      locale,
                      selectedPayment.currency,
                    )}{" "}
                    · {paymentStatusLabel(t, selectedPayment.status)}
                  </DialogDescription>
                </div>
              </div>

              <div className="space-y-4 overflow-y-auto px-6 py-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.billing.col.customer")}
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold">
                      {selectedPayment.fullName ||
                        nameFromEmail(selectedPayment.email) ||
                        t("admin.common.notAvailable")}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {selectedPayment.email}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.billing.col.status")}
                    </p>
                    <span
                      className={cn(
                        "mt-1 inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                        PAYMENT_STATUS_CLASS[selectedPayment.status] ??
                          "border-border bg-muted text-muted-foreground",
                      )}
                    >
                      {paymentStatusLabel(t, selectedPayment.status)}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.billing.col.type")}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {typeLabel(t, selectedPayment.paymentType)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.billing.col.method")}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {methodLabel(t, selectedPayment.paymentMethod)}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.billing.col.date")}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {formatDateTime(selectedPayment.createdAt, locale)}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.billing.detail.description")}
                    </p>
                    <p className="mt-1 text-sm">
                      {selectedPayment.description ||
                        t("admin.common.notAvailable")}
                    </p>
                  </div>
                  <div className="col-span-2 rounded-lg bg-muted/40 p-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("admin.billing.detail.orderId")}
                    </p>
                    <p className="mt-0.5 break-all font-mono text-xs">
                      {selectedPayment.paypalOrderId ||
                        t("admin.common.notAvailable")}
                    </p>
                  </div>
                  {selectedPayment.paypalCaptureId && (
                    <div className="col-span-2 rounded-lg bg-muted/40 p-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("admin.billing.detail.captureId")}
                      </p>
                      <p className="mt-0.5 break-all font-mono text-xs">
                        {selectedPayment.paypalCaptureId}
                      </p>
                    </div>
                  )}
                  {selectedPayment.metadata?.refund && (
                    <div className="col-span-2 rounded-lg border border-warning/30 bg-warning/10 p-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-warning">
                        {t("admin.billing.detail.refundInfo")}
                      </p>
                      <p className="mt-0.5 text-xs">
                        {t("admin.billing.detail.refundedAt")}:{" "}
                        {formatDateTime(
                          selectedPayment.metadata.refund.at,
                          locale,
                        )}
                      </p>
                      {selectedPayment.metadata.refund.note && (
                        <p className="mt-0.5 text-xs">
                          {t("admin.billing.detail.refundNote")}:{" "}
                          {selectedPayment.metadata.refund.note}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter className="border-t border-border/70 bg-muted/30 px-6 py-4">
                <Button
                  variant="outline"
                  onClick={() => setSelectedPayment(null)}
                >
                  {t("admin.common.close")}
                </Button>
                {selectedPayment.status === "completed" && (
                  <Button
                    variant="destructive"
                    onClick={() => {
                      setRefundTarget(selectedPayment);
                      setRefundNote("");
                    }}
                  >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    {t("admin.billing.detail.refund")}
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Subscription detail */}
      <Dialog
        open={Boolean(selectedSub)}
        onOpenChange={(open) => !open && setSelectedSub(null)}
      >
        <DialogContent
          className="grid max-h-[92vh] w-full grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-lg"
          closeLabel={t("common.close")}
        >
          {selectedSub && (
            <>
              <div className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-6 py-5 pr-14">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-strong">
                  <Crown className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <DialogTitle className="text-lg font-bold">
                    {t("admin.billing.detail.subTitle")}
                  </DialogTitle>
                  <DialogDescription className="mt-1 truncate text-sm">
                    {selectedSub.fullName ||
                      nameFromEmail(selectedSub.email) ||
                      selectedSub.email}
                  </DialogDescription>
                </div>
              </div>

              <div className="space-y-4 overflow-y-auto px-6 py-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.billing.col.customer")}
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold">
                      {selectedSub.fullName ||
                        nameFromEmail(selectedSub.email) ||
                        t("admin.common.notAvailable")}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {selectedSub.email}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.billing.col.status")}
                    </p>
                    <span
                      className={cn(
                        "mt-1 inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                        SUB_STATUS_CLASS[selectedSub.status] ??
                          "border-border bg-muted text-muted-foreground",
                      )}
                    >
                      {subStatusLabel(t, selectedSub.status)}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.billing.detail.start")}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {formatDate(selectedSub.startDate, locale)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.billing.detail.end")}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {formatDate(selectedSub.endDate, locale)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.billing.col.remaining")}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {selectedSub.isExpired
                        ? t("admin.billing.expired")
                        : t("admin.billing.days", {
                            count: selectedSub.remainingDays,
                          })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.billing.col.amount")}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {selectedSub.paymentAmount != null
                        ? formatCurrency(
                            selectedSub.paymentAmount,
                            locale,
                            selectedSub.paymentCurrency || "USD",
                          )
                        : "—"}
                    </p>
                  </div>
                  {selectedSub.paymentId && (
                    <div className="col-span-2 rounded-lg bg-muted/40 p-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("admin.billing.detail.payment")}
                      </p>
                      <p className="mt-0.5 break-all font-mono text-xs">
                        {selectedSub.paymentId}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter className="border-t border-border/70 bg-muted/30 px-6 py-4">
                <Button
                  variant="outline"
                  onClick={() => setSelectedSub(null)}
                >
                  {t("admin.common.close")}
                </Button>
                {selectedSub.status !== "active" && (
                  <Button
                    variant="outline"
                    onClick={() => handleSubscriptionAction("activate")}
                    disabled={updateSubscription.isPending}
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    {t("admin.billing.detail.activate")}
                  </Button>
                )}
                <Button
                  onClick={() => handleSubscriptionAction("extend")}
                  disabled={updateSubscription.isPending}
                >
                  <CalendarClock className="mr-2 h-4 w-4" />
                  {t("admin.billing.detail.extend")}
                </Button>
                {selectedSub.status === "active" && (
                  <Button
                    variant="destructive"
                    onClick={() => handleSubscriptionAction("cancel")}
                    disabled={updateSubscription.isPending}
                  >
                    {t("admin.billing.detail.cancel")}
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Refund confirmation */}
      <AlertDialog
        open={Boolean(refundTarget)}
        onOpenChange={(open) => !open && setRefundTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("admin.billing.detail.refundTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("admin.billing.detail.refundDescription", {
                amount: formatCurrency(
                  refundTarget?.amount ?? 0,
                  locale,
                  refundTarget?.currency || "USD",
                ),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            value={refundNote}
            onChange={(event) => setRefundNote(event.target.value)}
            placeholder={t("admin.billing.detail.refundNotePlaceholder")}
          />
          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleRefund();
              }}
              disabled={refundPayment.isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {t("admin.billing.detail.refundConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function AdminBillingPage() {
  return (
    <Suspense fallback={null}>
      <AdminBillingPageContent />
    </Suspense>
  );
}
