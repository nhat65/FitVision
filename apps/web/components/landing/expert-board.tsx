"use client";

import {
  Activity,
  BadgeCheck,
  Dumbbell,
  ShieldCheck,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@/components/providers/language-provider";
import type { TranslationKey } from "@/lib/i18n";

const EXPERTS: Array<{
  image: string;
  icon: LucideIcon;
  nameKey: TranslationKey;
  roleKey: TranslationKey;
  credentialKey: TranslationKey;
  bioKey: TranslationKey;
  altKey: TranslationKey;
}> = [
  {
    image: "/experts/nguyen-thu-ha.svg",
    icon: Stethoscope,
    nameKey: "landing.experts.medical.name",
    roleKey: "landing.experts.medical.role",
    credentialKey: "landing.experts.medical.credential",
    bioKey: "landing.experts.medical.bio",
    altKey: "landing.experts.medical.alt",
  },
  {
    image: "/experts/tran-quoc-bao.svg",
    icon: Dumbbell,
    nameKey: "landing.experts.strength.name",
    roleKey: "landing.experts.strength.role",
    credentialKey: "landing.experts.strength.credential",
    bioKey: "landing.experts.strength.bio",
    altKey: "landing.experts.strength.alt",
  },
  {
    image: "/experts/le-hoang-nam.svg",
    icon: Activity,
    nameKey: "landing.experts.ai.name",
    roleKey: "landing.experts.ai.role",
    credentialKey: "landing.experts.ai.credential",
    bioKey: "landing.experts.ai.bio",
    altKey: "landing.experts.ai.alt",
  },
];

export function ExpertBoard() {
  const { t } = useI18n();

  return (
    <section className="border-t border-border/70 bg-card/40">
      <div className="shell-container py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-strong">
            {t("landing.experts.eyebrow")}
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold uppercase leading-tight tracking-tight text-balance sm:text-4xl">
            {t("landing.experts.title")}
          </h2>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            {t("landing.experts.description")}
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {EXPERTS.map((expert) => (
            <article
              key={expert.nameKey}
              className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm"
            >
              <div className="aspect-[4/3] overflow-hidden bg-secondary">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={expert.image}
                  alt={t(expert.altKey)}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold">
                      {t(expert.nameKey)}
                    </h3>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {t(expert.roleKey)}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary-strong">
                    <expert.icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 flex items-start gap-1.5 text-xs font-semibold leading-5 text-primary-strong">
                  <BadgeCheck
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t(expert.credentialKey)}</span>
                </p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {t(expert.bioKey)}
                </p>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-8 space-y-2 border-t border-border/70 pt-5">
          <p className="flex items-start gap-2 text-sm leading-6 text-foreground">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-primary-strong"
              aria-hidden="true"
            />
            <span>{t("landing.experts.note")}</span>
          </p>
          <p className="text-xs leading-5 text-muted-foreground">
            {t("landing.experts.disclaimer")}
          </p>
        </div>
      </div>
    </section>
  );
}
