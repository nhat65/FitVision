"use client";

import type { ReactNode } from "react";
import { Brand } from "@/components/layout/brand";
import { LanguageSwitcher } from "@/components/layout/language-switcher";

interface StatusViewProps {
  eyebrow: string;
  title: string;
  description: string;
  actions: ReactNode;
  /** Nội dung phụ dưới hàng nút (link hỗ trợ, ghi chú). */
  children?: ReactNode;
  /** Dòng kỹ thuật (mã lỗi, đường dẫn) — chỉ hiện khi có. */
  meta?: string;
}

/**
 * Khung chung cho trang 404 và trang lỗi: giữ đúng nhận diện kem + vàng,
 * một cột nội dung hẹp, hành động rõ ràng, không phụ thuộc dữ liệu API.
 */
export function StatusView({
  eyebrow,
  title,
  description,
  actions,
  children,
  meta,
}: StatusViewProps) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div
        aria-hidden="true"
        className="grid-backdrop pointer-events-none absolute inset-x-0 top-0 h-[34rem] opacity-70"
      />

      <header className="relative z-10 border-b border-border/70 bg-background">
        <div className="shell-container flex h-[var(--header-height)] items-center justify-between gap-3">
          <Brand />
          <LanguageSwitcher />
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-6 pb-24 pt-16">
        <div className="w-full max-w-xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-strong">
            {eyebrow}
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            {title}
          </h1>
          <p className="mx-auto mt-4 max-w-md text-base leading-7 text-muted-foreground">
            {description}
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            {actions}
          </div>
          {children}
          {meta && (
            <p className="mt-8 font-mono text-xs text-muted-foreground">{meta}</p>
          )}
        </div>
      </main>
    </div>
  );
}
