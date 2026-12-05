"use client";

import { useState, type KeyboardEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertCircle, Check, Loader2 } from "lucide-react";
import { useCreatePaypalOrder } from "@/hooks/usePaypal";
import { useAiPlans } from "@/hooks/useAiPlans";
import { useEnroll } from "@/hooks/useEnrollments";
import { useI18n } from "@/components/providers/language-provider";
import { formatCurrency } from "@/lib/format";
import { AI_MONTHLY_PRICE } from "@/lib/pricing";
import type { Workout } from "@/app/workouts/page";

interface PricingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  program: Workout;
  onSuccess?: () => void;
}

type PurchaseOption = "program" | "ai";

export function PricingModal({
  open,
  onOpenChange,
  program,
  onSuccess,
}: PricingModalProps) {
  const { t, locale } = useI18n();
  const enroll = useEnroll();
  const createOrder = useCreatePaypalOrder();
  const { data: aiPlans } = useAiPlans();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedOption, setSelectedOption] =
    useState<PurchaseOption>("program");

  // API trả giá dạng chuỗi (numeric column) → ép về number trước khi tính toán
  const totalDays = Number(program.totalDays) || 30;
  const price = Number(program.price) || 0;
  // Ưu tiên phí AI của chương trình, rồi giá gói monthly trong DB, cuối cùng là fallback.
  const monthlyPlan = aiPlans?.find((plan) => plan.code === "monthly");
  const aiFee =
    Number(program.aiMonitoringFee) ||
    Number(monthlyPlan?.totalPrice) ||
    AI_MONTHLY_PRICE;

  const selectOption = (option: PurchaseOption) => {
    setSelectedOption(option);
    setError(null);
  };

  const handleOptionKeyDown =
    (option: PurchaseOption) => (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectOption(option);
      }
    };

  const handlePurchase = async () => {
    setLoading(true);
    setError(null);

    try {
      // Chương trình miễn phí: ghi danh trực tiếp, không qua PayPal
      if (selectedOption === "program" && price <= 0) {
        await enroll.mutateAsync(program.id);
        onOpenChange(false);
        onSuccess?.();
        return;
      }

      // Server đọc giá chương trình + phí AI từ DB, không nhận amount từ client.
      const data = await createOrder.mutateAsync({
        paymentType:
          selectedOption === "ai" ? "ai_monitoring" : "course",
        courseId: program.id,
      });

      const approvalUrl =
        data?.approveUrl ||
        data?.approvalUrl ||
        data?.href ||
        data?.links?.find((link) => link.rel === "approve")?.href;

      if (!approvalUrl) {
        throw new Error(t("pricing.noApproval"));
      }

      // Rời trang sang PayPal; BE sẽ capture và tự tạo enrollment
      window.location.href = approvalUrl;
    } catch (err: any) {
      console.error("[Pricing Modal]", err);
      setError(err?.message || t("pricing.purchaseError"));
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" closeLabel={t("common.close")}>
        <DialogHeader>
          <DialogTitle>
            {t("pricing.title", { name: program.name })}
          </DialogTitle>
          <DialogDescription>{t("pricing.description")}</DialogDescription>
        </DialogHeader>

        <div
          className="space-y-4 py-4"
          role="radiogroup"
          aria-label={t("pricing.description")}
        >
          {/* Program Access Option */}
          <div
            role="radio"
            aria-checked={selectedOption === "program"}
            tabIndex={0}
            onClick={() => selectOption("program")}
            onKeyDown={handleOptionKeyDown("program")}
            className={`cursor-pointer rounded-lg border-2 p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              selectedOption === "program"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            }`}
          >
            <div className="mb-2 flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold">{t("pricing.program.title")}</h3>
                <p className="text-sm text-muted-foreground">
                  {t("pricing.program.desc", { days: totalDays })}
                </p>
              </div>
              {selectedOption === "program" && (
                <Check className="h-5 w-5 shrink-0 text-primary-strong" />
              )}
            </div>
            <div className="mt-3">
              {price > 0 ? (
                <div className="text-2xl font-bold">
                  {formatCurrency(price, locale)}
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    {t("pricing.oneTime")}
                  </span>
                </div>
              ) : (
                <div className="text-2xl font-bold text-primary-strong">
                  {t("pricing.free")}
                </div>
              )}
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-primary-strong" />
                {t("pricing.program.feature1", { days: totalDays })}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-primary-strong" />
                {t("pricing.program.feature2")}
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-primary-strong" />
                {t("pricing.program.feature3")}
              </li>
            </ul>
          </div>

          {/* AI Monitoring Option */}
          <div
            role="radio"
            aria-checked={selectedOption === "ai"}
            tabIndex={0}
            onClick={() => selectOption("ai")}
            onKeyDown={handleOptionKeyDown("ai")}
            className={`cursor-pointer rounded-lg border-2 p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              selectedOption === "ai"
                ? "border-accent bg-accent/5"
                : "border-border hover:border-accent/50"
            }`}
          >
            <div className="mb-2 flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold">{t("pricing.ai.title")}</h3>
                <p className="text-sm text-muted-foreground">
                  {t("pricing.ai.desc")}
                </p>
              </div>
              {selectedOption === "ai" && (
                <Check className="h-5 w-5 shrink-0 text-accent" />
              )}
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold">
                {formatCurrency(price + aiFee, locale)}
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  {t("pricing.oneTime")}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("pricing.aiIncluded")}
              </p>
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              {(
                [
                  "pricing.ai.feature1",
                  "pricing.ai.feature2",
                  "pricing.ai.feature3",
                  "pricing.ai.feature4",
                  "pricing.ai.feature5",
                ] as const
              ).map((key) => (
                <li key={key} className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-accent" />
                  {t(key, { days: totalDays })}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
            className="flex-1"
          >
            {t("pricing.cancel")}
          </Button>
          <Button
            onClick={handlePurchase}
            disabled={loading}
            className="flex-1"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t("pricing.processing")}
              </>
            ) : (
              t("pricing.continue")
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
