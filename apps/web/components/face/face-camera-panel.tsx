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
import {
  createFaceLivenessTracker,
  type FaceLivenessTracker,
} from "@/lib/face/face-liveness";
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
const CAPTURE_MIN_INTERVAL_MS = 120;
const LIVENESS_MIN_FRAME_MS = 45;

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
    let tracker: FaceLivenessTracker | null = null;
    let faceapi: Awaited<ReturnType<typeof loadFaceModels>> | null = null;
    let faceModelsPromise: Promise<Awaited<
      ReturnType<typeof loadFaceModels>
    > | null> | null = null;

    const done = new Set<FaceAction>();
    let blinkClosed = false;
    let blinkClosedAt = 0;
    let blinkClosedFrames = 0;
    let blinkMinEar = 0;
    let earBaseline = 0;
    let baselineFrames = 0;
    let leftFrames = 0;
    let rightFrames = 0;
    let capturing = false;
    let submitted = false;
    let noFaceFrames = 0;
    let lastCaptureAt = 0;
    let captureFrames: number[][] = [];

    const stopCamera = () => {
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      if (videoRef.current) videoRef.current.srcObject = null;
    };

    const scheduleNext = (delay = 0) => {
      if (cancelled) return;
      timer = window.setTimeout(() => {
        void processFrame();
      }, delay);
    };

    const fail = (kind: CaptureError) => {
      if (cancelled) return;
      setErrorKind(kind);
      setPhase("error");
      stopCamera();
    };

    const processFrame = async () => {
      if (cancelled) return;
      const video = videoRef.current;
      if (!video) return;
      const startedAt = performance.now();

      if (!capturing) {
        if (!tracker) return;
        const aspect = (video.videoWidth || 640) / (video.videoHeight || 480);
        const frame = await tracker.process(video, aspect);
        if (cancelled) return;

        if (!frame) {
          noFaceFrames += 1;
          if (noFaceFrames >= 4) setShowAlignHint(true);
          scheduleNext(
            Math.max(
              0,
              LIVENESS_MIN_FRAME_MS - (performance.now() - startedAt),
            ),
          );
          return;
        }
        noFaceFrames = 0;
        setShowAlignHint((current) => (current ? false : current));

        if (frame.ear > 0.03 && frame.ear < 0.6) {
          if (earBaseline === 0) {
            earBaseline = frame.ear;
          } else if (frame.ear > earBaseline) {
            earBaseline += (frame.ear - earBaseline) * 0.25;
          } else {
            earBaseline = Math.max(frame.ear, earBaseline * 0.998);
          }
          earBaseline = Math.min(0.5, Math.max(0.08, earBaseline));
          baselineFrames += 1;
        }

        if (
          actions.includes("blink") &&
          !done.has("blink") &&
          baselineFrames >= 3 &&
          earBaseline >= 0.15
        ) {
          const closedThreshold = Math.max(
            FACE_LIVENESS.blinkClosedFloor,
            earBaseline * FACE_LIVENESS.blinkClosedRatio,
          );
          const openThreshold = Math.max(
            closedThreshold + FACE_LIVENESS.blinkOpenMinDelta,
            earBaseline * FACE_LIVENESS.blinkOpenRatio,
          );
          const deepThreshold = Math.max(
            FACE_LIVENESS.blinkClosedFloor,
            earBaseline * FACE_LIVENESS.blinkDeepRatio,
          );
          if (!blinkClosed) {
            if (frame.ear <= closedThreshold) {
              blinkClosed = true;
              blinkClosedAt = performance.now();
              blinkClosedFrames = 1;
              blinkMinEar = frame.ear;
            }
          } else if (frame.ear >= openThreshold) {
            blinkClosed = false;
            // Chấp nhận blink 1 khung nếu mí khép rất sâu, còn nếu chỉ
            // khép vừa phải thì cần ít nhất 2 khung để tránh nhiễu landmark.
            if (blinkClosedFrames >= 2 || blinkMinEar <= deepThreshold) {
              done.add("blink");
              setDoneActions(Array.from(done));
            }
          } else if (performance.now() - blinkClosedAt > 3000) {
            blinkClosed = false;
          } else if (frame.ear <= closedThreshold) {
            blinkClosedFrames += 1;
            blinkMinEar = Math.min(blinkMinEar, frame.ear);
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
          leftFrames = 0;
          rightFrames = 0;
          setPhase("capturing");
          setCaptureCount(0);
          scheduleNext(0);
          return;
        }
      } else {
        if (!faceapi) {
          if (!faceModelsPromise) {
            faceModelsPromise = loadFaceModels().catch(() => null);
          }
          const loaded = await faceModelsPromise;
          if (cancelled) return;
          if (!loaded) {
            fail("models");
            return;
          }
          faceapi = loaded;
        }

        let captured: Awaited<ReturnType<typeof detectFaceFrame>> = null;
        try {
          // Giai đoạn thu mẫu mới chạy thêm mạng nhận dạng để lấy descriptor.
          captured = await detectFaceFrame(faceapi, video, true);
        } catch {
          captured = null;
        }
        if (cancelled) return;

        if (captured?.descriptor && isFrontal(captured)) {
          const captureNow = performance.now();
          if (captureNow - lastCaptureAt >= CAPTURE_MIN_INTERVAL_MS) {
            lastCaptureAt = captureNow;
            captureFrames = [...captureFrames, captured.descriptor];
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
      }

      scheduleNext(
        Math.max(0, LIVENESS_MIN_FRAME_MS - (performance.now() - startedAt)),
      );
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
      faceModelsPromise = loadFaceModels().catch(() => null);
      try {
        tracker = await createFaceLivenessTracker();
      } catch {
        fail("models");
        return;
      }
      if (cancelled) {
        try {
          tracker.close();
        } catch {
          // ignore
        }
        return;
      }

      setPhase("prompt");
      scheduleNext();
    };

    void boot();

    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
      stopCamera();
      try {
        tracker?.close();
      } catch {
        // ignore
      }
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
