"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Loader2,
  ScanFace,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/language-provider";
import type { TranslationKey } from "@/lib/i18n";
import {
  averageDescriptors,
  detectFaceFrame,
  FACE_LIVENESS,
  isFrontal,
  loadFaceModels,
} from "@/lib/face/face-engine";
import type { FaceAction } from "@/lib/face/face-client";

type CapturePhase =
  | "starting"
  | "loadingModels"
  | "prompt"
  | "capturing"
  | "submitting"
  | "done"
  | "error";

type CaptureError = "camera" | "models" | "submit";

const ACTION_LABEL_KEY: Record<FaceAction, TranslationKey> = {
  blink: "face.action.blink",
  turn_left: "face.action.turn_left",
  turn_right: "face.action.turn_right",
};

const ACTION_DONE_KEY: Record<FaceAction, TranslationKey> = {
  blink: "face.capture.done.blink",
  turn_left: "face.capture.done.turn_left",
  turn_right: "face.capture.done.turn_right",
};

const REQUIRED_FRAMES = 4;
const CAPTURE_MIN_INTERVAL_MS = 140;

interface FaceCameraPanelProps {
  challengeId: string;
  actions: FaceAction[];
  onSubmit: (payload: {
    descriptor: number[];
    performedActions: FaceAction[];
  }) => Promise<void>;
}

export function FaceCameraPanel({
  challengeId,
  actions,
  onSubmit,
}: FaceCameraPanelProps) {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const onSubmitRef = useRef(onSubmit);
  const [phase, setPhase] = useState<CapturePhase>("starting");
  const [errorKind, setErrorKind] = useState<CaptureError | null>(null);
  const [doneActions, setDoneActions] = useState<FaceAction[]>([]);
  const [captureCount, setCaptureCount] = useState(0);
  const [showAlignHint, setShowAlignHint] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    onSubmitRef.current = onSubmit;
  }, [onSubmit]);

  const retry = () => {
    setPhase("starting");
    setErrorKind(null);
    setDoneActions([]);
    setCaptureCount(0);
    setShowAlignHint(false);
    setAttempt((value) => value + 1);
  };

  useEffect(() => {
    let cancelled = false;
    let timer: number | null = null;
    let stream: MediaStream | null = null;
    let faceapi: Awaited<ReturnType<typeof loadFaceModels>> | null = null;

    const done = new Set<FaceAction>();
    let blinkClosed = false;
    let leftFrames = 0;
    let rightFrames = 0;
    let capturing = false;
    let submitted = false;
    let noFaceFrames = 0;
    let lastFrameAt = 0;
    let lastCaptureAt = 0;
    let captureFrames: number[][] = [];

    const stopCamera = () => {
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      if (videoRef.current) videoRef.current.srcObject = null;
    };

    const scheduleNext = () => {
      if (cancelled) return;
      timer = window.setTimeout(() => {
        void processFrame();
      }, 80);
    };

    const fail = (kind: CaptureError) => {
      if (cancelled) return;
      setErrorKind(kind);
      setPhase("error");
      stopCamera();
    };

    const processFrame = async () => {
      if (cancelled || !faceapi || !videoRef.current) return;
      const now = performance.now();
      if (now - lastFrameAt < 110) {
        scheduleNext();
        return;
      }
      lastFrameAt = now;

      let frame = null;
      try {
        frame = await detectFaceFrame(faceapi, videoRef.current);
      } catch {
        frame = null;
      }
      if (cancelled) return;

      if (!frame) {
        noFaceFrames += 1;
        if (noFaceFrames >= 4) setShowAlignHint(true);
        scheduleNext();
        return;
      }
      noFaceFrames = 0;
      setShowAlignHint((current) => (current ? false : current));

      if (!capturing) {
        if (frame.ear < FACE_LIVENESS.blinkClosedThreshold) {
          blinkClosed = true;
        } else if (
          blinkClosed &&
          frame.ear > FACE_LIVENESS.blinkOpenThreshold
        ) {
          blinkClosed = false;
          if (
            actions.includes("blink") &&
            !done.has("blink")
          ) {
            done.add("blink");
            setDoneActions(Array.from(done));
          }
        }

        if (frame.yaw > FACE_LIVENESS.turnThreshold) {
          leftFrames += 1;
          rightFrames = 0;
        } else if (frame.yaw < -FACE_LIVENESS.turnThreshold) {
          rightFrames += 1;
          leftFrames = 0;
        } else {
          leftFrames = 0;
          rightFrames = 0;
        }

        if (
          leftFrames >= 2 &&
          actions.includes("turn_left") &&
          !done.has("turn_left")
        ) {
          done.add("turn_left");
          setDoneActions(Array.from(done));
        }
        if (
          rightFrames >= 2 &&
          actions.includes("turn_right") &&
          !done.has("turn_right")
        ) {
          done.add("turn_right");
          setDoneActions(Array.from(done));
        }

        if (actions.every((action) => done.has(action))) {
          capturing = true;
          setPhase("capturing");
          setCaptureCount(0);
        }
      } else if (isFrontal(frame)) {
        const captureNow = performance.now();
        if (captureNow - lastCaptureAt >= CAPTURE_MIN_INTERVAL_MS) {
          lastCaptureAt = captureNow;
          captureFrames = [...captureFrames, frame.descriptor];
          setCaptureCount(captureFrames.length);

          if (captureFrames.length >= REQUIRED_FRAMES && !submitted) {
            submitted = true;
            setPhase("submitting");
            const descriptor = averageDescriptors(captureFrames);
            const performedActions = actions.filter((action) =>
              done.has(action),
            );
            try {
              await onSubmitRef.current({ descriptor, performedActions });
              if (!cancelled) {
                setPhase("done");
                stopCamera();
              }
            } catch {
              fail("submit");
            }
            return;
          }
        }
      }

      scheduleNext();
    };

    const boot = async () => {
      const video = videoRef.current;
      if (!video) return;

      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("camera unavailable");
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.srcObject = stream;
        video.muted = true;
        video.playsInline = true;
        await video.play().catch(() => undefined);
      } catch {
        fail("camera");
        return;
      }

      setPhase("loadingModels");
      try {
        faceapi = await loadFaceModels();
      } catch {
        fail("models");
        return;
      }
      if (cancelled) return;

      setPhase("prompt");
      scheduleNext();
    };

    void boot();

    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challengeId, actions, attempt]);

  const activeAction = actions.find(
    (action) => !doneActions.includes(action),
  );
  const isBusy =
    phase === "starting" ||
    phase === "loadingModels" ||
    phase === "submitting" ||
    phase === "done";

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-secondary">
        <video
          ref={videoRef}
          className="h-full w-full scale-x-[-1] object-cover"
          autoPlay
          muted
          playsInline
          aria-label={t("face.capture.videoLabel")}
        />

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-[74%] w-[52%] rounded-full border-2 border-primary/80" />
        </div>

        {phase === "prompt" && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
            <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-black/75 px-3 py-2 text-xs font-medium text-white">
              <ScanFace className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <span>
                {showAlignHint || !activeAction
                  ? t("face.capture.prompt.align")
                  : t(`face.capture.prompt.${activeAction}` as TranslationKey)}
              </span>
            </div>
          </div>
        )}

        {phase === "capturing" && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
            <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-black/75 px-3 py-2 text-xs font-medium text-white">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-gold" aria-hidden="true" />
              <span>{t("face.capture.prompt.capturing")}</span>
              <span className="font-mono text-gold">
                {captureCount}/{REQUIRED_FRAMES}
              </span>
            </div>
          </div>
        )}

        {isBusy && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 px-4 text-center text-white">
            <Loader2
              className="h-7 w-7 animate-spin text-gold"
              aria-hidden="true"
            />
            <p className="text-sm font-medium">
              {phase === "starting"
                ? t("face.capture.startingCamera")
                : phase === "loadingModels"
                  ? t("face.capture.loadingModels")
                  : phase === "submitting"
                    ? t("face.capture.submitting")
                    : t("face.capture.doneMessage")}
            </p>
          </div>
        )}

        {phase === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/80 px-5 text-center text-white">
            <AlertTriangle
              className="h-7 w-7 text-gold"
              aria-hidden="true"
            />
            <p className="text-sm font-medium leading-6">
              {errorKind === "camera"
                ? t("face.capture.cameraError")
                : errorKind === "models"
                  ? t("face.capture.modelError")
                  : t("face.capture.submitError")}
            </p>
            <Button size="sm" variant="secondary" onClick={retry}>
              {t("face.gate.retry")}
            </Button>
          </div>
        )}
      </div>

      <ul className="grid gap-2 sm:grid-cols-2">
        {actions.map((action) => {
          const complete = doneActions.includes(action);
          return (
            <li
              key={action}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                complete
                  ? "border-primary/40 bg-primary/10 text-primary-strong"
                  : "border-border bg-secondary/40 text-muted-foreground"
              }`}
            >
              {complete ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Circle className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {complete ? t(ACTION_DONE_KEY[action]) : t(ACTION_LABEL_KEY[action])}
              </span>
            </li>
          );
        })}
      </ul>

      <p className="text-xs leading-5 text-muted-foreground">
        {t("face.capture.livenessHint")}
      </p>
    </div>
  );
}
