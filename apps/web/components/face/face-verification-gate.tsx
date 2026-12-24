"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Loader2,
  ScanFace,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useI18n } from "@/components/providers/language-provider";
import { formatDateTime } from "@/lib/format";
import {
  createFaceChallenge,
  enrollFace,
  fetchFaceStatus,
  getDeviceId,
  getDeviceLabel,
  startAiSessionLease,
  verifyFace,
  type AiSessionLeaseStart,
  type FaceChallenge,
  type FaceStatus,
} from "@/lib/face/face-client";
import { getFaceErrorMessage } from "@/lib/face/face-errors";
import { FaceCameraPanel } from "@/components/face/face-camera-panel";

interface FaceVerificationGateProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVerified: (lease: AiSessionLeaseStart) => void;
}

export function FaceVerificationGate({
  open,
  onOpenChange,
  onVerified,
}: FaceVerificationGateProps) {
  const { t, locale } = useI18n();

  const [status, setStatus] = useState<FaceStatus | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [statusError, setStatusError] = useState(false);
  const [consent, setConsent] = useState(false);
  const [challenge, setChallenge] = useState<FaceChallenge | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const openRef = useRef(open);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const resetState = useCallback(() => {
    setStatus(null);
    setStatusError(false);
    setConsent(false);
    setChallenge(null);
    setIsPreparing(false);
    setErrorMessage("");
  }, []);

  const loadStatus = useCallback(async () => {
    setIsLoadingStatus(true);
    setStatusError(false);
    try {
      const next = await fetchFaceStatus();
      setStatus(next);
    } catch {
      setStatusError(true);
    } finally {
      setIsLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    resetState();
    void loadStatus();
  }, [open, resetState, loadStatus]);

  const handleOpenChange = (next: boolean) => {
    if (!next) resetState();
    onOpenChange(next);
  };

  const handleStart = async () => {
    if (!status) return;
    setErrorMessage("");
    if (!status.enrolled && !consent) {
      setErrorMessage(t("face.gate.consentRequired"));
      return;
    }
    setIsPreparing(true);
    try {
      const nextChallenge = await createFaceChallenge();
      setChallenge(nextChallenge);
    } catch (error) {
      setErrorMessage(
        getFaceErrorMessage(error, t, locale, { context: "session" }),
      );
    } finally {
      setIsPreparing(false);
    }
  };

  const handlePanelSubmit = async (payload: {
    descriptor: number[];
    performedActions: string[];
  }) => {
    if (!challenge || !status) return;
    const deviceId = getDeviceId();
    setErrorMessage("");
    try {
      let verificationToken: string | null = null;

      if (status.enrolled) {
        const result = await verifyFace({
          challengeId: challenge.challengeId,
          challengeToken: challenge.challengeToken,
          descriptor: payload.descriptor,
          performedActions: payload.performedActions,
          deviceId,
        });
        verificationToken = result.verificationToken;
      } else {
        const result = await enrollFace({
          challengeId: challenge.challengeId,
          challengeToken: challenge.challengeToken,
          descriptor: payload.descriptor,
          performedActions: payload.performedActions,
          consentAccepted: true,
          consentVersion: status.consentVersion,
          deviceId,
        });
        verificationToken = result.verificationToken;
      }

      if (!verificationToken) {
        throw new Error("Missing verification token");
      }

      const lease = await startAiSessionLease({
        verificationToken,
        deviceId,
        deviceLabel: getDeviceLabel(),
      });

      resetState();
      onVerified(lease);
      onOpenChange(false);
    } catch (error) {
      setChallenge(null);
      setErrorMessage(
        getFaceErrorMessage(error, t, locale, { context: "session" }),
      );
      void loadStatus();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScanFace
              className="h-5 w-5 text-primary-strong"
              aria-hidden="true"
            />
            {status?.enrolled
              ? t("face.gate.titleVerify")
              : t("face.gate.titleEnroll")}
          </DialogTitle>
          <DialogDescription>
            {status?.enrolled
              ? t("face.gate.descVerify")
              : t("face.gate.descEnroll")}
          </DialogDescription>
        </DialogHeader>

        {isLoadingStatus ? (
          <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {t("face.gate.preparing")}
          </p>
        ) : statusError || !status ? (
          <div className="space-y-3">
            <p className="text-sm text-destructive">
              {t("face.gate.loadError")}
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => handleOpenChange(false)}>
                {t("face.gate.close")}
              </Button>
              <Button onClick={() => void loadStatus()}>
                {t("face.gate.retry")}
              </Button>
            </DialogFooter>
          </div>
        ) : status.locked ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-destructive"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-destructive">
                  {t("face.gate.lockedTitle")}
                </p>
                <p className="text-sm leading-6 text-muted-foreground">
                  {status.lockedUntil
                    ? t("face.gate.lockedDesc", {
                        time: formatDateTime(status.lockedUntil, locale),
                      })
                    : t("face.gate.lockedTitle")}
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => handleOpenChange(false)}>
                {t("face.gate.close")}
              </Button>
            </DialogFooter>
          </div>
        ) : challenge ? (
          <div className="space-y-3">
            <FaceCameraPanel
              key={challenge.challengeId}
              challengeId={challenge.challengeId}
              actions={challenge.actions}
              onSubmit={handlePanelSubmit}
            />
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setChallenge(null);
                  setErrorMessage("");
                }}
              >
                {t("face.gate.close")}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4">
            {status.enrolled ? (
              <p className="flex items-start gap-2 rounded-lg border border-border bg-secondary/40 p-3 text-xs leading-5 text-muted-foreground">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary-strong"
                  aria-hidden="true"
                />
                <span>{t("face.gate.consentNote")}</span>
              </p>
            ) : (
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
            )}

            {errorMessage && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {errorMessage}
              </p>
            )}

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                {t("face.gate.close")}
              </Button>
              <Button
                onClick={() => void handleStart()}
                disabled={isPreparing}
              >
                {isPreparing && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                {isPreparing
                  ? t("face.gate.preparing")
                  : status.enrolled
                    ? t("face.gate.startVerify")
                    : t("face.gate.startEnroll")}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
