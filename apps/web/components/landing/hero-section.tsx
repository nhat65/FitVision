"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/components/providers/language-provider"
import { ArrowRight, Play, Sparkles, Activity, Target } from "lucide-react"

export function HeroSection() {
  const { t } = useI18n()

  const stats = [
    { value: "50+", label: t("landing.hero.stats.exercises") },
    { value: "99%", label: t("landing.hero.stats.accuracy") },
    { value: "24/7", label: t("landing.hero.stats.support") },
  ]

  const cards = [
    {
      icon: Activity,
      title: t("landing.hero.cards.tracking.title"),
      description: t("landing.hero.cards.tracking.desc"),
      tone: "primary" as const,
    },
    {
      icon: Sparkles,
      title: t("landing.hero.cards.programs.title"),
      description: t("landing.hero.cards.programs.desc"),
      tone: "accent" as const,
    },
    {
      icon: Target,
      title: t("landing.hero.cards.personalized.title"),
      description: t("landing.hero.cards.personalized.desc"),
      tone: "primary" as const,
    },
  ]

  return (
    <section className="relative isolate overflow-hidden pt-[var(--header-height)]">
      <div
        aria-hidden="true"
        className="grid-backdrop pointer-events-none absolute inset-x-0 top-0 h-[42rem]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[30rem] w-[52rem] -translate-x-1/2 rounded-full bg-primary/12 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-40 right-0 h-72 w-72 rounded-full bg-accent/10 blur-[100px]"
      />

      <div className="shell-container relative pb-20 pt-16 sm:pt-24">
        <div className="mx-auto max-w-4xl text-center">
          <div className="animate-fade-in inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/8 px-4 py-1.5 text-sm font-medium text-primary-strong">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {t("landing.hero.badge")}
          </div>

          <h1 className="animate-fade-up mt-7 font-display text-5xl font-bold uppercase leading-[0.95] tracking-tight text-balance sm:text-6xl lg:text-7xl">
            <span className="block">{t("landing.hero.titleLine1")}</span>
            <span className="text-gradient mt-2 block">
              {t("landing.hero.titleLine2")}
            </span>
          </h1>

          <p className="animate-fade-up mx-auto mt-6 max-w-2xl text-base leading-7 text-muted-foreground text-pretty sm:text-lg sm:leading-8">
            {t("landing.hero.description")}
          </p>

          <div className="animate-fade-up mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button size="lg" className="h-12 w-full px-7 text-base shadow-glow sm:w-auto" asChild>
              <Link href="/session">
                {t("landing.hero.ctaPrimary")}
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="h-12 w-full px-7 text-base sm:w-auto"
              asChild
            >
              <Link href="/workouts">
                <Play className="h-5 w-5" />
                {t("landing.hero.ctaSecondary")}
              </Link>
            </Button>
          </div>

          <dl className="animate-fade-up mx-auto mt-14 grid max-w-2xl grid-cols-3 divide-x divide-border rounded-2xl border border-border/70 bg-card/40 py-5 backdrop-blur">
            {stats.map((stat) => (
              <div key={stat.label} className="px-2 text-center">
                <dt className="sr-only">{stat.label}</dt>
                <dd className="font-display text-3xl font-bold text-foreground sm:text-4xl">
                  {stat.value}
                </dd>
                <p className="mt-1 text-xs uppercase tracking-[0.16em] text-muted-foreground sm:text-sm">
                  {stat.label}
                </p>
              </div>
            ))}
          </dl>
        </div>

        <div className="mx-auto mt-16 grid max-w-5xl gap-4 md:grid-cols-3">
          {cards.map((card) => (
            <div
              key={card.title}
              className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card/60 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:bg-card/80 hover:shadow-lg"
            >
              <div
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${
                  card.tone === "accent" ? "via-accent/70" : "via-primary/70"
                } to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100`}
              />
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                  card.tone === "accent"
                    ? "bg-accent/12 text-accent"
                    : "bg-primary/12 text-primary-strong"
                }`}
              >
                <card.icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold tracking-normal">
                {card.title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {card.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
