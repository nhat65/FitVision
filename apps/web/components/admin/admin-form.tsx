"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function FormSection({
  icon: Icon,
  title,
  hint,
  children,
}: {
  icon: LucideIcon;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(31,24,18,0.04)]">
      <header className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
        <Icon className="h-4 w-4 shrink-0 text-primary-strong" />
        <h3 className="text-sm font-semibold">{title}</h3>
        {hint ? (
          <span className="ml-auto text-xs text-muted-foreground">{hint}</span>
        ) : null}
      </header>
      <div className="space-y-4 px-4 py-4">{children}</div>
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
      className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
    >
      {children}
    </label>
  );
}
