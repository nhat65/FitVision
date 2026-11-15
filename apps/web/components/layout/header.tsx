"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LanguageSwitcher } from "@/components/layout/language-switcher"
import { Brand } from "@/components/layout/brand"
import { useI18n } from "@/components/providers/language-provider"
import {
  Menu,
  X,
  Dumbbell,
  LogOut,
  Settings,
  BarChart3,
  LayoutDashboard,
} from "lucide-react"
import { isAdmin, type UserProfile } from "@/lib/user-store"
import { getStoredUser } from "@/lib/auth-store"
import { useLogout } from "@/hooks/useAuth"
import { cn } from "@/lib/utils"

const navigation = [
  { key: "nav.home", href: "/" },
  { key: "nav.workouts", href: "/workouts" },
  { key: "nav.myPrograms", href: "/my-programs" },
  { key: "nav.progress", href: "/progress" },
] as const

function initialsOf(name?: string) {
  if (!name) return "FV"
  return name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

export function Header() {
  const router = useRouter()
  const pathname = usePathname()
  const logout = useLogout()
  const { t } = useI18n()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [user, setUser] = useState<UserProfile | null>(null)

  useEffect(() => {
    const storedUser = getStoredUser()
    setUser(storedUser ? (storedUser as unknown as UserProfile) : null)
  }, [pathname])

  useEffect(() => {
    if (!mobileMenuOpen) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileMenuOpen(false)
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [mobileMenuOpen])

  const handleLogout = async () => {
    try {
      await logout.mutateAsync()
    } finally {
      setUser(null)
      router.push("/")
    }
  }

  const displayName = user?.name

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="border-b border-border/70 bg-background/75 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
        <nav className="shell-container flex h-[var(--header-height)] items-center justify-between gap-4">
          <Brand />

          <div className="hidden items-center gap-1 lg:flex">
            {navigation.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200",
                    isActive
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t(item.key)}
                  {isActive && (
                    <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-primary" />
                  )}
                </Link>
              )
            })}
          </div>

          <div className="hidden items-center gap-3 lg:flex">
            <LanguageSwitcher />

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-10 gap-2 px-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/12 text-xs font-bold text-primary-strong ring-1 ring-primary/25">
                      {initialsOf(displayName)}
                    </span>
                    <span className="max-w-32 truncate text-sm">
                      {displayName ?? user.email}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={10}
                  className="w-60"
                >
                  <div className="px-2 py-1.5">
                    <p className="truncate text-sm font-medium">
                      {displayName ?? user.email}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link
                      href="/my-programs"
                      className="flex cursor-pointer items-center gap-2"
                    >
                      <Dumbbell className="h-4 w-4" />
                      {t("common.myPrograms")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href="/progress"
                      className="flex cursor-pointer items-center gap-2"
                    >
                      <BarChart3 className="h-4 w-4" />
                      {t("common.myProgress")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href="/profile"
                      className="flex cursor-pointer items-center gap-2"
                    >
                      <Settings className="h-4 w-4" />
                      {t("common.settings")}
                    </Link>
                  </DropdownMenuItem>
                  {isAdmin() && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link
                          href="/admin"
                          className="flex cursor-pointer items-center gap-2 font-semibold text-primary-strong"
                        >
                          <LayoutDashboard className="h-4 w-4" />
                          {t("common.adminPanel")}
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="flex cursor-pointer items-center gap-2 text-destructive focus:text-destructive"
                  >
                    <LogOut className="h-4 w-4" />
                    {t("common.signOut")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link href="/login">{t("common.signIn")}</Link>
                </Button>
                <Button asChild className="shadow-glow">
                  <Link href="/signup">{t("common.getStarted")}</Link>
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <LanguageSwitcher />
            <button
              type="button"
              aria-label={t("header.openMenu")}
              aria-expanded={mobileMenuOpen}
              className="-mr-1 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-foreground transition-colors hover:bg-foreground/5"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
        </nav>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden">
          <button
            type="button"
            aria-label={t("header.closeMenu")}
            className="fixed inset-0 z-40 cursor-default bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("header.openMenu")}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col border-l border-border bg-background px-6 py-5 shadow-lg"
          >
            <div className="flex items-center justify-between">
              <div onClick={() => setMobileMenuOpen(false)}>
                <Brand />
              </div>
              <button
                type="button"
                aria-label={t("header.closeMenu")}
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-foreground transition-colors hover:bg-foreground/5"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-8 flex-1 overflow-y-auto">
              {user && (
                <div className="mb-6 flex items-center gap-3 rounded-xl border border-border/70 bg-card/60 px-3 py-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/12 text-sm font-bold text-primary-strong ring-1 ring-primary/25">
                    {initialsOf(displayName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {displayName ?? user.email}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-1">
                {navigation.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href)

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex items-center rounded-lg px-3 py-3 text-base font-medium transition-colors",
                        isActive
                          ? "bg-primary/10 text-primary-strong"
                          : "text-foreground hover:bg-foreground/5",
                      )}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {t(item.key)}
                    </Link>
                  )
                })}
              </div>

              <div className="mt-6 space-y-3 border-t border-border/70 pt-6">
                {user ? (
                  <>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      asChild
                    >
                      <Link
                        href="/profile"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Settings className="h-4 w-4" />
                        {t("common.settings")}
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start border-destructive/30 text-destructive hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => {
                        handleLogout()
                        setMobileMenuOpen(false)
                      }}
                    >
                      <LogOut className="h-4 w-4" />
                      {t("common.signOut")}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      className="w-full"
                      asChild
                    >
                      <Link
                        href="/login"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {t("common.signIn")}
                      </Link>
                    </Button>
                    <Button className="w-full" asChild>
                      <Link
                        href="/signup"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {t("common.getStarted")}
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
