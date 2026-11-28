"use client"

import { Camera, Calendar, TrendingUp, Users, Clock, Repeat } from "lucide-react"
import { useI18n } from "@/components/providers/language-provider"
import type { TranslationKey } from "@/lib/i18n"

const features: Array<{
  nameKey: TranslationKey
  descriptionKey: TranslationKey
  icon: typeof Camera
}> = [
  {
    nameKey: "landing.features.items.pose.name",
    descriptionKey: "landing.features.items.pose.desc",
    icon: Camera,
  },
  {
    nameKey: "landing.features.items.programs.name",
    descriptionKey: "landing.features.items.programs.desc",
    icon: Calendar,
  },
  {
    nameKey: "landing.features.items.analytics.name",
    descriptionKey: "landing.features.items.analytics.desc",
    icon: TrendingUp,
  },
  {
    nameKey: "landing.features.items.levels.name",
    descriptionKey: "landing.features.items.levels.desc",
    icon: Users,
  },
  {
    nameKey: "landing.features.items.anytime.name",
    descriptionKey: "landing.features.items.anytime.desc",
    icon: Clock,
  },
  {
    nameKey: "landing.features.items.counter.name",
    descriptionKey: "landing.features.items.counter.desc",
    icon: Repeat,
  },
]

export function FeaturesSection() {
  const { t } = useI18n()

  return (
    <section id="features" className="relative border-y border-border/70 bg-secondary/20">
      <div className="shell-container py-20 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="flex items-center justify-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-primary-strong">
            <span className="h-px w-8 bg-primary/60" aria-hidden="true" />
            {t("landing.features.eyebrow")}
            <span className="h-px w-8 bg-primary/60" aria-hidden="true" />
          </p>
          <h2 className="mt-4 font-display text-3xl font-bold uppercase tracking-tight text-balance sm:text-4xl lg:text-5xl">
            {t("landing.features.title")}
          </h2>
          <p className="mt-5 text-base leading-7 text-muted-foreground">
            {t("landing.features.description")}
          </p>
        </div>

        <dl className="mx-auto mt-14 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <div
              key={feature.nameKey}
              className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card/50 p-6 transition-[transform,box-shadow,border-color,background-color] duration-300 hover:-translate-y-1 hover:border-primary/25 hover:bg-card/80"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary-strong transition-colors duration-300 group-hover:bg-primary/15">
                  <feature.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="font-display text-2xl font-bold tabular-nums text-foreground/10 transition-colors duration-300 group-hover:text-primary-strong/25">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              <dt className="mt-4 font-display text-xl font-semibold tracking-normal">
                {t(feature.nameKey)}
              </dt>
              <dd className="mt-2 text-sm leading-6 text-muted-foreground">
                {t(feature.descriptionKey)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
