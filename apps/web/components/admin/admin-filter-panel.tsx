"use client";

import { useState, type ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { useI18n } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface AdminFilterPanelProps {
  /** Các control lọc (Select). Search và sort để ngoài panel. */
  children: ReactNode;
  activeCount?: number;
  onClear?: () => void;
}

/**
 * Desktop: filter hiện inline. Mobile/tablet: gộp vào nút "Bộ lọc (n)"
 * để dòng dữ liệu đầu tiên không bị đẩy xuống dưới màn hình.
 */
export function AdminFilterPanel({
  children,
  activeCount = 0,
  onClear,
}: AdminFilterPanelProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="hidden flex-wrap items-center gap-2 lg:flex">
        {children}
      </div>

      <Button
        type="button"
        variant="outline"
        className="lg:hidden"
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal className="mr-2 h-4 w-4" />
        {t("admin.common.filters")}
        {activeCount > 0 && (
          <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/15 px-1.5 text-xs font-bold text-primary-strong">
            {activeCount}
          </span>
        )}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="max-h-[85vh] overflow-y-auto sm:max-w-md"
          closeLabel={t("common.close")}
        >
          <DialogHeader>
            <DialogTitle>{t("admin.common.filters")}</DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-3 [&_button[role=combobox]]:w-full">
            {children}
          </div>

          <DialogFooter className="flex-row justify-end gap-2">
            {onClear && activeCount > 0 && (
              <Button
                variant="ghost"
                onClick={() => {
                  onClear();
                  setOpen(false);
                }}
              >
                {t("admin.common.clearFilters")}
              </Button>
            )}
            <Button onClick={() => setOpen(false)}>
              {t("admin.common.close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
