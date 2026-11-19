"use client";

import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/language-provider";

interface DeleteProgramDialogProps {
  target: { id: string; name?: string | null } | null;
  onCancel: () => void;
  onConfirm: () => void;
  deleting: boolean;
}

export function DeleteProgramDialog({
  target,
  onCancel,
  onConfirm,
  deleting,
}: DeleteProgramDialogProps) {
  const { t } = useI18n();

  return (
    <AlertDialog
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open && !deleting) onCancel();
      }}
    >
      <AlertDialogContent className="max-w-md gap-0 p-0">
        <div className="flex items-start gap-3 border-b border-border/70 bg-destructive/5 px-6 py-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <AlertDialogHeader className="gap-1">
            <AlertDialogTitle className="text-base font-bold sm:text-lg">
              {t("admin.programDelete.title")}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm">
              {t("admin.programDelete.description", {
                name: target?.name || t("admin.programDetail.title"),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
        </div>

        <div className="flex flex-col-reverse gap-2 px-6 py-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={deleting}
          >
            {t("admin.programDelete.cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t("admin.programDelete.deleting")}
              </>
            ) : (
              <>
                <Trash2 className="mr-2 h-4 w-4" />
                {t("admin.programDelete.confirm")}
              </>
            )}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
