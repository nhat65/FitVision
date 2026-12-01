"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Info } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { useI18n } from "@/components/providers/language-provider";
import type { TranslationKey } from "@/lib/i18n";
import type { InfoPageContent } from "@/lib/site-content";

interface InfoPageProps {
  content: InfoPageContent;
}

const relatedLinks: Array<{ key: TranslationKey; href: string }> = [
  { key: "footer.links.guide", href: "/guide" },
  { key: "footer.links.faq", href: "/faq" },
  { key: "footer.links.contact", href: "/contact" },
  { key: "footer.terms", href: "/terms" },
  { key: "footer.privacy", href: "/privacy" },
];

/**
 * Khung chung cho các trang nội dung tĩnh (hướng dẫn, FAQ, điều khoản...).
 * Một cột chữ rộng tối đa 3xl để dễ đọc; trên desktop thêm cột phụ điều
 * hướng thay vì để trống nửa màn hình.
 */
export function InfoPage({ content }: InfoPageProps) {
  const { t } = useI18n();
  const pathname = usePathname();
  const links = relatedLinks.filter((link) => link.href !== pathname);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 pb-16 pt-[calc(var(--header-height)+2.5rem)]">
        <div className="shell-container">
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-16">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary-strong">
                {content.eyebrow}
              </p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                {content.title}
              </h1>
              <p className="mt-3 text-base leading-7 text-muted-foreground">
                {content.intro}
              </p>

              <div className="mt-10 space-y-10">
                {content.sections.map((section) => (
                  <section key={section.heading}>
                    <h2 className="text-xl font-semibold tracking-tight">
                      {section.heading}
                    </h2>

                    {section.paragraphs?.map((paragraph) => (
                      <p
                        key={paragraph}
                        className="mt-3 text-sm leading-7 text-muted-foreground"
                      >
                        {paragraph}
                      </p>
                    ))}

                    {section.bullets && section.bullets.length > 0 && (
                      <ul className="mt-4 space-y-2.5">
                        {section.bullets.map((bullet) => (
                          <li
                            key={bullet}
                            className="flex gap-3 text-sm leading-6 text-muted-foreground"
                          >
                            <span
                              aria-hidden="true"
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-strong/70"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {section.callout && (
                      <div className="mt-4 flex gap-3 rounded-xl border border-border bg-card px-4 py-3">
                        <Info
                          className="mt-0.5 h-4 w-4 shrink-0 text-primary-strong"
                          aria-hidden="true"
                        />
                        <p className="text-sm leading-6 text-foreground">
                          {section.callout}
                        </p>
                      </div>
                    )}

                    {section.links && section.links.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                        {section.links.map((link) => (
                          <Link
                            key={link.href}
                            href={link.href}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-strong underline-offset-4 hover:underline"
                          >
                            {link.label}
                            <ArrowRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Link>
                        ))}
                      </div>
                    )}
                  </section>
                ))}
              </div>

              {content.note && (
                <p className="mt-12 border-t border-border pt-6 text-xs leading-6 text-muted-foreground">
                  {content.note}
                </p>
              )}

              <p className="mt-10">
                <Link
                  href="/"
                  className="text-sm text-muted-foreground underline-offset-4 hover:text-primary-strong hover:underline"
                >
                  {t("common.backHome")}
                </Link>
              </p>
            </div>

            <aside className="hidden lg:block">
              <div className="sticky top-[calc(var(--header-height)+2rem)] space-y-6">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    {t("info.related")}
                  </h2>
                  <ul className="mt-3 space-y-2">
                    {links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          className="text-sm text-muted-foreground transition-colors hover:text-primary-strong"
                        >
                          {t(link.key)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                {pathname !== "/contact" && (
                  <div className="rounded-2xl border border-border bg-card p-4">
                    <p className="text-sm font-semibold">
                      {t("info.helpTitle")}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {t("info.helpDesc")}
                    </p>
                    <Link
                      href="/contact"
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary-strong underline-offset-4 hover:underline"
                    >
                      {t("info.helpCta")}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
