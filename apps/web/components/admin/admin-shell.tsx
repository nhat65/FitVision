"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  CreditCard,
  DollarSign,
  Dumbbell,
  ExternalLink,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@/components/providers/language-provider";
import { useLogout } from "@/hooks/useAuth";
import { getCurrentUser } from "@/lib/user-store";
import type { TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface MenuItem {
  href: string;
  labelKey: TranslationKey;
  icon: LucideIcon;
  exact?: boolean;
}

interface MenuGroup {
  titleKey: TranslationKey;
  items: MenuItem[];
}

const MENU_GROUPS: MenuGroup[] = [
  {
    titleKey: "admin.nav.groupOverview",
    items: [
      {
        href: "/admin",
        labelKey: "admin.nav.dashboard",
        icon: LayoutDashboard,
        exact: true,
      },
    ],
  },
  {
    titleKey: "admin.nav.groupManage",
    items: [
      { href: "/admin/users", labelKey: "admin.nav.users", icon: Users },
      { href: "/admin/programs", labelKey: "admin.nav.programs", icon: Dumbbell },
      { href: "/admin/homepage", labelKey: "admin.nav.homepage", icon: Home },
      { href: "/admin/exercises", labelKey: "admin.nav.exercises", icon: Zap },
      { href: "/admin/pricing", labelKey: "admin.nav.pricing", icon: DollarSign },
      {
        href: "/admin/enrollments",
        labelKey: "admin.nav.enrollments",
        icon: ClipboardList,
      },
      {
        href: "/admin/billing",
        labelKey: "admin.nav.billing",
        icon: CreditCard,
      },
    ],
  },
  {
    titleKey: "admin.nav.groupInsights",
    items: [
      {
        href: "/admin/analytics",
        labelKey: "admin.nav.analytics",
        icon: BarChart3,
      },
    ],
  },
];

function isActive(pathname: string, item: MenuItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

interface AdminShellProps {
  children: ReactNode;
}

export function AdminShell({ children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { t, locale, setLocale } = useI18n();
  const logout = useLogout();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    const user = getCurrentUser();
    setUserName(user?.name || user?.email || "");
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const currentGroup =
    MENU_GROUPS.find((group) =>
      group.items.some((item) => isActive(pathname, item)),
    ) ?? MENU_GROUPS[0];

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSettled: () => router.replace("/"),
    });
  };

  const sidebar = (
    <>
      <div className="flex items-center gap-3 border-b border-border/70 px-5 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary-strong ring-1 ring-primary/30">
          <Dumbbell className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-lg font-bold leading-tight text-primary-strong">
            FitVision
          </p>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            {t("admin.brandTagline")}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {MENU_GROUPS.map((group) => (
          <div key={group.titleKey}>
            <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground/80">
              {t(group.titleKey)}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = isActive(pathname, item);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-primary/15 text-primary-strong"
                          : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground",
                      )}
                    >
                      {active && (
                        <span className="absolute inset-y-2 left-0 w-1 rounded-full bg-primary" />
                      )}
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active
                            ? "text-primary-strong"
                            : "text-muted-foreground group-hover:text-foreground",
                        )}
                      />
                      <span className="truncate">{t(item.labelKey)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-border/70 p-3">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground"
        >
          <ExternalLink className="h-4 w-4" />
          {t("admin.nav.viewSite")}
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          disabled={logout.isPending}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" />
          {t("admin.nav.logout")}
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-border/70 bg-card lg:flex">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label={t("admin.shell.closeMenu")}
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[85%] max-w-xs flex-col border-r border-border/70 bg-card shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label={t("admin.shell.closeMenu")}
              className="absolute right-3 top-4 rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 border-b border-border/70 bg-background">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label={t("admin.shell.openMenu")}
                className="rounded-lg border border-border/70 p-2 text-muted-foreground hover:bg-secondary hover:text-foreground lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <nav
                aria-label="Breadcrumb"
                className="flex min-w-0 items-center gap-2 text-sm"
              >
                <span className="hidden text-muted-foreground sm:inline">
                  {t("admin.shell.breadcrumbHome")}
                </span>
                <span className="hidden text-muted-foreground/60 sm:inline">
                  /
                </span>
                <span className="truncate font-semibold text-foreground">
                  {t(currentGroup.titleKey)}
                </span>
              </nav>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div
                role="group"
                aria-label={t("admin.shell.language")}
                className="flex items-center rounded-full border border-border/70 bg-card p-0.5 text-xs font-semibold"
              >
                {(["vi", "en"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setLocale(value)}
                    aria-pressed={locale === value}
                    className={cn(
                      "rounded-full px-2.5 py-1 uppercase transition-colors",
                      locale === value
                        ? "bg-primary/20 text-primary-strong"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>

              <div className="hidden items-center gap-2.5 rounded-full border border-border/70 bg-card py-1 pl-1 pr-3 sm:flex">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary-strong">
                  {(userName || "A").charAt(0).toUpperCase()}
                </span>
                <div className="max-w-[140px] leading-tight">
                  <p className="truncate text-sm font-semibold">
                    {userName || t("admin.shell.adminRole")}
                  </p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <ShieldCheck className="h-3 w-3" />
                    {t("admin.shell.adminRole")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
