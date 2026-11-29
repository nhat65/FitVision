"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/language-provider";
import { usePrograms } from "@/hooks/usePrograms";
import { SessionPreview } from "@/components/landing/session-preview";

function mostCommon(values: number[]) {
  if (!values.length) return null;
  const counts = new Map<number, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

export function HeroSection() {
  const { t } = useI18n();
  const { data: programs, isLoading } = usePrograms();

  const list = programs ?? [];
  const dayValues = list
    .map((program) => Number(program.totalDays))
    .filter((days) => Number.isFinite(days) && days > 0);
  const minDays = dayValues.length ? Math.min(...dayValues) : null;
  const maxDays = dayValues.length ? Math.max(...dayValues) : null;
  const perWeek = mostCommon(
    list
      .map((program) => Number(program.sessionsPerWeek))
      .filter((count) => Number.isFinite(count) && count > 0),
  );

  return (
    <section className="pt-[var(--header-height)]">
      <div className="shell-container grid gap-12 pb-14 pt-10 sm:pb-20 sm:pt-14 lg:grid-cols-2 lg:items-center lg:gap-16 lg:pb-24 lg:pt-20">
        <div className="min-w-0">
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-widest text-primary-strong">
            <span className="h-px w-6 bg-primary" aria-hidden="true" />
            {t("landing.hero.eyebrow")}
          </p>

          <h1 className="mt-4 font-display text-4xl font-bold uppercase leading-tight tracking-tight text-balance sm:text-5xl lg:text-6xl">
            <span className="block">{t("landing.hero.titleLine1")}</span>
            <span className="block text-primary-strong">
              {t("landing.hero.titleLine2")}
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground text-pretty sm:text-lg sm:leading-8">
            {t("landing.hero.description")}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              size="lg"
              className="h-12 px-7 text-base shadow-glow"
              asChild
            >
              <Link href="/session">
                {t("landing.hero.ctaPrimary")}
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
            <Link
              href="/workouts"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg px-2 text-base font-medium text-primary-strong hover:underline"
            >
              {t("landing.hero.ctaSecondary")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {isLoading ? (
            <div className="mt-8 flex flex-wrap gap-3" aria-hidden="true">
              <div className="h-5 w-28 animate-pulse rounded bg-muted" />
              <div className="h-5 w-24 animate-pulse rounded bg-muted" />
              <div className="h-5 w-20 animate-pulse rounded bg-muted" />
            </div>
          ) : list.length > 0 ? (
            <p className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">
                {t("landing.hero.proof.programs", { count: list.length })}
              </span>
              {minDays !== null && maxDays !== null ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t("landing.hero.proof.days", {
                      min: minDays,
                      max: maxDays,
                    })}
                  </span>
                </>
              ) : null}
              {perWeek !== null ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t("landing.hero.proof.perWeek", { count: perWeek })}
                  </span>
                </>
              ) : null}
            </p>
          ) : null}
        </div>

        <SessionPreview />
      </div>
    </section>
  );
}
