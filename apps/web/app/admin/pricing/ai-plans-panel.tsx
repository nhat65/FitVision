"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BadgeDollarSign,
  Eye,
  Loader2,
  Pencil,
  RefreshCw,
  Save,
  Sparkles,
  Type,
} from "lucide-react";
import { toast } from "sonner";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldLabel, FormSection } from "@/components/admin/admin-form";
import { useI18n } from "@/components/providers/language-provider";
import {
  useAdminAiPlans,
  useUpdateAiPlan,
  type AiPlanItem,
} from "@/hooks/useAiPlans";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

interface AiPlanForm {
  nameVi: string;
  nameEn: string;
  badgeVi: string;
  badgeEn: string;
  pricePerMonth: number;
  totalPrice: number;
  durationMonths: number;
  isActive: boolean;
  sortOrder: number;
}

const EMPTY_FORM: AiPlanForm = {
  nameVi: "",
  nameEn: "",
  badgeVi: "",
  badgeEn: "",
  pricePerMonth: 0,
  totalPrice: 0,
  durationMonths: 1,
  isActive: true,
  sortOrder: 0,
};

export function AiPlansPanel() {
  const { t, locale } = useI18n();
  const {
    data: plans = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useAdminAiPlans();
  const updatePlan = useUpdateAiPlan();

  const [editTarget, setEditTarget] = useState<AiPlanItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<AiPlanForm>(EMPTY_FORM);

  useEffect(() => {
    if (!editTarget) return;
    setForm({
      nameVi: editTarget.nameVi || "",
      nameEn: editTarget.nameEn || "",
      badgeVi: editTarget.badgeVi || "",
      badgeEn: editTarget.badgeEn || "",
      pricePerMonth: Number(editTarget.pricePerMonth) || 0,
      totalPrice: Number(editTarget.totalPrice) || 0,
      durationMonths: Number(editTarget.durationMonths) || 1,
      isActive: Boolean(editTarget.isActive),
      sortOrder: Number(editTarget.sortOrder) || 0,
    });
  }, [editTarget]);

  const stats = useMemo(() => {
    const active = plans.filter((plan) => plan.isActive).length;
    const monthly = plans.find((plan) => plan.code === "monthly");
    return { total: plans.length, active, monthly };
  }, [plans]);

  const handleSave = async () => {
    if (!editTarget) return;

    if (!form.nameVi.trim() || !form.nameEn.trim()) {
      toast.error(t("admin.pricing.ai.toast.failed"));
      return;
    }
    if (form.pricePerMonth <= 0 || form.totalPrice <= 0) {
      toast.error(t("admin.pricing.ai.toast.failed"));
      return;
    }

    try {
      setSaving(true);
      await updatePlan.mutateAsync({
        id: editTarget.id,
        nameVi: form.nameVi.trim(),
        nameEn: form.nameEn.trim(),
        badgeVi: form.badgeVi.trim(),
        badgeEn: form.badgeEn.trim(),
        pricePerMonth: Number(form.pricePerMonth),
        totalPrice: Number(form.totalPrice),
        durationMonths: Number(form.durationMonths) || 1,
        isActive: form.isActive,
        sortOrder: Number(form.sortOrder) || 0,
      });
      toast.success(t("admin.pricing.ai.toast.updated"));
      setEditTarget(null);
    } catch (err: any) {
      toast.error(err?.message || t("admin.pricing.ai.toast.failed"));
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="overflow-hidden">
        <AdminTableSkeleton rows={2} cols={5} />
      </Card>
    );
  }

  if (isError && plans.length === 0) {
    return (
      <AdminErrorState
        title={t("admin.pricing.ai.loadErrorTitle")}
        message={
          (error as Error)?.message ||
          t("admin.pricing.ai.loadErrorDescription")
        }
        onRetry={() => refetch()}
        className="mx-auto max-w-lg"
      />
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 shadow-sm">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="h-4 w-4 text-primary-strong" />
          {t("admin.pricing.ai.summary.total", { count: stats.total })}
        </span>
        <span className="hidden h-4 w-px bg-border sm:block" aria-hidden />
        <span className="text-sm text-muted-foreground">
          {t("admin.pricing.ai.summary.active", { count: stats.active })}
        </span>
        <div className="ml-auto flex items-center gap-2">
          {stats.monthly && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary-strong">
              <BadgeDollarSign className="h-3.5 w-3.5" />
              {t("admin.pricing.ai.summary.monthly", {
                fee: formatCurrency(
                  Number(stats.monthly.pricePerMonth),
                  locale,
                ),
              })}
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={() => refetch()}
            disabled={isFetching || isLoading}
            title={t("admin.common.refresh")}
            aria-label={t("admin.common.refresh")}
          >
            <RefreshCw
              className={cn("h-4 w-4", isFetching && "animate-spin")}
            />
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        {plans.length === 0 ? (
          <AdminEmptyState
            icon={Sparkles}
            title={t("admin.pricing.ai.emptyTitle")}
            description={t("admin.pricing.ai.emptyDescription")}
            className="border-0 bg-transparent shadow-none"
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.pricing.ai.col.plan")}</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    {t("admin.pricing.ai.col.monthlyPrice")}
                  </TableHead>
                  <TableHead className="hidden sm:table-cell">
                    {t("admin.pricing.ai.col.totalPrice")}
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">
                    {t("admin.pricing.ai.col.duration")}
                  </TableHead>
                  <TableHead className="hidden md:table-cell">
                    {t("admin.pricing.ai.col.status")}
                  </TableHead>
                  <TableHead className="text-right">
                    {t("admin.pricing.col.actions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plans.map((plan) => (
                  <TableRow
                    key={plan.id}
                    className="cursor-pointer hover:bg-muted/40"
                    onClick={() => setEditTarget(plan)}
                  >
                    <TableCell>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {locale === "vi" ? plan.nameVi : plan.nameEn}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <span className="inline-flex rounded-full border border-border bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                            {plan.code}
                          </span>
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold md:hidden",
                              plan.isActive
                                ? "bg-success/15 text-success"
                                : "bg-muted text-muted-foreground",
                            )}
                          >
                            {plan.isActive
                              ? t("admin.pricing.ai.status.active")
                              : t("admin.pricing.ai.status.inactive")}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold sm:hidden">
                          {formatCurrency(Number(plan.totalPrice), locale)}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap font-semibold sm:table-cell">
                      {formatCurrency(Number(plan.pricePerMonth), locale)}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap font-semibold sm:table-cell">
                      {formatCurrency(Number(plan.totalPrice), locale)}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground lg:table-cell">
                      {t("admin.pricing.ai.months", {
                        months: plan.durationMonths,
                      })}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                          plan.isActive
                            ? "bg-success/15 text-success"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {plan.isActive
                          ? t("admin.pricing.ai.status.active")
                          : t("admin.pricing.ai.status.inactive")}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div
                        className="flex justify-end"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => setEditTarget(plan)}
                          title={t("admin.pricing.ai.edit")}
                          aria-label={t("admin.pricing.ai.edit")}
                        >
                          <Pencil className="h-4 w-4" />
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

      <Dialog
        open={Boolean(editTarget)}
        onOpenChange={(open) => {
          if (!open && !saving) setEditTarget(null);
        }}
      >
        <DialogContent
          showCloseButton
          closeLabel={t("common.close")}
          className="grid max-h-[92vh] w-full grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-lg"
        >
          <div className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-6 py-5 pr-14">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-strong">
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-bold">
                {t("admin.pricing.ai.dialog.title")}
              </DialogTitle>
              <DialogDescription className="mt-1 truncate text-sm">
                {editTarget
                  ? locale === "vi"
                    ? editTarget.nameVi
                    : editTarget.nameEn
                  : ""}
              </DialogDescription>
            </div>
          </div>

          <div className="space-y-4 overflow-y-auto px-6 py-5">
            <FormSection
              icon={Type}
              title={t("admin.pricing.ai.dialog.content")}
              hint={t("admin.pricing.ai.dialog.contentHint")}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="ai-plan-name-vi">
                    {t("admin.pricing.ai.dialog.nameVi")}
                  </FieldLabel>
                  <Input
                    id="ai-plan-name-vi"
                    value={form.nameVi}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        nameVi: event.target.value,
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="ai-plan-name-en">
                    {t("admin.pricing.ai.dialog.nameEn")}
                  </FieldLabel>
                  <Input
                    id="ai-plan-name-en"
                    value={form.nameEn}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        nameEn: event.target.value,
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="ai-plan-badge-vi">
                    {t("admin.pricing.ai.dialog.badgeVi")}
                  </FieldLabel>
                  <Input
                    id="ai-plan-badge-vi"
                    value={form.badgeVi}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        badgeVi: event.target.value,
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="ai-plan-badge-en">
                    {t("admin.pricing.ai.dialog.badgeEn")}
                  </FieldLabel>
                  <Input
                    id="ai-plan-badge-en"
                    value={form.badgeEn}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        badgeEn: event.target.value,
                      }))
                    }
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {t("admin.pricing.ai.dialog.badgeHint")}
              </p>
            </FormSection>

            <FormSection
              icon={BadgeDollarSign}
              title={t("admin.pricing.ai.dialog.pricing")}
              hint={t("admin.pricing.ai.dialog.pricingHint")}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="ai-plan-price">
                    {t("admin.pricing.ai.dialog.price")}
                  </FieldLabel>
                  <Input
                    id="ai-plan-price"
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.pricePerMonth}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        pricePerMonth: Number(event.target.value) || 0,
                      }))
                    }
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("admin.pricing.ai.dialog.priceHint")}
                  </p>
                </div>
                <div>
                  <FieldLabel htmlFor="ai-plan-total">
                    {t("admin.pricing.ai.dialog.total")}
                  </FieldLabel>
                  <Input
                    id="ai-plan-total"
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.totalPrice}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        totalPrice: Number(event.target.value) || 0,
                      }))
                    }
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("admin.pricing.ai.dialog.totalHint")}
                  </p>
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="ai-plan-months">
                  {t("admin.pricing.ai.dialog.months")}
                </FieldLabel>
                <Input
                  id="ai-plan-months"
                  type="number"
                  min={1}
                  step="1"
                  value={form.durationMonths}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      durationMonths: Number(event.target.value) || 1,
                    }))
                  }
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("admin.pricing.ai.dialog.monthsHint")}
                </p>
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/30 px-3 py-2.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("admin.pricing.ai.dialog.preview")}
                </p>
                <p className="mt-0.5 text-sm font-bold">
                  {t("admin.pricing.ai.dialog.previewText", {
                    total: formatCurrency(Number(form.totalPrice), locale),
                    months: form.durationMonths,
                    perMonth: formatCurrency(
                      Number(form.pricePerMonth),
                      locale,
                    ),
                  })}
                </p>
              </div>
            </FormSection>

            <FormSection
              icon={Eye}
              title={t("admin.pricing.ai.dialog.status")}
              hint={t("admin.pricing.ai.dialog.statusHint")}
            >
              <div className="grid grid-cols-2 gap-2">
                {[
                  {
                    value: true,
                    label: t("admin.pricing.ai.status.active"),
                  },
                  {
                    value: false,
                    label: t("admin.pricing.ai.status.inactive"),
                  },
                ].map((option) => (
                  <button
                    key={String(option.value)}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        isActive: option.value,
                      }))
                    }
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors",
                      form.isActive === option.value
                        ? "border-primary bg-primary/15 text-primary-strong"
                        : "border-border bg-card text-muted-foreground hover:bg-muted/50",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <div>
                <FieldLabel htmlFor="ai-plan-sort">
                  {t("admin.pricing.ai.dialog.sort")}
                </FieldLabel>
                <Input
                  id="ai-plan-sort"
                  type="number"
                  min={0}
                  step="1"
                  value={form.sortOrder}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      sortOrder: Number(event.target.value) || 0,
                    }))
                  }
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("admin.pricing.ai.dialog.sortHint")}
                </p>
              </div>
            </FormSection>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-border/70 bg-muted/30 px-6 py-4 sm:flex-row sm:items-center sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditTarget(null)}
              disabled={saving}
            >
              {t("admin.common.cancel")}
            </Button>
            <Button type="button" onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("admin.pricing.ai.dialog.saving")}
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {t("admin.pricing.ai.dialog.save")}
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
