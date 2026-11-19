"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { useI18n } from "@/components/providers/language-provider";
import { getCurrentUser, isAdmin } from "@/lib/user-store";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { t } = useI18n();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const user = getCurrentUser();
    if (!user || !isAdmin()) {
      router.replace("/login");
      return;
    }
    setAllowed(true);
  }, [router]);

  if (!allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex items-center gap-3 text-muted-foreground">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
          <p className="text-sm">{t("admin.shell.loading")}</p>
        </div>
      </div>
    );
  }

  return <AdminShell>{children}</AdminShell>;
}
