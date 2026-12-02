"use client";

import Link from "next/link";
import { ArrowLeft, LifeBuoy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusView } from "@/components/site/status-view";
import { useI18n } from "@/components/providers/language-provider";

export function NotFoundView() {
  const { t } = useI18n();

  return (
    <StatusView
      eyebrow={t("status.notFound.eyebrow")}
      title={t("status.notFound.title")}
      description={t("status.notFound.desc")}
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
          {t("status.notFound.help")}
        </Link>
      </div>
    </StatusView>
  );
}
