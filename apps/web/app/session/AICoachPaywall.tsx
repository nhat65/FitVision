"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/layout/header";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, CheckCircle2, Zap, Clock, Sparkles } from "lucide-react";
import { useStartAiTrial, useCreatePaypalOrder } from "@/hooks/usePaypal";
import { useAiPlans } from "@/hooks/useAiPlans";
import { useI18n } from "@/components/providers/language-provider";
import { formatCurrency } from "@/lib/format";
import type { TranslationKey } from "@/lib/i18n";
import {
  AI_MONTHLY_PRICE,
  AI_QUARTERLY_MONTHLY_PRICE,
  AI_QUARTERLY_MONTHS,
  AI_QUARTERLY_TOTAL_PRICE,
} from "@/lib/pricing";

interface Plan {
  id: string;
  name: string;
  /** Giá quy đổi mỗi tháng, dùng để so sánh giữa các gói. */
  price: number;
  /** Số tiền thực thu tại PayPal. */
  totalPrice: number;
  /** Số tháng AI được kích hoạt sau khi thanh toán. */
  months: number;
  currency: string;
  periodLabel: string;
  chargeLabel?: string;
  badge?: string;
  description: string;
  isTrial?: boolean;
}

interface AICoachPaywallProps {
  workoutId?: string;
  currentDay?: number;
  dayOfWeek?: string;
  onTrainWithoutAI: () => void;
}

export enum PaymentType {
  AI_MONITORING = "ai_monitoring",
  COURSE = "course",
  SUBSCRIPTION = "subscription",
  OTHER = "other",
}

/** Ngày hết hạn tương ứng số tháng đã mua (gửi kèm order PayPal). */
function endDateAfterMonths(months: number) {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return date.toISOString();
}

const FEATURES: { icon: typeof Zap; textKey: TranslationKey }[] = [
  { icon: Zap, textKey: "paywall.feature.pose" },
  { icon: CheckCircle2, textKey: "paywall.feature.counting" },
  { icon: Clock, textKey: "paywall.feature.rest" },
];

const PAYPAL_STYLE = { background: "#0070ba", color: "#fff" }; // ui-audit-ignore — màu thương hiệu PayPal bắt buộc

function PayPalButton({ plan }: { plan: Plan }) {
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const startTrial = useStartAiTrial();
  const createOrder = useCreatePaypalOrder();
  const loading = startTrial.isPending || createOrder.isPending;

  const handlePay = async () => {
    setError(null);

    try {
      if (plan.isTrial) {
        // BE kích hoạt trial ngay, không trả approveUrl → reload để check lại quyền
        await startTrial.mutateAsync();
        window.location.reload();
        return;
      }

      const data = await createOrder.mutateAsync({
        amount: plan.totalPrice,
        currency: plan.currency,
        paymentType: PaymentType.AI_MONITORING,
        endDate:
          plan.months > 1 ? endDateAfterMonths(plan.months) : undefined,
      });

      const approvalUrl =
        data?.approveUrl ||
        data?.approvalUrl ||
        data?.href ||
        data?.links?.find((l) => l.rel === "approve")?.href;

      if (!approvalUrl) {
        throw new Error(t("paywall.noApproval"));
      }

      window.location.href = approvalUrl;
    } catch (err: any) {
      console.error("[PayPal Button]", err);
      setError(err?.message || t("paywall.paymentFailed"));
    }
  };

  return (
    <div className="space-y-2">
      <button
        onClick={handlePay}
        disabled={loading}
        className="w-full h-12 rounded-xl font-bold text-base flex items-center justify-center gap-2 transition-opacity disabled:opacity-70"
        style={PAYPAL_STYLE}
      >
        {loading ? (
          <>
            <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
            {t("paywall.redirecting")}
          </>
        ) : (
          <>
            {plan.isTrial
              ? t("paywall.startTrial")
              : t("paywall.payWithPaypal")}
            {!plan.isTrial && (
              <img
                src="https://www.paypalobjects.com/webstatic/mktg/Logo/pp-logo-100px.png"
                alt="PayPal"
                className="h-5 inline-block"
              />
            )}
          </>
        )}
      </button>

      {error && <p className="text-xs text-center text-destructive">{error}</p>}
    </div>
  );
}

export function AICoachPaywall({
  workoutId,
  currentDay,
  dayOfWeek,
  onTrainWithoutAI,
}: AICoachPaywallProps) {
  const { t, locale } = useI18n();
  const { data: aiPlans } = useAiPlans();
  const [selectedId, setSelectedId] = useState("monthly");

  // Fallback dùng khi API chưa trả về hoặc mất mạng; giá thật nằm trong DB.
  const plans = useMemo<Plan[]>(() => {
    const trial: Plan = {
      id: "trial",
      name: t("paywall.plan.trial"),
      price: 0,
      totalPrice: 0,
      months: 0,
      currency: "USD",
      periodLabel: t("paywall.plan.trialPeriod"),
      description: t("paywall.plan.trialDesc"),
      isTrial: true,
    };

    const paidDescription = (months: number) =>
      t(
        months === 1
          ? "paywall.plan.paidDescOne"
          : "paywall.plan.paidDescMany",
        { months },
      );

    const fallbackPaid: Plan[] = [
      {
        id: "monthly",
        name: t("paywall.plan.monthly"),
        price: AI_MONTHLY_PRICE,
        totalPrice: AI_MONTHLY_PRICE,
        months: 1,
        currency: "USD",
        periodLabel: t("paywall.plan.monthlyPeriod"),
        description: paidDescription(1),
      },
      {
        id: "quarterly",
        name: t("paywall.plan.quarterly"),
        price: AI_QUARTERLY_MONTHLY_PRICE,
        totalPrice: AI_QUARTERLY_TOTAL_PRICE,
        months: AI_QUARTERLY_MONTHS,
        currency: "USD",
        periodLabel: t("paywall.plan.monthlyPeriod"),
        chargeLabel: t("paywall.plan.monthsCharge", {
          months: AI_QUARTERLY_MONTHS,
        }),
        badge: t("paywall.plan.quarterlyBadge"),
        description: paidDescription(AI_QUARTERLY_MONTHS),
      },
    ];

    if (!aiPlans?.length) {
      return [trial, ...fallbackPaid];
    }

    const paid = aiPlans.map<Plan>((plan) => ({
      id: plan.code,
      name: locale === "vi" ? plan.nameVi : plan.nameEn,
      price: Number(plan.pricePerMonth),
      totalPrice: Number(plan.totalPrice),
      months: plan.durationMonths,
      currency: "USD",
      periodLabel: t("paywall.plan.monthlyPeriod"),
      chargeLabel:
        plan.durationMonths > 1
          ? t("paywall.plan.monthsCharge", {
              months: plan.durationMonths,
            })
          : undefined,
      badge: (locale === "vi" ? plan.badgeVi : plan.badgeEn) || undefined,
      description: paidDescription(plan.durationMonths),
    }));

    return [trial, ...paid];
  }, [aiPlans, locale, t]);

  const selected =
    plans.find((plan) => plan.id === selectedId) ??
    plans.find((plan) => !plan.isTrial) ??
    plans[0];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 pt-24 pb-16">
        <div className="mx-auto max-w-4xl px-6 lg:px-8">
          <Link
            href={workoutId ? `/workouts/${workoutId}` : "/workouts"}
            className="flex items-center gap-2 text-primary-strong hover:text-primary-strong/80 mb-10 w-fit"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("paywall.back")}
          </Link>

          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 bg-accent/10 border border-accent/30 text-accent text-sm font-medium px-4 py-1.5 rounded-full mb-4">
              <Sparkles className="w-4 h-4" />
              {t("paywall.badge")}
            </div>
            <h1 className="text-4xl font-black mb-3">
              {t("paywall.title1")}{" "}
              <span className="text-primary-strong">
                {t("paywall.title2")}
              </span>
            </h1>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              {t("paywall.description")}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
            {/* Left Column */}
            <div className="lg:col-span-3 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FEATURES.map(({ icon: Icon, textKey }) => (
                  <div
                    key={textKey}
                    className="flex items-center gap-3 bg-card border border-border rounded-xl px-4 py-3"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-primary-strong" />
                    </div>
                    <span className="text-sm font-medium">{t(textKey)}</span>
                  </div>
                ))}
              </div>

              {/* Plan Selector */}
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  {t("paywall.choosePlan")}
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {plans.map((plan) => {
                    const isSelected = selected.id === plan.id;
                    return (
                      <button
                        key={plan.id}
                        onClick={() => setSelectedId(plan.id)}
                        className={`relative rounded-2xl border-2 p-4 text-left transition-colors ${
                          isSelected
                            ? "border-primary bg-primary/5"
                            : "border-border bg-card hover:border-primary/40"
                        }`}
                      >
                        {plan.badge && (
                          <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap">
                            {plan.badge}
                          </span>
                        )}
                        <p className="text-xs text-muted-foreground font-medium mb-1">
                          {plan.name}
                        </p>
                        <p className="text-2xl font-black">
                          {plan.isTrial
                            ? t("paywall.free")
                            : formatCurrency(plan.price, locale)}
                        </p>
                        {!plan.isTrial && (
                          <p className="text-xs text-muted-foreground">
                            {plan.periodLabel}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground mt-2 leading-snug">
                          {plan.description}
                        </p>
                        {isSelected && (
                          <div className="absolute top-3 right-3 w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                            <div className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={onTrainWithoutAI}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors py-2"
              >
                {t("paywall.continueWithoutAI")}
              </button>
            </div>

            {/* Right Column - Payment */}
            <div className="lg:col-span-2">
              <Card className="border-2 border-border sticky top-28">
                <CardContent className="pt-6 space-y-5">
                  <div className="bg-secondary rounded-xl p-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{selected.name}</span>
                      {selected.badge && (
                        <span className="text-xs font-bold bg-primary/20 text-primary-strong px-2 py-0.5 rounded-full">
                          {selected.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-2xl font-black">
                      {selected.isTrial
                        ? t("paywall.free")
                        : formatCurrency(selected.totalPrice, locale)}
                      {!selected.isTrial && (
                        <span className="text-sm font-normal text-muted-foreground ml-1">
                          {selected.chargeLabel ?? selected.periodLabel}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selected.description}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {FEATURES.map(({ textKey }) => (
                      <div
                        key={textKey}
                        className="flex items-center gap-2 text-sm"
                      >
                        <CheckCircle2 className="w-4 h-4 text-primary-strong shrink-0" />
                        <span>{t(textKey)}</span>
                      </div>
                    ))}
                  </div>

                  <hr className="border-border" />

                  <PayPalButton plan={selected} />

                  <p className="text-xs text-center text-muted-foreground">
                    {t("paywall.secure")}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
