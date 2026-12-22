"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { useI18n } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

export function FormSection({
  icon: Icon,
  title,
  hint,
  children,
  collapsible = false,
  defaultOpen = true,
}: {
  icon: LucideIcon;
  title: string;
  hint?: string;
  children: ReactNode;
  collapsible?: boolean;
  defaultOpen?: boolean;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();
  const expanded = !collapsible || open;

  return (
    <section className="rounded-xl border border-border/70 bg-card shadow-sm">
      <header className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
        <Icon className="h-4 w-4 shrink-0 text-primary-strong" />
        <h3 className="text-sm font-semibold">{title}</h3>
        {hint ? (
          <span
            className={cn(
              "min-w-0 truncate text-xs text-muted-foreground",
              collapsible ? "" : "ml-auto",
            )}
          >
            {hint}
          </span>
        ) : null}
        {collapsible && (
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls={contentId}
            aria-label={
              open
                ? t("admin.common.collapseSection")
                : t("admin.common.expandSection")
            }
            title={
              open
                ? t("admin.common.collapseSection")
                : t("admin.common.expandSection")
            }
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              hint ? "" : "ml-auto",
            )}
          >
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform",
                open && "rotate-180",
              )}
            />
          </button>
        )}
      </header>
      {expanded ? (
        <div id={contentId} className="space-y-4 px-4 py-4">
          {children}
        </div>
      ) : null}
    </section>
  );
}

export function FieldLabel({
  children,
  htmlFor,
}: {
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
    >
      {children}
    </label>
  );
}
