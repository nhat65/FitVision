"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Loader2,
  ScanFace,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useI18n } from "@/components/providers/language-provider";
import { formatDateTime } from "@/lib/format";
import {
  createFaceChallenge,
  deleteFaceCredential,
  enrollFace,
  fetchFaceStatus,
  getDeviceId,
  type FaceChallenge,
  type FaceStatus,
} from "@/lib/face/face-client";
import { getFaceErrorMessage } from "@/lib/face/face-errors";
import { FaceCameraPanel } from "@/components/face/face-camera-panel";

export function FaceEnrollmentCard() {
  const { t, locale } = useI18n();

  const [status, setStatus] = useState<FaceStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const [enrollOpen, setEnrollOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [challenge, setChallenge] = useState<FaceChallenge | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const loadStatus = useCallback(async () => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const next = await fetchFaceStatus();
      setStatus(next);
    } catch {
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const resetEnrollDialog = useCallback(() => {
    setPassword("");
    setConsent(false);
    setChallenge(null);
    setIsPreparing(false);
    setDialogError("");
  }, []);

  const openEnrollDialog = () => {
    resetEnrollDialog();
    setSuccessMessage("");
    setEnrollOpen(true);
  };

  const handleEnrollOpenChange = (open: boolean) => {
    setEnrollOpen(open);
    if (!open) resetEnrollDialog();
  };

  const needsPassword = Boolean(status?.enrolled);
  const needsConsent = !status?.enrolled;

  const handleStartEnroll = async () => {
    if (!status) return;
    setDialogError("");
    if (needsPassword && !password.trim()) {
      setDialogError(t("profile.face.passwordRequired"));
      return;
    }
    if (needsConsent && !consent) {
      setDialogError(t("face.gate.consentRequired"));
      return;
    }
    setIsPreparing(true);
    try {
      const nextChallenge = await createFaceChallenge();
      setChallenge(nextChallenge);
    } catch (error) {
      setDialogError(
        getFaceErrorMessage(error, t, locale, { context: "profile" }),
      );
    } finally {
      setIsPreparing(false);
    }
  };

  const handleEnrollSubmit = async (payload: {
    descriptor: number[];
    performedActions: string[];
  }) => {
    if (!challenge || !status) return;
    try {
      await enrollFace({
        challengeId: challenge.challengeId,
        challengeToken: challenge.challengeToken,
        descriptor: payload.descriptor,
        performedActions: payload.performedActions,
        consentAccepted: true,
        consentVersion: status.consentVersion,
        currentPassword: needsPassword ? password : undefined,
        deviceId: getDeviceId(),
      });
      setEnrollOpen(false);
      resetEnrollDialog();
      setSuccessMessage(t("profile.face.enrollSuccess"));
      await loadStatus();
    } catch (error) {
      setChallenge(null);
      setDialogError(
        getFaceErrorMessage(error, t, locale, { context: "profile" }),
      );
    }
  };

  const openDeleteDialog = () => {
    setDeletePassword("");
    setDeleteError("");
    setSuccessMessage("");
    setDeleteOpen(true);
  };

  const handleDelete = async () => {
    if (!deletePassword.trim()) {
      setDeleteError(t("profile.face.passwordRequired"));
      return;
    }
    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteFaceCredential(deletePassword);
      setDeleteOpen(false);
      setDeletePassword("");
      setSuccessMessage(t("profile.face.deleteSuccess"));
      await loadStatus();
    } catch (error) {
      setDeleteError(
        getFaceErrorMessage(error, t, locale, {
          context: "profile",
          fallbackKey: "profile.face.deleteFailed",
        }),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ScanFace className="h-5 w-5 text-primary-strong" aria-hidden="true" />
          {t("profile.face.title")}
        </CardTitle>
        <CardDescription>{t("profile.face.desc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {successMessage && (
          <p
            role="status"
            className="flex items-start gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary-strong"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMessage}</span>
          </p>
        )}
        {isLoading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {t("profile.face.loading")}
          </p>
        ) : loadError || !status ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-destructive">{t("profile.face.loadError")}</p>
            <Button size="sm" variant="outline" onClick={() => void loadStatus()}>
              {t("profile.face.retry")}
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              {status.locked ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-3 py-1 text-xs font-medium text-destructive">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("profile.face.statusLocked")}
                </span>
              ) : status.enrolled ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary-strong">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("profile.face.statusEnrolled")}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("profile.face.statusNotEnrolled")}
                </span>
              )}
            </div>

            <p className="text-sm text-muted-foreground">
              {status.enrolled
                ? status.lastVerifiedAt
                  ? t("profile.face.lastVerified", {
                      time: formatDateTime(status.lastVerifiedAt, locale),
                    })
                  : t("profile.face.notVerifiedYet")
                : t("profile.face.notEnrolledHint")}
            </p>

            {status.locked && status.lockedUntil && (
              <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {t("profile.face.lockedNotice", {
                  time: formatDateTime(status.lockedUntil, locale),
                })}
              </p>
            )}

            <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-primary-strong"
                aria-hidden="true"
              />
              <span>
                {t("profile.face.privacyNote")}{" "}
                <Link
                  href="/privacy"
                  className="font-medium text-primary-strong underline-offset-4 hover:underline"
                >
                  {t("profile.face.privacyLink")}
                </Link>
              </span>
            </p>

            <div className="flex flex-wrap gap-2">
              <Button
                onClick={openEnrollDialog}
                disabled={status.locked}
                variant={status.enrolled ? "outline" : "default"}
              >
                <ScanFace className="h-4 w-4" aria-hidden="true" />
                {status.enrolled
                  ? t("profile.face.reEnroll")
                  : t("profile.face.enroll")}
              </Button>
              {status.enrolled && (
                <Button
                  variant="outline"
                  className="border-destructive/30 text-destructive hover:border-destructive/50 hover:text-destructive"
                  onClick={openDeleteDialog}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  {t("profile.face.delete")}
                </Button>
              )}
            </div>
          </>
        )}
      </CardContent>

      <Dialog open={enrollOpen} onOpenChange={handleEnrollOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {needsPassword
                ? t("profile.face.reEnrollTitle")
                : t("profile.face.enrollTitle")}
            </DialogTitle>
            <DialogDescription>
              {needsPassword
                ? t("profile.face.reEnrollDesc")
                : t("profile.face.enrollDesc")}
            </DialogDescription>
          </DialogHeader>

          {challenge ? (
            <div className="space-y-3">
              <FaceCameraPanel
                key={challenge.challengeId}
                challengeId={challenge.challengeId}
                actions={challenge.actions}
                onSubmit={handleEnrollSubmit}
              />
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setChallenge(null);
                    setDialogError("");
                  }}
                >
                  {t("profile.face.cancel")}
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-4">
              {needsPassword && (
                <div className="grid gap-2">
                  <Label htmlFor="face-current-password">
                    {t("profile.face.passwordLabel")}
                  </Label>
                  <Input
                    id="face-current-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={t("profile.face.passwordPlaceholder")}
                  />
                </div>
              )}

              {needsConsent ? (
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-secondary/40 p-3">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)]"
                    checked={consent}
                    onChange={(event) => setConsent(event.target.checked)}
                  />
                  <span className="space-y-1 text-sm">
                    <span className="block font-medium text-foreground">
                      {t("face.gate.consentLabel")}
                    </span>
                    <span className="block text-xs leading-5 text-muted-foreground">
                      {t("face.gate.consentNote")}
                    </span>
                  </span>
                </label>
              ) : (
                <p className="flex items-start gap-2 rounded-lg border border-border bg-secondary/40 p-3 text-xs leading-5 text-muted-foreground">
                  <KeyRound
                    className="mt-0.5 h-4 w-4 shrink-0 text-primary-strong"
                    aria-hidden="true"
                  />
                  <span>{t("face.gate.consentNote")}</span>
                </p>
              )}

              {dialogError && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  {dialogError}
                </p>
              )}

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => handleEnrollOpenChange(false)}
                >
                  {t("profile.face.cancel")}
                </Button>
                <Button
                  onClick={() => void handleStartEnroll()}
                  disabled={isPreparing}
                >
                  {isPreparing && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  {isPreparing
                    ? t("profile.face.preparing")
                    : t("profile.face.startEnroll")}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("profile.face.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("profile.face.deleteDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="face-delete-password">
              {t("profile.face.passwordLabel")}
            </Label>
            <Input
              id="face-delete-password"
              type="password"
              autoComplete="current-password"
              value={deletePassword}
              onChange={(event) => setDeletePassword(event.target.value)}
              placeholder={t("profile.face.passwordPlaceholder")}
            />
            {deleteError && (
              <p role="alert" className="text-sm text-destructive">
                {deleteError}
              </p>
            )}
          </div>
          <AlertDialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              disabled={isDeleting}
            >
              {t("profile.face.cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={isDeleting}
            >
              {isDeleting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {isDeleting
                ? t("profile.face.deleting")
                : t("profile.face.deleteConfirm")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
