"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/components/providers/language-provider"
import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
  Zap,
} from "lucide-react"

export function CTASection() {
  const { t } = useI18n()

  const badges = [
    { icon: Sparkles, label: t("landing.cta.free") },
    { icon: UserRoundCheck, label: t("landing.cta.noSignup") },
    { icon: ShieldCheck, label: t("landing.cta.security") },
  ]

  return (
    <section className="py-20 sm:py-24">
      <div className="shell-container">
        <div className="relative isolate overflow-hidden rounded-3xl border border-border bg-card/60 px-6 py-16 text-center sm:px-14 sm:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(229,179,58,0.22),transparent_55%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-0 h-64 w-64 rounded-full bg-accent/12 blur-[90px]"
          />
          <div
            aria-hidden="true"
            className="grid-backdrop pointer-events-none absolute inset-0 opacity-40"
          />

          <div className="relative mx-auto max-w-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary-strong shadow-glow">
              <Zap className="h-7 w-7" aria-hidden="true" />
            </div>

            <h2 className="mt-7 font-display text-3xl font-bold uppercase tracking-tight text-balance sm:text-4xl lg:text-5xl">
              {t("landing.cta.title")}
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              {t("landing.cta.description")}
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" className="h-12 w-full px-7 text-base shadow-glow sm:w-auto" asChild>
                <Link href="/session">
                  {t("landing.cta.primary")}
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="h-12 w-full px-7 text-base sm:w-auto"
                asChild
              >
                <Link href="/workouts">{t("landing.cta.secondary")}</Link>
              </Button>
            </div>

            <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-sm text-muted-foreground">
              {badges.map((badge) => (
                <li key={badge.label} className="flex items-center gap-2">
                  <badge.icon className="h-4 w-4 text-primary-strong" aria-hidden="true" />
                  {badge.label}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
