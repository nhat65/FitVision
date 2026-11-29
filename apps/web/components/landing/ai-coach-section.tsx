"use client";

import Link from "next/link";
import {
  ArrowRight,
  Gauge,
  LineChart,
  ShieldAlert,
  Timer,
} from "lucide-react";
import { useI18n } from "@/components/providers/language-provider";
import type { TranslationKey } from "@/lib/i18n";

const ITEMS: Array<{
  icon: typeof Gauge;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
}> = [
  {
    icon: Gauge,
    titleKey: "landing.ai.items.reps.title",
    descriptionKey: "landing.ai.items.reps.desc",
  },
  {
    icon: ShieldAlert,
    titleKey: "landing.ai.items.form.title",
    descriptionKey: "landing.ai.items.form.desc",
  },
  {
    icon: Timer,
    titleKey: "landing.ai.items.rest.title",
    descriptionKey: "landing.ai.items.rest.desc",
  },
  {
    icon: LineChart,
    titleKey: "landing.ai.items.progress.title",
    descriptionKey: "landing.ai.items.progress.desc",
  },
];

export function AiCoachSection() {
  const { t } = useI18n();

  return (
    <section className="border-t border-border/70">
      <div className="shell-container grid gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-strong">
            {t("landing.ai.eyebrow")}
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold uppercase leading-tight tracking-tight text-balance sm:text-4xl">
            {t("landing.ai.title")}
          </h2>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            {t("landing.ai.description")}
          </p>
          <Link
            href="/session"
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary-strong hover:underline"
          >
            {t("landing.ai.cta")}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <ul className="grid gap-6 sm:grid-cols-2">
          {ITEMS.map((item) => (
            <li key={item.titleKey}>
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary-strong">
                <item.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-base font-semibold">
                {t(item.titleKey)}
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                {t(item.descriptionKey)}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
