"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/language-provider";

export function CTASection() {
  const { t } = useI18n();

  return (
    <section className="border-t border-border/70">
      <div className="shell-container py-12 sm:py-16">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-bold uppercase leading-tight tracking-tight text-balance sm:text-4xl">
              {t("landing.cta.title")}
            </h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">
              {t("landing.cta.description")}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button size="lg" className="h-12 px-7 text-base" asChild>
              <Link href="/session">
                {t("landing.cta.primary")}
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="h-12 px-7 text-base"
              asChild
            >
              <Link href="/workouts">{t("landing.cta.secondary")}</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
