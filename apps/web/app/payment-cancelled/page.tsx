"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, LifeBuoy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusView } from "@/components/site/status-view";
import { useI18n } from "@/components/providers/language-provider";
import type { TranslationKey } from "@/lib/i18n";

function PaymentCancelledContent() {
  const { t } = useI18n();
  const searchParams = useSearchParams();

  const reason =
    searchParams.get("reason") ??
    (searchParams.get("failed") ? "failed" : "cancelled");
  const isCancelled = reason === "cancelled";

  const descriptionKey: TranslationKey =
    reason === "declined"
      ? "paymentResult.declined.desc"
      : reason === "invalid"
        ? "paymentResult.invalid.desc"
        : reason === "not_found"
          ? "paymentResult.notFound.desc"
          : isCancelled
            ? "paymentResult.cancelled.desc"
            : "paymentResult.failed.desc";

  return (
    <StatusView
      eyebrow={
        isCancelled
          ? t("paymentResult.cancelled.eyebrow")
          : t("paymentResult.failed.eyebrow")
      }
      title={
        isCancelled
          ? t("paymentResult.cancelled.title")
          : t("paymentResult.failed.title")
      }
      description={t(descriptionKey)}
      actions={
        <>
          <Button asChild className="h-11">
            <Link href="/">
              <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
              {t("common.backHome")}
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-11">
            <Link href="/workouts">{t("status.notFound.browse")}</Link>
          </Button>
        </>
      }
    >
      <div className="mt-6">
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <LifeBuoy className="h-4 w-4" aria-hidden="true" />
          {t("paymentResult.help")}
        </Link>
      </div>
    </StatusView>
  );
}

export default function PaymentCancelledPage() {
  return (
    <Suspense fallback={null}>
      <PaymentCancelledContent />
    </Suspense>
  );
}
