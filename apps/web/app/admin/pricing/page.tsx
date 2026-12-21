"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BadgeDollarSign,
  CircleDollarSign,
  Crown,
  Info,
  Loader2,
  Pencil,
  RefreshCw,
  Save,
  Search,
  Sparkles,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldLabel, FormSection } from "@/components/admin/admin-form";
import { useI18n } from "@/components/providers/language-provider";
import {
  useAiPlans,
  type AiPlanItem,
} from "@/hooks/useAiPlans";
import {
  useProgramPricings,
  useUpdateProgramPricing,
  type ProgramPricingItem,
} from "@/hooks/usePricing";
import { formatCurrency, formatNumber } from "@/lib/format";
import {
  AI_MONTHLY_PRICE,
  DEFAULT_PREMIUM_PROGRAM_PRICE,
} from "@/lib/pricing";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@/lib/i18n";
import { AiPlansPanel } from "./ai-plans-panel";

const DIFFICULTY_KEYS: Record<string, TranslationKey> = {
  beginner: "admin.level.beginner",
  intermediate: "admin.level.intermediate",
  advanced: "admin.level.advanced",
};

const DIFFICULTY_CLASS: Record<string, string> = {
  beginner: "border-success/30 bg-success/15 text-success",
  intermediate: "border-warning/30 bg-warning/15 text-warning",
  advanced: "border-destructive/30 bg-destructive/10 text-destructive",
};

const SORT_OPTIONS = [
  { value: "name", key: "admin.pricing.sort.name" },
  { value: "priceAsc", key: "admin.pricing.sort.priceAsc" },
  { value: "priceDesc", key: "admin.pricing.sort.priceDesc" },
] as const;

type SortOption = (typeof SORT_OPTIONS)[number]["value"];

const LEGACY_AI_FEE = "__current__";

export default function AdminPricingPage() {
  const { t, locale } = useI18n();
  const {
    data: pricings = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useProgramPricings();
  const updatePricing = useUpdateProgramPricing();
  const { data: aiPlans = [], isLoading: aiPlansLoading } = useAiPlans();

  const [tab, setTab] = useState<"programs" | "ai">("programs");
  const [search, setSearch] = useState("");
  const [tier, setTier] = useState("all");
  const [sort, setSort] = useState<SortOption>("name");
  const [editTarget, setEditTarget] = useState<ProgramPricingItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    isPremium: false,
    price: 0,
    aiMonitoringFee: AI_MONTHLY_PRICE,
  });

  useEffect(() => {
    if (!editTarget) return;
    setForm({
      isPremium: Boolean(editTarget.isPremium),
      price: Number(editTarget.price) || 0,
      aiMonitoringFee: Number(editTarget.aiMonitoringFee) || 0,
    });
  }, [editTarget]);

  const activeAiPlans = useMemo(
    () => aiPlans.filter((plan) => plan.isActive),
    [aiPlans],
  );

  const selectedAiPlan = useMemo(
    () =>
      activeAiPlans.find(
        (plan) =>
          Number(plan.pricePerMonth) === Number(form.aiMonitoringFee),
      ) ?? null,
    [activeAiPlans, form.aiMonitoringFee],
  );

  const hasLegacyAiFee =
    !selectedAiPlan && Number(form.aiMonitoringFee) > 0;

  const aiFeeSelectValue = selectedAiPlan
    ? selectedAiPlan.id
    : hasLegacyAiFee
      ? LEGACY_AI_FEE
      : "";

  const formatAiPlanOption = (plan: AiPlanItem) => {
    const name = locale === "vi" ? plan.nameVi : plan.nameEn;
    const fee = formatCurrency(Number(plan.pricePerMonth), locale);
    if (Number(plan.durationMonths) > 1) {
      return t("admin.pricing.dialog.aiFeePlanOptionMulti", {
        name,
        fee,
        months: plan.durationMonths,
      });
    }
    return t("admin.pricing.dialog.aiFeePlanOption", { name, fee });
  };

  const handleAiPlanChange = (planId: string) => {
    const plan = activeAiPlans.find((item) => item.id === planId);
    if (!plan) return;
    setForm((prev) => ({
      ...prev,
      aiMonitoringFee: Number(plan.pricePerMonth) || 0,
    }));
  };

  const stats = useMemo(() => {
    const premium = pricings.filter((item) => item.isPremium).length;
    const free = pricings.length - premium;
    const avgAiFee = pricings.length
      ? pricings.reduce(
          (sum, item) => sum + (Number(item.aiMonitoringFee) || 0),
          0,
        ) / pricings.length
      : 0;
    return { total: pricings.length, premium, free, avgAiFee };
  }, [pricings]);

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();
    const result = pricings.filter((item) => {
      const matchesSearch =
        !term ||
        (item.name || "").toLowerCase().includes(term) ||
        (item.difficulty || "").toLowerCase().includes(term);
      const matchesTier =
        tier === "all" ||
        (tier === "premium" ? item.isPremium : !item.isPremium);
      return matchesSearch && matchesTier;
    });

    return [...result].sort((a, b) => {
      if (sort === "priceAsc") return Number(a.price) - Number(b.price);
      if (sort === "priceDesc") return Number(b.price) - Number(a.price);
      return (a.name || "").localeCompare(b.name || "", locale);
    });
  }, [pricings, search, tier, sort, locale]);

  const hasActiveFilters = Boolean(search) || tier !== "all";

  const clearFilters = () => {
    setSearch("");
    setTier("all");
    setSort("name");
  };

  const handleSave = async () => {
    if (!editTarget) return;
    if (!selectedAiPlan && !hasLegacyAiFee) {
      toast.error(t("admin.pricing.dialog.aiFeeRequired"));
      return;
    }
    try {
      setSaving(true);
      await updatePricing.mutateAsync({
        id: editTarget.id,
        isPremium: form.isPremium,
        price: form.isPremium ? Number(form.price) || 0 : 0,
        aiMonitoringFee: Number(form.aiMonitoringFee) || 0,
      });
      toast.success(t("admin.pricing.toast.updated"));
      setEditTarget(null);
    } catch (err: any) {
      toast.error(err?.message || t("admin.pricing.toast.failed"));
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <AdminPageHeader
      title={t("admin.pricing.title")}
      description={t("admin.pricing.subtitle")}
      actions={
        tab === "programs" ? (
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching || isLoading}
          >
            <RefreshCw
              className={cn("mr-2 h-4 w-4", isFetching && "animate-spin")}
            />
            {t("admin.common.refresh")}
          </Button>
        ) : null
      }
    />
  );

  const tabs = (
    <div className="mb-4 flex w-full rounded-xl border border-border bg-muted/40 p-1 sm:inline-flex sm:w-auto">
      {[
        { value: "programs", label: t("admin.pricing.tab.programs") },
        { value: "ai", label: t("admin.pricing.tab.ai") },
      ].map((item) => (
        <button
          key={item.value}
          type="button"
          onClick={() => setTab(item.value as "programs" | "ai")}
          className={cn(
            "flex-1 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors sm:flex-none",
            tab === item.value
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );

  if (tab === "ai") {
    return (
      <div>
        {header}
        {tabs}
        <AiPlansPanel />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div>
        {header}
        {tabs}
        <div className="mb-4 h-[46px] animate-pulse rounded-2xl bg-muted/40" />
        <Card className="overflow-hidden">
          <AdminTableSkeleton rows={6} cols={5} />
        </Card>
      </div>
    );
  }

  if (isError && pricings.length === 0) {
    return (
      <div>
        {header}
        {tabs}
        <AdminErrorState
          title={t("admin.pricing.loadErrorTitle")}
          message={
            (error as Error)?.message ||
            t("admin.pricing.loadErrorDescription")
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
      {tabs}

      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 shadow-sm">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <BadgeDollarSign className="h-4 w-4 text-primary-strong" />
          {t("admin.pricing.summary.total", { count: stats.total })}
        </span>
        <span className="hidden h-4 w-px bg-border sm:block" aria-hidden />
        <span className="text-sm text-muted-foreground">
          {t("admin.pricing.summary.meta", {
            premium: stats.premium,
            free: stats.free,
          })}
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary-strong">
          <Sparkles className="h-3.5 w-3.5" />
          {t("admin.pricing.summary.aiFee", {
            fee: formatCurrency(stats.avgAiFee, locale),
          })}
        </span>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border/60 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("admin.pricing.searchPlaceholder")}
                className="pl-9"
                aria-label={t("admin.common.search")}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <AdminFilterPanel
                activeCount={tier !== "all" ? 1 : 0}
                onClear={clearFilters}
              >
                <Select value={tier} onValueChange={setTier}>
                  <SelectTrigger
                    className="w-full sm:w-[180px]"
                    aria-label={t("admin.pricing.filterTier")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {t("admin.pricing.filterTier")}:{" "}
                      {t("admin.common.all")}
                    </SelectItem>
                    <SelectItem value="free">
                      {t("admin.pricing.tier.free")}
                    </SelectItem>
                    <SelectItem value="premium">
                      {t("admin.pricing.tier.premium")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </AdminFilterPanel>

              <Select
                value={sort}
                onValueChange={(value) => setSort(value as SortOption)}
              >
                <SelectTrigger
                  className="w-full sm:w-[170px]"
                  aria-label={t("admin.pricing.sortBy")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((option) => (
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
            {filtered.length === 0
              ? t("admin.common.emptyDescription")
              : t("admin.common.showing", {
                  from: 1,
                  to: filtered.length,
                  total: pricings.length,
                })}
          </p>
        </div>

        {filtered.length === 0 ? (
          <AdminEmptyState
            icon={Wallet}
            title={
              hasActiveFilters
                ? t("admin.common.emptyTitle")
                : t("admin.pricing.emptyTitle")
            }
            description={
              hasActiveFilters
                ? t("admin.common.emptyDescription")
                : t("admin.pricing.emptyDescription")
            }
            className="border-0 bg-transparent shadow-none"
            action={
              hasActiveFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  {t("admin.common.clearFilters")}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.pricing.col.program")}</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    {t("admin.pricing.col.tier")}
                  </TableHead>
                  <TableHead className="hidden sm:table-cell">
                    {t("admin.pricing.col.priceUsd")}
                  </TableHead>
                  <TableHead className="hidden sm:table-cell">
                    {t("admin.pricing.col.aiFeeUsd")}
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">
                    {t("admin.pricing.col.duration")}
                  </TableHead>
                  <TableHead className="text-right">
                    {t("admin.pricing.col.actions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow
                    key={item.id}
                    className="cursor-pointer"
                    onClick={() => setEditTarget(item)}
                  >
                    <TableCell>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{item.name}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <span
                            className={cn(
                              "inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold",
                              DIFFICULTY_CLASS[item.difficulty] ??
                                "border-border bg-muted text-muted-foreground",
                            )}
                          >
                            {DIFFICULTY_KEYS[item.difficulty]
                              ? t(DIFFICULTY_KEYS[item.difficulty])
                              : item.difficulty || "—"}
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold sm:hidden",
                              item.isPremium
                                ? "bg-primary/20 text-primary-strong"
                                : "bg-success/15 text-success",
                            )}
                          >
                            {item.isPremium && <Crown className="h-3 w-3" />}
                            {item.isPremium
                              ? t("admin.pricing.tier.premium")
                              : t("admin.pricing.tier.free")}
                          </span>
                        </div>
                        {item.isPremium && (
                          <p className="mt-1 text-sm font-semibold sm:hidden">
                            {formatCurrency(Number(item.price), locale)}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {item.isPremium ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/20 px-2.5 py-1 text-xs font-semibold text-primary-strong">
                          <Crown className="h-3.5 w-3.5" />
                          {t("admin.pricing.tier.premium")}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success">
                          {t("admin.pricing.tier.free")}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap font-semibold sm:table-cell">
                      {item.isPremium
                        ? formatNumber(Number(item.price), locale)
                        : "—"}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground sm:table-cell">
                      {formatNumber(Number(item.aiMonitoringFee), locale)}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground lg:table-cell">
                      {item.totalDays
                        ? t("admin.pricing.duration.days", {
                            days: item.totalDays,
                          })
                        : "—"}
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
                          onClick={() => setEditTarget(item)}
                          title={t("admin.pricing.edit")}
                          aria-label={t("admin.pricing.edit")}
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

      <Card className="mt-6 border-primary/20 bg-primary/5 p-5">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-primary-strong" />
          <h2 className="text-sm font-semibold">
            {t("admin.pricing.guidelines.title")}
          </h2>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {(
            [
              {
                icon: CircleDollarSign,
                title: t("admin.pricing.guidelines.free.title"),
                desc: t("admin.pricing.guidelines.free.desc"),
              },
              {
                icon: Crown,
                title: t("admin.pricing.guidelines.premium.title"),
                desc: t("admin.pricing.guidelines.premium.desc"),
              },
              {
                icon: Sparkles,
                title: t("admin.pricing.guidelines.ai.title"),
                desc: t("admin.pricing.guidelines.ai.desc"),
              },
            ] as const
          ).map((rule) => (
            <div key={rule.title} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background text-primary-strong">
                <rule.icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold">{rule.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {rule.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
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
              <BadgeDollarSign className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-bold">
                {t("admin.pricing.dialog.title")}
              </DialogTitle>
              <DialogDescription className="mt-1 truncate text-sm">
                {editTarget?.name}
              </DialogDescription>
            </div>
          </div>

          <div className="space-y-4 overflow-y-auto px-6 py-5">
            <FormSection
              icon={Crown}
              title={t("admin.pricing.dialog.tier")}
              hint={t("admin.pricing.dialog.tierHint")}
            >
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: false, label: t("admin.pricing.tier.free") },
                  { value: true, label: t("admin.pricing.tier.premium") },
                ].map((option) => (
                  <button
                    key={String(option.value)}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        isPremium: option.value,
                        price:
                          option.value && prev.price <= 0
                            ? DEFAULT_PREMIUM_PROGRAM_PRICE
                            : prev.price,
                      }))
                    }
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors",
                      form.isPremium === option.value
                        ? "border-primary bg-primary/15 text-primary-strong"
                        : "border-border bg-card text-muted-foreground hover:bg-muted/50",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <div>
                <FieldLabel htmlFor="pricing-price">
                  {t("admin.pricing.dialog.price")}
                </FieldLabel>
                <Input
                  id="pricing-price"
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.price}
                  disabled={!form.isPremium}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      price: Number(event.target.value) || 0,
                    }))
                  }
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("admin.pricing.dialog.priceHint")}
                </p>
              </div>

              <div>
                <FieldLabel htmlFor="pricing-ai-fee">
                  {t("admin.pricing.dialog.aiFee")}
                </FieldLabel>
                <Select
                  value={aiFeeSelectValue}
                  onValueChange={handleAiPlanChange}
                  disabled={aiPlansLoading || activeAiPlans.length === 0}
                >
                  <SelectTrigger id="pricing-ai-fee" className="w-full">
                    <SelectValue
                      placeholder={
                        aiPlansLoading
                          ? t("admin.pricing.dialog.aiFeeLoading")
                          : t("admin.pricing.dialog.aiFeePlaceholder")
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {activeAiPlans.map((plan) => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {formatAiPlanOption(plan)}
                      </SelectItem>
                    ))}
                    {hasLegacyAiFee && (
                      <SelectItem value={LEGACY_AI_FEE}>
                        {t("admin.pricing.dialog.aiFeeCurrent", {
                          fee: formatCurrency(
                            Number(form.aiMonitoringFee),
                            locale,
                          ),
                        })}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("admin.pricing.dialog.aiFeeHint")}
                </p>
                {!aiPlansLoading && activeAiPlans.length === 0 && (
                  <p className="mt-1 text-xs text-destructive">
                    {t("admin.pricing.dialog.aiFeeNoPlans")}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-border/70 bg-muted/30 px-3 py-2.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("admin.pricing.dialog.preview")}
                </p>
                <p className="mt-0.5 text-sm font-bold">
                  {form.isPremium
                    ? formatCurrency(Number(form.price), locale)
                    : t("admin.pricing.dialog.previewFree")}
                  <span className="ml-1 text-xs font-medium text-muted-foreground">
                    {t("admin.pricing.dialog.previewAi", {
                      fee: formatCurrency(Number(form.aiMonitoringFee), locale),
                    })}
                  </span>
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
                  {t("admin.pricing.dialog.saving")}
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {t("admin.pricing.dialog.save")}
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
