"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusView } from "@/components/site/status-view";
import { useI18n } from "@/components/providers/language-provider";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useI18n();

  useEffect(() => {
    // Giữ log để debug trên production; Next cũng log lỗi này ở server.
    console.error(error);
  }, [error]);

  return (
    <StatusView
      eyebrow={t("status.error.eyebrow")}
      title={t("status.error.title")}
      description={t("status.error.desc")}
      meta={
        error.digest
          ? t("status.error.code", { code: error.digest })
          : undefined
      }
      actions={
        <>
          <Button onClick={reset} className="h-11">
            <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
            {t("status.error.retry")}
          </Button>
          <Button asChild variant="outline" className="h-11">
            <Link href="/">
              <Home className="mr-2 h-4 w-4" aria-hidden="true" />
              {t("common.backHome")}
            </Link>
          </Button>
        </>
      }
    />
  );
}
