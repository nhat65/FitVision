"use client"

import Link from "next/link"
import { Brand } from "@/components/layout/brand"
import { useI18n } from "@/components/providers/language-provider"
import type { TranslationKey } from "@/lib/i18n"

const footerLinks: Array<{
  titleKey: TranslationKey
  links: Array<{ key: TranslationKey; href: string }>
}> = [
  {
    titleKey: "footer.product",
    links: [
      { key: "footer.links.aiCoach", href: "/session" },
      { key: "footer.links.workouts", href: "/workouts" },
      { key: "footer.links.progress", href: "/progress" },
    ],
  },
  {
    titleKey: "footer.support",
    links: [
      { key: "footer.links.guide", href: "/guide" },
      { key: "footer.links.faq", href: "/faq" },
      { key: "footer.links.contact", href: "/contact" },
    ],
  },
  {
    titleKey: "footer.company",
    links: [
      { key: "footer.links.about", href: "/about" },
      { key: "footer.links.blog", href: "/blog" },
      { key: "footer.links.careers", href: "/careers" },
    ],
  },
]

export function Footer() {
  const { t } = useI18n()

  return (
    <footer className="relative overflow-hidden border-t border-border/70 bg-card/40">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="shell-container relative pb-24 pt-14 lg:pb-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Brand />
            <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">
              {t("footer.tagline")}
            </p>
          </div>

          {footerLinks.map((group) => (
            <div key={group.titleKey}>
              <h3 className="font-display text-sm font-semibold uppercase tracking-widest text-foreground">
                {t(group.titleKey)}
              </h3>
              <ul className="mt-4 space-y-3">
                {group.links.map((link) => (
                  <li key={link.key}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground transition-colors duration-200 hover:text-primary-strong"
                    >
                      {t(link.key)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border/70 pt-6 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            {t("footer.rights", { year: new Date().getFullYear() })}
          </p>
          <div className="flex gap-6">
            <Link
              href="/terms"
              className="text-sm text-muted-foreground transition-colors hover:text-primary-strong"
            >
              {t("footer.terms")}
            </Link>
            <Link
              href="/privacy"
              className="text-sm text-muted-foreground transition-colors hover:text-primary-strong"
            >
              {t("footer.privacy")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
