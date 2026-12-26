"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Dumbbell,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/components/providers/language-provider";
import { useHomepageContent } from "@/hooks/useHomepage";
import { usePrograms, type ProgramItem } from "@/hooks/usePrograms";
import { durationLabel } from "@/lib/workout-labels";
import type { TranslationKey } from "@/lib/i18n";

const DIFFICULTY_KEYS: Record<string, TranslationKey> = {
  beginner: "workouts.difficulty.beginner",
  intermediate: "workouts.difficulty.intermediate",
  advanced: "workouts.difficulty.advanced",
};

function difficultyLabel(
  t: (key: TranslationKey) => string,
  difficulty: string,
) {
  const key = DIFFICULTY_KEYS[difficulty?.toLowerCase()];
  return key ? t(key) : difficulty || "—";
}

function ProgramRow({
  program,
  index,
}: {
  program: ProgramItem;
  index: number;
}) {
  const { t } = useI18n();

  return (
    <Link
      href={`/workouts/${program.id}`}
      className="group flex items-start gap-4 px-5 py-5 transition-colors hover:bg-secondary/40 sm:items-center sm:gap-6"
    >
      <span className="font-display text-2xl font-bold tabular-nums text-primary-strong/60 sm:text-3xl">
        {String(index + 1).padStart(2, "0")}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-lg font-semibold transition-colors group-hover:text-primary-strong sm:text-xl">
            {program.name}
          </h3>
          {program.isPremium ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary-strong">
              <Lock className="h-3 w-3" aria-hidden="true" />
              {t("workouts.card.premium")}
            </span>
          ) : null}
        </div>

        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground sm:line-clamp-1">
          {program.description}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{difficultyLabel(t, program.difficulty)}</span>
          <span aria-hidden="true">·</span>
          <span>
            {t("workouts.card.days", { count: program.totalDays })}
          </span>
          {program.sessionsPerWeek ? (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {t("workouts.card.perWeek", {
                  count: program.sessionsPerWeek,
                })}
              </span>
            </>
          ) : null}
          {program.durationPerSession ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{durationLabel(t, program.durationPerSession)}</span>
            </>
          ) : null}
        </div>
      </div>

      <ArrowRight
        className="mt-1 h-5 w-5 shrink-0 text-muted-foreground transition-[transform,color] group-hover:translate-x-1 group-hover:text-primary-strong sm:mt-0"
        aria-hidden="true"
      />
    </Link>
  );
}

export function ProgramShowcase() {
  const { t } = useI18n();
  const {
    data,
    isLoading: programsLoading,
    isError,
    refetch,
  } = usePrograms();
  const { data: homepage, isLoading: homepageLoading } = useHomepageContent();
  const isLoading = programsLoading || homepageLoading;

  const programs = useMemo(() => {
    const all = data ?? [];
    const featuredIds = homepage?.featuredProgramIds ?? [];
    // Chưa cấu hình hoặc API nội dung trang chủ lỗi: giữ fallback 3 chương
    // trình đầu tiên như trước đây.
    if (featuredIds.length === 0) return all.slice(0, 3);

    const byId = new Map(all.map((program) => [program.id, program]));
    const picked = featuredIds
      .map((id) => byId.get(id))
      .filter((program): program is ProgramItem => Boolean(program));
    return picked.length > 0 ? picked : all.slice(0, 3);
  }, [data, homepage]);

  return (
    <section className="py-16 sm:py-24">
      <div className="shell-container">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary-strong">
              {t("landing.programs.eyebrow")}
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold uppercase leading-tight tracking-tight text-balance sm:text-4xl">
              {t("landing.programs.title")}
            </h2>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
              {t("landing.programs.description")}
            </p>
          </div>
          <Link
            href="/workouts"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-strong hover:underline"
          >
            {t("landing.programs.viewAll")}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card">
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className={row > 0 ? "border-t border-border" : undefined}
              >
                <div className="flex items-center gap-4 px-5 py-5">
                  <Skeleton className="h-8 w-8" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/5" />
                    <Skeleton className="h-3 w-4/5" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-sm text-foreground">
              <AlertCircle
                className="h-4 w-4 text-destructive"
                aria-hidden="true"
              />
              {t("landing.programs.error")}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
            >
              {t("landing.programs.retry")}
            </Button>
          </div>
        ) : programs.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-border bg-card p-8 text-center">
            <Dumbbell
              className="mx-auto h-8 w-8 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm text-muted-foreground">
              {t("landing.programs.empty")}
            </p>
          </div>
        ) : (
          <div className="mt-8 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {programs.map((program, index) => (
              <ProgramRow key={program.id} program={program} index={index} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
