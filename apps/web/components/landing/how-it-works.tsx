"use client";

import { useI18n } from "@/components/providers/language-provider";
import type { TranslationKey } from "@/lib/i18n";

const STEPS: Array<{
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
}> = [
  {
    titleKey: "landing.how.step1.title",
    descriptionKey: "landing.how.step1.desc",
  },
  {
    titleKey: "landing.how.step2.title",
    descriptionKey: "landing.how.step2.desc",
  },
  {
    titleKey: "landing.how.step3.title",
    descriptionKey: "landing.how.step3.desc",
  },
];

export function HowItWorks() {
  const { t } = useI18n();

  return (
    <section className="border-y border-border/70 bg-secondary/20">
      <div className="shell-container py-14 sm:py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-strong">
            {t("landing.how.eyebrow")}
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold uppercase leading-tight tracking-tight text-balance sm:text-4xl">
            {t("landing.how.title")}
          </h2>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            {t("landing.how.description")}
          </p>
        </div>

        <ol className="mt-10 grid gap-8 sm:grid-cols-3 sm:gap-10">
          {STEPS.map((step, index) => (
            <li key={step.titleKey} className="border-t border-border pt-5">
              <span className="font-display text-2xl font-bold tabular-nums text-primary-strong">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 font-display text-xl font-semibold">
                {t(step.titleKey)}
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {t(step.descriptionKey)}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
