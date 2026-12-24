"use client";

import { useState, useEffect, useCallback, useRef, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  createRepCounter,
  type RepCounter,
} from "@/lib/exercise-analyzer";
import { workoutPrograms, exercises, Exercise } from "@/lib/workout-data";
import { getCurrentUser } from "@/lib/user-store";
import { AICoachPaywall } from "./AICoachPaywall";
import { FaceVerificationGate } from "@/components/face/face-verification-gate";
import {
  endAiSessionLease,
  getApiErrorCode,
  heartbeatAiSessionLease,
  type AiSessionLeaseStart,
} from "@/lib/face/face-client";
import { useSubscriptionValidity } from "@/hooks/useSubscription";
import { usePlanExercises } from "@/hooks/usePrograms";
import { useCompleteDay } from "@/hooks/useEnrollments";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useI18n } from "@/components/providers/language-provider";
import type { TranslationKey } from "@/lib/i18n";
import { secondsLabel } from "@/lib/workout-labels";
import {
  playExerciseComplete,
  playRepTick,
  playRestEnd,
  playSetComplete,
  unlockWorkoutAudio,
} from "@/lib/workout-sounds";
import {
  Play,
  Pause,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  PartyPopper,
  Timer,
  Dumbbell,
  CameraOff,
  Loader2,
  Sparkles,
  ScanFace,
  SwitchCamera,
  Maximize,
  Minimize,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Kiểu bài tập được hỗ trợ
// ---------------------------------------------------------------------------
type ExerciseType =
  | "pullup"
  | "pushup"
  | "squat"
  | "lunge"
  | "situp"
  | "glutebridge"
  | "mountainclimber"
  | "highknees"
  | "jumpingjack"
  | "unknown";

const exTypeKeys: Record<ExerciseType, TranslationKey> = {
  pullup: "aiCoach.exType.pullup",
  pushup: "aiCoach.exType.pushup",
  squat: "aiCoach.exType.squat",
  lunge: "aiCoach.exType.lunge",
  situp: "aiCoach.exType.situp",
  glutebridge: "aiCoach.exType.glutebridge",
  mountainclimber: "aiCoach.exType.mountainclimber",
  highknees: "aiCoach.exType.highknees",
  jumpingjack: "aiCoach.exType.jumpingjack",
  unknown: "aiCoach.exType.unknown",
};

// Chờ tối đa 20 giây không có rep hợp lệ mới → cảnh báo 5 giây → tự tạm dừng.
// Thời gian nghỉ giữa các rep (và giữa các hiệp) không được cộng vào buổi tập.
const REP_IDLE_PAUSE_SECONDS = 20;
const REP_IDLE_WARNING_SECONDS = 15;
const HIDDEN_PAUSE_DELAY_MS = 2000;

interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility: number;
}

// Map tên bài tập từ API sang ExerciseType.
// Thứ tự kiểm tra quan trọng: "split squat"/"reverse lunge" phải vào lunge
// trước khi chạm từ khóa "squat".
function detectExerciseType(name: string): ExerciseType {
  const n = name.toLowerCase();

  if (n.includes("lunge") || n.includes("split squat") || n.includes("chùng chân") || n.includes("bước tới"))
    return "lunge";
  if (n.includes("pull") || n.includes("chin") || n.includes("xà"))
    return "pullup";
  if (
    n.includes("push") ||
    n.includes("press") ||
    n.includes("hít đất") ||
    n.includes("hit dat") ||
    n.includes("chống đẩy")
  )
    return "pushup";
  if (n.includes("squat") || n.includes("ngồi xổm"))
    return "squat";
  if (n.includes("sit-up") || n.includes("situp") || n.includes("crunch") || n.includes("gập bụng"))
    return "situp";
  if (n.includes("bridge") || n.includes("cầu hông"))
    return "glutebridge";
  if (n.includes("mountain climber") || n.includes("leo núi"))
    return "mountainclimber";
  if (n.includes("high knee") || n.includes("nâng gối") || n.includes("chạy tại chỗ"))
    return "highknees";
  if (n.includes("jumping jack") || n.includes("jumping-jack") || n.includes("nhảy dang"))
    return "jumpingjack";

  return "unknown";
}

// Config góc + skeleton theo bài.
// upThreshold: ngưỡng "gập" (metric nhỏ hơn); downThreshold: ngưỡng "duỗi".
// aggregate: gộp 2 bên — lunge/mountain climber/high knees lấy bên gập sâu hơn.
const EXERCISE_CONFIG: Record<
  ExerciseType,
  {
    upThreshold: number;
    downThreshold: number;
    skeleton: "upper" | "lower" | "core" | "none";
    angleKey: TranslationKey;
    aggregate?: "avg" | "min";
    getAngles: (lm: Landmark[]) => { left: number; right: number };
  }
> = {
  pullup: {
    upThreshold: 70,
    downThreshold: 140,
    skeleton: "upper",
    angleKey: "aiCoach.angle.elbow",
    getAngles: (lm) => ({
      left: calcAngle(lm[11], lm[13], lm[15]),
      right: calcAngle(lm[12], lm[14], lm[16]),
    }),
  },
  pushup: {
    upThreshold: 80,
    downThreshold: 145,
    skeleton: "upper",
    angleKey: "aiCoach.angle.elbow",
    getAngles: (lm) => ({
      left: calcAngle(lm[11], lm[13], lm[15]),
      right: calcAngle(lm[12], lm[14], lm[16]),
    }),
  },
  squat: {
    upThreshold: 100,
    downThreshold: 160,
    skeleton: "lower",
    angleKey: "aiCoach.angle.knee",
    getAngles: (lm) => ({
      left: calcAngle(lm[23], lm[25], lm[27]),
      right: calcAngle(lm[24], lm[26], lm[28]),
    }),
  },
  lunge: {
    upThreshold: 100,
    downThreshold: 155,
    skeleton: "lower",
    angleKey: "aiCoach.angle.knee",
    aggregate: "min",
    getAngles: (lm) => ({
      left: calcAngle(lm[23], lm[25], lm[27]),
      right: calcAngle(lm[24], lm[26], lm[28]),
    }),
  },
  situp: {
    upThreshold: 60,
    downThreshold: 80,
    skeleton: "core",
    angleKey: "aiCoach.angle.torso",
    getAngles: (lm) => {
      // Góc thân trên so với phương thẳng đứng (dựng điểm tham chiếu trên hông).
      // Nằm ngửa ~90°, ngồi dậy ~20–40°. Dùng góc hông–hông–gối sẽ trùng nhau
      // ở cả hai tư thế nên không phân biệt được.
      const upLeft = { x: lm[23].x, y: lm[23].y - 1, z: 0, visibility: 1 };
      const upRight = { x: lm[24].x, y: lm[24].y - 1, z: 0, visibility: 1 };
      return {
        left: calcAngle(upLeft, lm[23], lm[11]),
        right: calcAngle(upRight, lm[24], lm[12]),
      };
    },
  },
  glutebridge: {
    upThreshold: 140,
    downThreshold: 165,
    skeleton: "core",
    angleKey: "aiCoach.angle.hip",
    getAngles: (lm) => ({
      left: calcAngle(lm[11], lm[23], lm[25]),
      right: calcAngle(lm[12], lm[24], lm[26]),
    }),
  },
  mountainclimber: {
    upThreshold: 110,
    downThreshold: 155,
    skeleton: "lower",
    angleKey: "aiCoach.angle.knee",
    aggregate: "min",
    getAngles: (lm) => ({
      left: calcAngle(lm[23], lm[25], lm[27]),
      right: calcAngle(lm[24], lm[26], lm[28]),
    }),
  },
  highknees: {
    upThreshold: 115,
    downThreshold: 150,
    skeleton: "lower",
    angleKey: "aiCoach.angle.knee",
    aggregate: "min",
    getAngles: (lm) => ({
      left: calcAngle(lm[23], lm[25], lm[27]),
      right: calcAngle(lm[24], lm[26], lm[28]),
    }),
  },
  jumpingjack: {
    upThreshold: 50,
    downThreshold: 120,
    skeleton: "upper",
    angleKey: "aiCoach.angle.arm",
    getAngles: (lm) => ({
      // Góc hông–vai–cổ tay: tay xuôi ~10°, tay qua đầu ~170°
      left: calcAngle(lm[23], lm[11], lm[15]),
      right: calcAngle(lm[24], lm[12], lm[16]),
    }),
  },
  unknown: {
    upThreshold: 80,
    downThreshold: 145,
    skeleton: "upper",
    angleKey: "aiCoach.angle.elbow",
    getAngles: (lm) => ({
      left: calcAngle(lm[11], lm[13], lm[15]),
      right: calcAngle(lm[12], lm[14], lm[16]),
    }),
  },
};

function combineAngles(
  cfg: (typeof EXERCISE_CONFIG)[ExerciseType],
  angles: { left: number; right: number },
): number {
  return cfg.aggregate === "min"
    ? Math.min(angles.left, angles.right)
    : (angles.left + angles.right) / 2;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function calcAngle(a: Landmark, b: Landmark, c: Landmark): number {
  if (!a || !b || !c) return 0;
  const ab = [a.x - b.x, a.y - b.y];
  const cb = [c.x - b.x, c.y - b.y];
  const dot = ab[0] * cb[0] + ab[1] * cb[1];
  const magAB = Math.sqrt(ab[0] ** 2 + ab[1] ** 2);
  const magCB = Math.sqrt(cb[0] ** 2 + cb[1] ** 2);
  if (magAB === 0 || magCB === 0) return 0;
  const cos = Math.max(-1, Math.min(1, dot / (magAB * magCB)));
  return (Math.acos(cos) * 180) / Math.PI;
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement("script");
    s.src = src;
    s.crossOrigin = "anonymous";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Failed to load: " + src));
    document.head.appendChild(s);
  });
}

// Bản 0.5.x hiện trả kết quả rỗng (chỉ có `image`, không có poseLandmarks)
// trên Chrome mới → pin 0.4.1633558788 vì bản này vẫn trả đủ 33 landmark.
const MEDIAPIPE_CDN =
  "https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.4.1633558788";

// ---------------------------------------------------------------------------
// Skeleton drawing
// ---------------------------------------------------------------------------
function drawSkeleton(
  landmarks: Landmark[],
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  skeletonType: "upper" | "lower" | "core" | "none",
  phase: "idle" | "up" | "down"
) {
  // Màu vẽ canvas: CanvasRenderingContext2D không đọc được CSS var.
  const BONE_COLOR =
    phase === "up" ? "#e5b33a" : phase === "down" ? "#f4eee2" : "#cbc1af"; // ui-audit-ignore

  // Một số bản MediaPipe không trả `visibility` cho poseLandmarks → coi như hiển thị.
  const vis = (i: number) => (landmarks[i]?.visibility ?? 1) > 0.25;
  const px = (i: number) => landmarks[i].x * w;
  const py = (i: number) => landmarks[i].y * h;

  const drawBone = (from: number, to: number, width: number, alpha: number) => {
    if (!vis(from) || !vis(to)) return;
    ctx.lineCap = "round";
    // glow
    ctx.beginPath();
    ctx.moveTo(px(from), py(from));
    ctx.lineTo(px(to), py(to));
    ctx.strokeStyle = BONE_COLOR + "33";
    ctx.lineWidth = width + 5;
    ctx.stroke();
    // bone
    ctx.beginPath();
    ctx.moveTo(px(from), py(from));
    ctx.lineTo(px(to), py(to));
    ctx.strokeStyle =
      BONE_COLOR + Math.round(alpha * 255).toString(16).padStart(2, "0");
    ctx.lineWidth = width;
    ctx.stroke();
  };

  const drawJoint = (i: number, r: number, primary: boolean) => {
    if (!vis(i)) return;
    const x = px(i),
      y = py(i);
    // glow ring
    ctx.beginPath();
    ctx.arc(x, y, r + 3, 0, Math.PI * 2);
    ctx.fillStyle = BONE_COLOR + "22";
    ctx.fill();
    // fill
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = primary ? BONE_COLOR : "#a89ef9"; // ui-audit-ignore
    ctx.fill();
    // inner dot
    ctx.beginPath();
    ctx.arc(x, y, r * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff99"; // ui-audit-ignore
    ctx.fill();
  };

  // ── Bộ xương nền toàn thân (luôn hiển thị) ──
  const BASE = 0.5;
  // thân
  drawBone(11, 12, 2, BASE);
  drawBone(11, 23, 2, BASE);
  drawBone(12, 24, 2, BASE);
  drawBone(23, 24, 2, BASE);
  // tay
  drawBone(11, 13, 2, BASE);
  drawBone(13, 15, 2, BASE);
  drawBone(12, 14, 2, BASE);
  drawBone(14, 16, 2, BASE);
  // bàn tay
  drawBone(15, 17, 1.5, BASE * 0.8);
  drawBone(15, 19, 1.5, BASE * 0.8);
  drawBone(16, 18, 1.5, BASE * 0.8);
  drawBone(16, 20, 1.5, BASE * 0.8);
  // chân
  drawBone(23, 25, 2, BASE);
  drawBone(25, 27, 2, BASE);
  drawBone(27, 31, 1.5, BASE * 0.85);
  drawBone(24, 26, 2, BASE);
  drawBone(26, 28, 2, BASE);
  drawBone(28, 32, 1.5, BASE * 0.85);

  // đầu + cổ
  if (vis(7) && vis(8)) {
    const cx = (px(7) + px(8)) / 2;
    const cy = (py(7) + py(8)) / 2;
    const r = Math.max(6, Math.hypot(px(7) - px(8), py(7) - py(8)) / 2);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = BONE_COLOR + "88";
    ctx.lineWidth = 2;
    ctx.stroke();

    if (vis(11) && vis(12)) {
      ctx.beginPath();
      ctx.moveTo((px(11) + px(12)) / 2, (py(11) + py(12)) / 2);
      ctx.lineTo(cx, cy);
      ctx.strokeStyle = BONE_COLOR + "88";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // ── Nhấn mạnh phần cơ thể mà bài tập đang phân tích ──
  if (skeletonType === "upper") {
    drawBone(11, 13, 3.5, 1.0);
    drawBone(13, 15, 3, 1.0);
    drawBone(12, 14, 3.5, 1.0);
    drawBone(14, 16, 3, 1.0);

    drawJoint(11, 6.5, true);
    drawJoint(12, 6.5, true);
    drawJoint(13, 5.5, false);
    drawJoint(14, 5.5, false);
    drawJoint(15, 4.5, false);
    drawJoint(16, 4.5, false);
  } else if (skeletonType === "lower") {
    drawBone(23, 25, 3.5, 1.0);
    drawBone(25, 27, 3, 1.0);
    drawBone(24, 26, 3.5, 1.0);
    drawBone(26, 28, 3, 1.0);

    drawJoint(23, 6.5, true);
    drawJoint(24, 6.5, true);
    drawJoint(25, 5.5, false);
    drawJoint(26, 5.5, false);
    drawJoint(27, 4.5, false);
    drawJoint(28, 4.5, false);
  } else if (skeletonType === "core") {
    drawBone(11, 23, 3.5, 1.0);
    drawBone(12, 24, 3.5, 1.0);
    drawBone(23, 25, 3, 1.0);
    drawBone(24, 26, 3, 1.0);

    drawJoint(11, 5.5, false);
    drawJoint(12, 5.5, false);
    drawJoint(23, 6.5, true);
    drawJoint(24, 6.5, true);
    drawJoint(25, 5.5, false);
    drawJoint(26, 5.5, false);
  }
}

// ---------------------------------------------------------------------------
// Hook: useMediaPipePose  (thay thế useYOLOPose)
// ---------------------------------------------------------------------------
type CameraErrorCode =
  | "insecure"
  | "permission"
  | "notFound"
  | "busy"
  | "load"
  | "unknown";

function resolveCameraError(err: unknown): CameraErrorCode {
  const name = (err as { name?: string })?.name ?? "";
  const message = (err as { message?: string })?.message ?? "";

  if (message === "insecure") return "insecure";
  if (message.startsWith("Failed to load")) return "load";
  if (name === "NotAllowedError" || name === "PermissionDeniedError")
    return "permission";
  if (name === "NotFoundError" || name === "DevicesNotFoundError")
    return "notFound";
  if (name === "NotReadableError" || name === "TrackStartError") return "busy";
  return "unknown";
}

const cameraErrorKeys: Record<CameraErrorCode, TranslationKey> = {
  insecure: "aiCoach.cameraError.insecure",
  permission: "aiCoach.cameraError.permission",
  notFound: "aiCoach.cameraError.notFound",
  busy: "aiCoach.cameraError.busy",
  load: "aiCoach.cameraError.load",
  unknown: "aiCoach.cameraError.unknown",
};

type CameraFacing = "user" | "environment";

const MOBILE_UA = /Android|iPhone|iPad|iPod/i;

function defaultFacingMode(): CameraFacing {
  if (typeof navigator === "undefined") return "user";
  return MOBILE_UA.test(navigator.userAgent) ? "environment" : "user";
}

function useMediaPipePose() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const poseRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const sessionRef = useRef(0);
  const startingRef = useRef(false);
  const facingModeRef = useRef<CameraFacing>("user");

  const [isDetecting, setIsDetecting] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<CameraErrorCode | null>(null);
  const [facingMode, setFacingMode] = useState<CameraFacing>("user");
  const [canSwitchCamera, setCanSwitchCamera] = useState(false);

  // Chọn camera mặc định sau khi mount để không lệch với HTML render ở server:
  // điện thoại mở camera sau, desktop mở webcam trước.
  useEffect(() => {
    const initial = defaultFacingMode();
    facingModeRef.current = initial;
    setFacingMode(initial);
  }, []);

  // Callback được gọi mỗi frame — component truyền vào qua setter
  const onResultsRef = useRef<((lm: Landmark[]) => void) | null>(null);

  const setOnResults = useCallback((fn: (lm: Landmark[]) => void) => {
    onResultsRef.current = fn;
  }, []);

  const startDetection = useCallback(async () => {
    if (streamRef.current || startingRef.current) return;

    startingRef.current = true;
    const session = ++sessionRef.current;
    setError(null);
    setIsStarting(true);

    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        throw new Error("insecure");
      }

      await loadScript(`${MEDIAPIPE_CDN}/pose.js`);
      if (session !== sessionRef.current) return;

      const win = window as any;
      if (!win.Pose) throw new Error("Failed to load MediaPipe Pose");

      const pose = new win.Pose({
        locateFile: (file: string) => `${MEDIAPIPE_CDN}/${file}`,
      });
      pose.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        enableSegmentation: false,
        minDetectionConfidence: 0.6,
        minTrackingConfidence: 0.6,
      });
      pose.onResults((results: any) => {
        const landmarks: Landmark[] = results.poseLandmarks ?? [];
        // Camera trước hiển thị lật gương → lật x để skeleton khớp với video.
        // Camera sau giữ nguyên toạ độ để chuyển động không bị ngược.
        const output =
          facingModeRef.current === "user"
            ? landmarks.map((point) => ({ ...point, x: 1 - point.x }))
            : landmarks;
        onResultsRef.current?.(output);
      });
      poseRef.current = pose;

      const video = videoRef.current;
      if (!video) throw new Error("Video element not found");

      // Điện thoại mặc định camera sau, desktop dùng webcam trước.
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: facingModeRef.current,
        },
      });

      // Component đã unmount/stop trong lúc xin quyền → trả camera lại
      if (session !== sessionRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      video.srcObject = stream;
      video.muted = true;
      await video.play();

      // Sau khi đã có quyền mới đọc được danh sách thiết bị. Trên điện thoại
      // luôn hiện nút (máy gần như chắc chắn có camera trước + sau); desktop
      // chỉ hiện khi thật sự có từ 2 webcam để tránh nút vô dụng.
      void navigator.mediaDevices
        .enumerateDevices()
        .then((devices) => {
          if (session !== sessionRef.current) return;
          const cameras = devices.filter(
            (device) => device.kind === "videoinput",
          );
          setCanSwitchCamera(
            cameras.length > 1 || MOBILE_UA.test(navigator.userAgent),
          );
        })
        .catch(() => {
          // Trình duyệt cũ không trả danh sách — vẫn cho điện thoại đổi camera.
          setCanSwitchCamera(MOBILE_UA.test(navigator.userAgent));
        });

      if (session !== sessionRef.current) return;

      // Vòng lặp gửi frame — thay cho MediaPipe Camera để tránh mở 2 stream
      const pumpFrames = async () => {
        if (session !== sessionRef.current) return;
        const currentVideo = videoRef.current;
        if (currentVideo && currentVideo.readyState >= 2) {
          try {
            await pose.send({ image: currentVideo });
          } catch (err) {
            if (session === sessionRef.current) {
              console.error("[MediaPipe] send frame failed:", err);
            }
          }
        }
        if (session === sessionRef.current) {
          rafRef.current = requestAnimationFrame(pumpFrames);
        }
      };
      rafRef.current = requestAnimationFrame(pumpFrames);
      setIsDetecting(true);
    } catch (err) {
      console.error("[MediaPipe]", err);
      if (session === sessionRef.current) {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        try {
          poseRef.current?.close?.();
        } catch {
          // ignore
        }
        poseRef.current = null;
        setIsDetecting(false);
        setError(resolveCameraError(err));
      }
    } finally {
      if (session === sessionRef.current) {
        startingRef.current = false;
        setIsStarting(false);
      }
    }
  }, []);

  const stopDetection = useCallback(() => {
    sessionRef.current += 1;
    startingRef.current = false;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;

    const video = videoRef.current;
    if (video) video.srcObject = null;

    try {
      poseRef.current?.close?.();
    } catch {
      // ignore
    }
    poseRef.current = null;

    setIsDetecting(false);
    setIsStarting(false);
  }, []);

  /**
   * Đổi camera trước/sau. MediaPipe được khởi tạo lại nhưng state bài tập
   * (số rep, hiệp, thời gian) nằm ngoài hook nên không bị reset.
   */
  const switchCamera = useCallback(async () => {
    if (startingRef.current) return;

    const next: CameraFacing =
      facingModeRef.current === "environment" ? "user" : "environment";
    facingModeRef.current = next;
    setFacingMode(next);

    // Camera chưa bật: lần bật sau sẽ dùng camera vừa chọn.
    if (!streamRef.current) return;

    stopDetection();
    await startDetection();
  }, [startDetection, stopDetection]);

  return {
    videoRef,
    canvasRef,
    isDetecting,
    isStarting,
    error,
    facingMode,
    canSwitchCamera,
    startDetection,
    stopDetection,
    switchCamera,
    setOnResults,
  };
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
function AICoachContent() {
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const workoutId = searchParams.get("workout");
  const dayParam = searchParams.get("day");
  const dayOfWeekParam = searchParams.get("dayOfWeek");
  // ?mode=no-camera: mở thẳng chế độ tập không AI (dùng cho link sâu hoặc
  // nút "tiếp tục không dùng AI" ở paywall).
  const [manualMode, setManualMode] = useState(
    () => searchParams.get("mode") === "no-camera",
  );

  const [user, setUser] = useState<ReturnType<typeof getCurrentUser>>(null);
  const [isClientReady, setIsClientReady] = useState(false);

  useEffect(() => {
    setUser(getCurrentUser());
    setIsClientReady(true);
  }, []);

  const workout = workoutId
    ? workoutPrograms.find((w) => w.id === workoutId)
    : null;
  const currentDay = dayParam ? parseInt(dayParam) : 1;
  const dayWorkout = workout?.schedule.find((d) => d.day === currentDay);

  // Kiểm tra quyền AI Monitoring
  const { data: subscription, isLoading: checkingSubscription } =
    useSubscriptionValidity(Boolean(user));
  const hasAIMonitoring = subscription?.isValid === true;
  // Người dùng có quyền AI vẫn có thể chọn tập không AI; thiếu quyền thì
  // luôn ở chế độ không AI (sau khi bỏ qua paywall).
  const aiEnabled = hasAIMonitoring && !manualMode;
  const subscriptionResolved =
    Boolean(user) && !checkingSubscription && subscription !== undefined;

  // Bài tập của buổi tập hiện tại
  const { data: planExercises = [], isLoading: isExercisesLoading } =
    usePlanExercises(workoutId, dayOfWeekParam);

  const programExercises = useMemo<Exercise[]>(() => {
    // Chương trình mở bằng id tĩnh (workout-data) chưa có plan trong DB:
    // dùng danh sách bài của ngày để không hiển thị "chưa có bài tập"
    // trong khi thẻ bài tập bên cạnh vẫn có dữ liệu.
    if (!planExercises.length) return dayWorkout?.exercises ?? [];
    return planExercises.map((item, index) => ({
      id: `${workoutId}-${item.order ?? index}`,
      name: item.exercise?.name ?? "Exercise",
      description: item.exercise?.description ?? "",
      muscleGroups: item.exercise?.muscleGroup
        ? [item.exercise.muscleGroup]
        : [],
      difficulty:
        (item.exercise?.difficulty as Exercise["difficulty"]) ?? "beginner",
      instructions: item.exercise?.instructions
        ? [item.exercise.instructions]
        : [],
      reps: item.reps ?? undefined,
      sets: item.sets ?? undefined,
      duration: undefined,
      restTime: item.restTime ?? 0,
      videoUrl: item.exercise?.videoUrl ?? undefined,
      thumbnailUrl: undefined,
    }));
  }, [planExercises, dayWorkout, workoutId]);

  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(
    dayWorkout?.exercises[0] || exercises[0]
  );
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [isWorkoutActive, setIsWorkoutActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [repCounter, setRepCounter] = useState<RepCounter>(createRepCounter());
  const [workoutTime, setWorkoutTime] = useState(0);
  const [totalCalories, setTotalCalories] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [completedExercises, setCompletedExercises] = useState<Set<string>>(new Set());
  const [restTimer, setRestTimer] = useState<number | null>(null); // rest countdown between sets
  // Số giây còn lại trước khi tự tạm dừng vì không có rep mới (null = không cảnh báo)
  const [repIdleRemaining, setRepIdleRemaining] = useState<number | null>(null);
  const [autoPauseReason, setAutoPauseReason] = useState<
    "idle" | "hidden" | "replaced" | null
  >(null);
  const [isFaceGateOpen, setIsFaceGateOpen] = useState(false);
  const faceGateActionRef = useRef<"start" | "reverify">("start");

  // Toàn màn hình cho khung hình tập AI: ưu tiên Fullscreen API (Android
  // Chrome, desktop), tự lùi về lớp phủ CSS cho iOS Safari (không hỗ trợ
  // requestFullscreen trên <div>).
  const [isFullscreen, setIsFullscreen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  // Phase tracking
  const phaseRef = useRef<"idle" | "up" | "down">("idle");
  const [currentPhase, setCurrentPhase] = useState<"idle" | "up" | "down">("idle");
  const [currentAngles, setCurrentAngles] = useState({ left: 0, right: 0 });
  // Chống setState quá dày: MediaPipe có thể trả nhiều frame dồn dập cùng lúc
  const anglesUiRef = useRef({ left: 0, right: 0, at: 0 });
  const repCountRef = useRef(0);

  const isWorkoutActiveRef = useRef(false);
  const isPausedRef = useRef(false);
  const countdownActiveRef = useRef(false);
  const restActiveRef = useRef(false);        // true during rest — blocks AI rep counting
  const lastRepActivityRef = useRef(0);       // mốc rep hợp lệ gần nhất (hoặc lúc bắt đầu chờ)
  const selectedExerciseRef = useRef<Exercise | null>(selectedExercise);

  // Chọn bài tập đầu tiên khi danh sách từ API tải xong
  useEffect(() => {
    if (programExercises.length > 0) {
      setSelectedExercise(programExercises[0]);
      setCurrentExerciseIndex(0);
    }
  }, [programExercises]);

  // Sync refs
  useEffect(() => { isWorkoutActiveRef.current = isWorkoutActive; }, [isWorkoutActive]);
  useEffect(() => { isPausedRef.current = isPaused; }, [isPaused]);
  useEffect(() => { selectedExerciseRef.current = selectedExercise; }, [selectedExercise]);
  useEffect(() => { repCountRef.current = repCounter.count; }, [repCounter.count]);

  const autoPauseWorkout = useCallback((reason: "idle" | "hidden") => {
    if (!isWorkoutActiveRef.current || isPausedRef.current) return;
    isPausedRef.current = true;
    setIsPaused(true);
    setAutoPauseReason(reason);
    setRepIdleRemaining(null);
  }, []);

  /** Phiên AI bị thiết bị khác tiếp quản → luôn tạm dừng và bắt xác thực lại. */
  const pauseForLeaseLoss = useCallback(() => {
    if (!isWorkoutActiveRef.current) return;
    isPausedRef.current = true;
    setIsPaused(true);
    setAutoPauseReason("replaced");
    setRepIdleRemaining(null);
  }, []);

  const handlePauseToggle = useCallback(() => {
    if (isPaused) {
      if (autoPauseReason === "replaced") {
        // Phiên đã mất lease: phải xác thực khuôn mặt lại mới được tiếp tục.
        faceGateActionRef.current = "reverify";
        setIsFaceGateOpen(true);
        return;
      }
      // Tiếp tục: đếm lại 20 giây chờ rep và bỏ pha đang dở để tránh cộng nhầm rep.
      isPausedRef.current = false;
      setIsPaused(false);
      setAutoPauseReason(null);
      setRepIdleRemaining(null);
      lastRepActivityRef.current = Date.now();
      phaseRef.current = "idle";
      setCurrentPhase("idle");
      return;
    }
    isPausedRef.current = true;
    setIsPaused(true);
    setAutoPauseReason(null);
    setRepIdleRemaining(null);
  }, [isPaused, autoPauseReason]);

  const handleKeepGoing = useCallback(() => {
    lastRepActivityRef.current = Date.now();
    setRepIdleRemaining(null);
  }, []);

  const {
    videoRef,
    canvasRef,
    isDetecting,
    isStarting,
    error: cameraError,
    facingMode,
    canSwitchCamera,
    startDetection,
    stopDetection,
    switchCamera,
    setOnResults,
  } = useMediaPipePose();

  // ── Phiên AI: lease gắn thiết bị + heartbeat để chống dùng song song ──
  const leaseRef = useRef<{
    leaseId: string;
    deviceId: string;
    intervalId: number | null;
  } | null>(null);

  const stopLeaseHeartbeat = useCallback((endOnServer: boolean) => {
    const lease = leaseRef.current;
    if (!lease) return;
    if (lease.intervalId !== null) window.clearInterval(lease.intervalId);
    leaseRef.current = null;
    if (endOnServer) {
      void endAiSessionLease(lease.leaseId, lease.deviceId).catch(
        () => undefined,
      );
    }
  }, []);

  const beginLease = useCallback(
    (lease: AiSessionLeaseStart) => {
      const existing = leaseRef.current;
      if (existing?.intervalId != null) {
        window.clearInterval(existing.intervalId);
      }
      const intervalId = window.setInterval(
        () => {
          void heartbeatAiSessionLease(lease.leaseId, lease.deviceId).catch(
            (error) => {
              const code = getApiErrorCode(error);
              if (
                code === "LEASE_REPLACED" ||
                code === "LEASE_ENDED" ||
                code === "LEASE_DEVICE_MISMATCH" ||
                code === "LEASE_NOT_FOUND"
              ) {
                if (leaseRef.current?.leaseId === lease.leaseId) {
                  stopLeaseHeartbeat(false);
                  pauseForLeaseLoss();
                }
              }
            },
          );
        },
        Math.max(5000, lease.heartbeatIntervalMs || 10000),
      );
      leaseRef.current = {
        leaseId: lease.leaseId,
        deviceId: lease.deviceId,
        intervalId,
      };
    },
    [pauseForLeaseLoss, stopLeaseHeartbeat],
  );

  const handleFaceGateOpenChange = useCallback((open: boolean) => {
    setIsFaceGateOpen(open);
    if (!open) faceGateActionRef.current = "start";
  }, []);

  // Nhả camera MediaPipe khi mở bước xác thực khuôn mặt (tránh mở 2 stream).
  useEffect(() => {
    if (isFaceGateOpen) stopDetection();
  }, [isFaceGateOpen, stopDetection]);

  useEffect(() => {
    return () => {
      stopLeaseHeartbeat(true);
    };
  }, [stopLeaseHeartbeat]);

  // Xử lý mỗi frame pose
  const handlePoseFrame = useCallback(
    (lm: Landmark[]) => {
      const ex = selectedExerciseRef.current;
      const exType: ExerciseType = ex
        ? detectExerciseType(ex.name)
        : "unknown";
      const cfg = EXERCISE_CONFIG[exType];

      // Canvas chỉ vẽ skeleton; video được hiển thị trực tiếp bằng thẻ <video>
      // nên camera vẫn có hình ngay cả khi chưa bắt đầu / đang đếm ngược.
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Landmark đã được hook lật theo camera trước/sau.
          if (lm.length >= 29) {
            drawSkeleton(lm, ctx, canvas.width, canvas.height, cfg.skeleton, phaseRef.current);
          }
        }
      }

      if (lm.length < 29) return;

      // Chỉ đếm rep khi buổi tập đang chạy (không pause/countdown/rest)
      if (
        !isWorkoutActiveRef.current ||
        isPausedRef.current ||
        countdownActiveRef.current ||
        restActiveRef.current
      ) {
        return;
      }

      const { left: leftAngle, right: rightAngle } = cfg.getAngles(lm);
      const avg = combineAngles(cfg, { left: leftAngle, right: rightAngle });

      // Góc khớp chỉ để hiển thị: cập nhật khi lệch >=1° và tối đa ~8 lần/giây.
      // MediaPipe có thể trả nhiều frame dồn dập; setState mỗi frame từng làm
      // React báo "Maximum update depth exceeded".
      const roundedLeft = Math.round(leftAngle);
      const roundedRight = Math.round(rightAngle);
      const now = performance.now();
      const lastAngles = anglesUiRef.current;
      const anglesChanged =
        roundedLeft !== lastAngles.left || roundedRight !== lastAngles.right;
      if (
        (anglesChanged && now - lastAngles.at >= 120) ||
        now - lastAngles.at >= 1000
      ) {
        anglesUiRef.current = { left: roundedLeft, right: roundedRight, at: now };
        setCurrentAngles({ left: roundedLeft, right: roundedRight });
      }

      const phase = phaseRef.current;
      if (phase === "idle" || phase === "down") {
        if (avg < cfg.upThreshold) {
          phaseRef.current = "up";
          setCurrentPhase("up");
        }
      } else if (phase === "up") {
        if (avg > cfg.downThreshold) {
          phaseRef.current = "down";
          setCurrentPhase("down");

          const newCount = repCountRef.current + 1;
          repCountRef.current = newCount;
          lastRepActivityRef.current = Date.now();
          setRepCounter((prev) => ({ ...prev, count: newCount }));

          const tReps = selectedExerciseRef.current?.reps as number | undefined;
          const tSets = selectedExerciseRef.current?.sets as number | undefined;
          const isLastRepOfSet = Boolean(tReps) && newCount >= (tReps as number);

          // Rep cuối set có âm riêng; rep thường chỉ một tiếng tick.
          if (!isLastRepOfSet) {
            playRepTick();
          } else {
            const newSets = completedSetsRef.current + 1;
            completedSetsRef.current = newSets;
            setCompletedSets(newSets);
            if (!tSets || newSets < tSets) {
              // Còn hiệp — báo hết set rồi nghỉ, reset số lần.
              playSetComplete();
              const rest =
                (selectedExerciseRef.current?.restTime as number | undefined) ??
                0;
              if (rest > 0) {
                startRestTimer(rest, () => {
                  repCountRef.current = 0;
                  setRepCounter(createRepCounter());
                  phaseRef.current = "idle";
                });
              } else {
                repCountRef.current = 0;
                setRepCounter(createRepCounter());
              }
            } else {
              // Set cuối của bài — fanfare hoàn thành.
              playExerciseComplete();
            }
          }
          setTotalCalories((prev) => prev + 5);
        }
      }
    },
    // startRestTimer là useCallback([]) ổn định; không đưa vào deps để tránh
    // tham chiếu biến khai báo phía dưới trong lúc render.
    [canvasRef]
  );

  // Đăng ký callback vào hook
  useEffect(() => {
    setOnResults(handlePoseFrame);
  }, [handlePoseFrame, setOnResults]);

  // Tự chạy đồng hồ khi người dùng thực sự ở chế độ tập tay (đã chọn "Không AI"
  // hoặc vào link ?mode=no-camera). Không dùng điều kiện !aiEnabled: người chưa
  // có quyền AI vẫn đang ở trang chọn gói, chưa bắt đầu tập — nếu chạy đồng hồ ở
  // đó thì useLeaveGuard bật theo và chặn mọi điều hướng khỏi trang.
  useEffect(() => {
    if (!isClientReady || !subscriptionResolved) return;
    if (manualMode) {
      setIsWorkoutActive(true);
    }
  }, [isClientReady, subscriptionResolved, manualMode]);

  // Bật camera ngay khi AI Coach sẵn sàng, cleanup để nhả camera khi rời trang.
  // Tạm nhả camera khi đang mở bước xác thực khuôn mặt.
  useEffect(() => {
    if (!isClientReady || !subscriptionResolved || !aiEnabled || isFaceGateOpen) {
      return;
    }
    void startDetection();
    return () => stopDetection();
  }, [
    isClientReady,
    subscriptionResolved,
    aiEnabled,
    isFaceGateOpen,
    startDetection,
    stopDetection,
  ]);

  // Workout timer — runs for both AI and manual mode.
  // Không tính thời gian đếm ngược bắt đầu và thời gian nghỉ giữa các hiệp;
  // thời gian nghỉ quá lâu giữa các rep được xử lý bởi auto-pause bên dưới.
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (
      isWorkoutActive &&
      !isPaused &&
      countdown === null &&
      restTimer === null
    ) {
      interval = setInterval(() => setWorkoutTime((p) => p + 1), 1000);
    }
    return () => { if (interval) clearInterval(interval); };
  }, [isWorkoutActive, isPaused, countdown, restTimer]);

  // Cảnh báo khi không có rep mới trong 15 giây và tự tạm dừng sau 20 giây.
  // Dùng mốc thực (Date.now) để vẫn đúng khi trình duyệt throttle timer ở tab ẩn.
  useEffect(() => {
    if (
      !aiEnabled ||
      !isWorkoutActive ||
      isPaused ||
      countdown !== null ||
      restTimer !== null
    ) {
      setRepIdleRemaining(null);
      return;
    }

    const checkIdle = () => {
      const elapsedMs = Date.now() - lastRepActivityRef.current;
      const pauseMs = REP_IDLE_PAUSE_SECONDS * 1000;
      if (elapsedMs >= pauseMs) {
        autoPauseWorkout("idle");
        return;
      }
      if (elapsedMs >= REP_IDLE_WARNING_SECONDS * 1000) {
        setRepIdleRemaining(
          Math.max(1, Math.ceil((pauseMs - elapsedMs) / 1000)),
        );
      } else {
        setRepIdleRemaining(null);
      }
    };

    checkIdle();
    const interval = setInterval(checkIdle, 500);
    return () => clearInterval(interval);
  }, [
    aiEnabled,
    isWorkoutActive,
    isPaused,
    countdown,
    restTimer,
    autoPauseWorkout,
  ]);

  // Rời tab / khoá màn hình quá 2 giây khi đang tập → tự tạm dừng để không
  // cộng giờ oan. Trong lúc đếm ngược hoặc nghỉ giữa hiệp thì bỏ qua vì
  // đồng hồ vốn đã không chạy.
  useEffect(() => {
    if (!aiEnabled || !isWorkoutActive || isPaused) return;

    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        if (hideTimer) clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
          hideTimer = null;
          if (
            document.visibilityState === "hidden" &&
            isWorkoutActiveRef.current &&
            !isPausedRef.current &&
            !countdownActiveRef.current &&
            !restActiveRef.current
          ) {
            autoPauseWorkout("hidden");
          }
        }, HIDDEN_PAUSE_DELAY_MS);
      } else if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [aiEnabled, isWorkoutActive, isPaused, autoPauseWorkout]);

  const beginWorkout = useCallback(async () => {
    // Mở khoá Web Audio ngay trong cú click (Safari/iOS yêu cầu user gesture).
    unlockWorkoutAudio();
    phaseRef.current = "idle";
    setCurrentPhase("idle");
    setCompletedSets(0);
    completedSetsRef.current = 0;
    repCountRef.current = 0;
    setRepCounter(createRepCounter());
    setAutoPauseReason(null);
    setRepIdleRemaining(null);
    lastRepActivityRef.current = Date.now();
    isPausedRef.current = false;
    setIsWorkoutActive(true);
    setIsPaused(false);

    if (!aiEnabled) {
      // Manual mode — no camera, no countdown, just mark as active
      return;
    }

    await startDetection();

    // 5-second countdown before AI starts counting reps
    countdownActiveRef.current = true;
    setCountdown(5);
    let count = 5;
    const cdInterval = setInterval(() => {
      count -= 1;
      if (count <= 0) {
        clearInterval(cdInterval);
        setCountdown(null);
        countdownActiveRef.current = false;
        // Bắt đầu tính 20 giây chờ rep đầu tiên sau khi hết đếm ngược.
        lastRepActivityRef.current = Date.now();
      } else {
        setCountdown(count);
      }
    }, 1000);
  }, [aiEnabled, startDetection]);

  const handleFaceVerified = useCallback(
    async (lease: AiSessionLeaseStart) => {
      const action = faceGateActionRef.current;
      faceGateActionRef.current = "start";
      beginLease(lease);

      if (action === "reverify") {
        await startDetection();
        isPausedRef.current = false;
        setIsPaused(false);
        setAutoPauseReason(null);
        setRepIdleRemaining(null);
        lastRepActivityRef.current = Date.now();
        phaseRef.current = "idle";
        setCurrentPhase("idle");
        return;
      }

      await beginWorkout();
    },
    [beginLease, beginWorkout, startDetection],
  );

  const handleStartWorkout = useCallback(async () => {
    if (!aiEnabled) {
      await beginWorkout();
      return;
    }
    // Mở khoá âm thanh ngay trong cú click trước khi mở bước xác thực khuôn mặt.
    unlockWorkoutAudio();
    faceGateActionRef.current = "start";
    stopDetection();
    setIsFaceGateOpen(true);
  }, [aiEnabled, beginWorkout, stopDetection]);

  const handleStopWorkout = useCallback(() => {
    stopLeaseHeartbeat(true);
    isWorkoutActiveRef.current = false;
    isPausedRef.current = false;
    setIsWorkoutActive(false);
    setIsPaused(false);
    setAutoPauseReason(null);
    setRepIdleRemaining(null);
    setCountdown(null);
    countdownActiveRef.current = false;
    phaseRef.current = "idle";
    setCurrentPhase("idle");
    setCompletedSets(0);
    completedSetsRef.current = 0;
    repCountRef.current = 0;
    setRepCounter(createRepCounter());
    setRestTimer(null);
    restActiveRef.current = false;
    // Mark current exercise as completed
    const current = selectedExerciseRef.current;
    if (current) {
      setCompletedExercises((prev) => new Set(prev).add(current.id));
    }
    // Clear canvas
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
  }, [canvasRef, stopLeaseHeartbeat]);

  /**
   * Đổi chế độ ngay trong buổi tập: có AI (camera + đếm rep) hoặc tập tay
   * (không camera, tự đánh dấu hoàn thành). Giữ nguyên thời gian tập và
   * danh sách bài đã hoàn thành.
   */
  const handleModeChange = useCallback(
    (nextManual: boolean) => {
      if (nextManual === manualMode) return;

      stopLeaseHeartbeat(true);
      setAutoPauseReason(null);
      isPausedRef.current = false;
      isWorkoutActiveRef.current = false;
      setIsPaused(false);
      setAutoPauseReason(null);
      setRepIdleRemaining(null);
      lastRepActivityRef.current = Date.now();
      setCountdown(null);
      countdownActiveRef.current = false;
      setRestTimer(null);
      restActiveRef.current = false;
      phaseRef.current = "idle";
      setCurrentPhase("idle");
      repCountRef.current = 0;
      setRepCounter(createRepCounter());
      setCompletedSets(0);
      completedSetsRef.current = 0;
      // Tập tay: đồng hồ chạy ngay. Có AI: chờ người dùng bấm bắt đầu.
      setIsWorkoutActive(nextManual);
      if (nextManual) isWorkoutActiveRef.current = true;
      setManualMode(nextManual);

      // Giữ chế độ trên URL để refresh không bị quay lại AI.
      const params = new URLSearchParams(window.location.search);
      if (nextManual) {
        params.set("mode", "no-camera");
      } else {
        params.delete("mode");
      }
      const query = params.toString();
      window.history.replaceState(
        null,
        "",
        query ? `/session?${query}` : "/session",
      );

      if (nextManual) {
        stopDetection();
      }

      const canvas = canvasRef.current;
      if (canvas) {
        canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
      }
    },
    [manualMode, stopDetection, canvasRef, stopLeaseHeartbeat],
  );

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Trình duyệt đã tự thoát fullscreen.
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (isFullscreen) {
      exitFullscreen();
      return;
    }
    const stage = stageRef.current;
    if (!stage) return;
    // Bật lớp phủ CSS ngay để iOS Safari vẫn có trải nghiệm toàn màn hình
    // dù requestFullscreen không tồn tại hoặc bị từ chối.
    setIsFullscreen(true);
    try {
      await stage.requestFullscreen?.();
    } catch {
      // Giữ lớp phủ CSS.
    }
  }, [isFullscreen, exitFullscreen]);

  // Người dùng thoát fullscreen bằng ESC/vuốt cạnh → tắt lớp phủ CSS theo.
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) setIsFullscreen(false);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange,
      );
    };
  }, []);

  // Khoá cuộn trang khi phủ toàn màn hình; ESC thoát cho trường hợp chỉ dùng CSS.
  useEffect(() => {
    if (!isFullscreen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") exitFullscreen();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreen, exitFullscreen]);

  // Chuyển sang chế độ tập tay: khung hình AI bị gỡ nên phải thoát fullscreen.
  useEffect(() => {
    if (!aiEnabled && isFullscreen) exitFullscreen();
  }, [aiEnabled, isFullscreen, exitFullscreen]);

  const handleSelectExercise = useCallback((ex: Exercise, index: number) => {
    stopLeaseHeartbeat(true);
    setSelectedExercise(ex);
    setCurrentExerciseIndex(index);
    repCountRef.current = 0;
    setRepCounter(createRepCounter());
    setCompletedSets(0);
    completedSetsRef.current = 0;
    setRestTimer(null);
    restActiveRef.current = false;
    setIsWorkoutActive(false);
    isWorkoutActiveRef.current = false;
    setAutoPauseReason(null);
    setRepIdleRemaining(null);
    lastRepActivityRef.current = Date.now();
    phaseRef.current = "idle";
    setCurrentPhase("idle");
    setVideoDemoUrl(null);
  }, [stopLeaseHeartbeat]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const completeDayMutation = useCompleteDay();
  const isCompletingDay = completeDayMutation.isPending;

  // Cảnh báo mất dữ liệu khi rời buổi tập: chỉ bật khi đã có tiến độ thật
  // (đồng hồ đã chạy hoặc đã đánh dấu xong bài) và ngày tập chưa được lưu.
  const hasUnsavedProgress =
    !isCompletingDay && (workoutTime > 0 || completedExercises.size > 0);
  const leaveGuard = useLeaveGuard({ enabled: hasUnsavedProgress });

  const startRestTimer = useCallback((seconds: number, onDone: () => void) => {
    restActiveRef.current = true;
    countdownActiveRef.current = true;
    setRestTimer(seconds);
    let remaining = seconds;
    const interval = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(interval);
        restActiveRef.current = false;
        countdownActiveRef.current = false;
        setRestTimer(null);
        phaseRef.current = "idle";
        // Nghỉ giữa hiệp xong → cho 20 giây chờ rep đầu tiên của hiệp mới.
        lastRepActivityRef.current = Date.now();
        playRestEnd();
        onDone();
      } else {
        setRestTimer(remaining);
      }
    }, 1000);
  }, []);
  const [videoDemoUrl, setVideoDemoUrl] = useState<string | null>(null);
  const [completedSets, setCompletedSets] = useState(0);
  const completedSetsRef = useRef(0);

  const targetReps = selectedExercise?.reps as number | undefined;
  const targetSets = selectedExercise?.sets as number | undefined;
  const currentReps = repCounter.count;
  const currentSetRepsDone = !targetReps || currentReps >= targetReps;
  const allSetsDone = !targetSets || completedSets >= targetSets;
  const repGoalMet = allSetsDone;

  const handleCompleteDay = useCallback(async () => {
    if (!workoutId || !currentDay) return;

    try {
      await completeDayMutation.mutateAsync({
        planId: workoutId,
        dayNumber: currentDay,
        totalCalories: aiEnabled ? totalCalories : 0,
        totalTimeSeconds: workoutTime,
      });

      // Đã lưu ngày tập xong thì không hỏi lại khi điều hướng sang trang chương trình.
      leaveGuard.disable();
      window.location.href = workoutId ? `/workouts/${workoutId}` : "/workouts";
    } catch (err) {
      console.error("[CompleteDay]", err);
    }
  }, [
    workoutId,
    currentDay,
    aiEnabled,
    totalCalories,
    workoutTime,
    completeDayMutation,
    leaveGuard.disable,
  ]);

  // Phase badge color
  const phaseColor =
    currentPhase === "up"
      ? "text-primary-strong border-primary/40 bg-primary/15"
      : currentPhase === "down"
      ? "text-warning border-warning/40 bg-warning/10"
      : "text-foreground border-border bg-secondary";
  const phaseLabel =
    currentPhase === "up"
      ? t("aiCoach.phase.up")
      : currentPhase === "down"
      ? t("aiCoach.phase.down")
      : t("aiCoach.phase.waiting");

  const exType = selectedExercise ? detectExerciseType(selectedExercise.name) : "unknown";


  if (!isClientReady || checkingSubscription) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 pt-24 flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
            <p className="text-muted-foreground">
              {t("aiCoach.checking")}
            </p>
          </div>
        </main>
      </div>
    );
  }
  // Paywall: chưa có quyền AI và chưa chọn tập tay.
  if (!hasAIMonitoring && !manualMode) {
    return (
      <AICoachPaywall
        workoutId={workoutId ?? undefined}
        currentDay={currentDay}
        dayOfWeek={dayOfWeekParam ?? undefined}
        onTrainWithoutAI={() => handleModeChange(true)}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Ẩn header khi phủ toàn màn hình để khung hình chiếm trọn màn hình
          (header z-50 sẽ đè lên lớp phủ z-45). */}
      {!isFullscreen && <Header />}
      <main className="flex-1 pt-24 pb-16">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">

          {/* Back */}
          <Link
            href={workoutId ? `/workouts/${workoutId}` : "/workouts"}
            className="flex items-center gap-2 text-primary-strong hover:text-primary-strong/80 mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("aiCoach.back")}
          </Link>

          <div className="mb-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  {t("aiCoach.sessionTitle")}
                </h1>
                {aiEnabled ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary-strong">
                    <Sparkles className="h-3.5 w-3.5" />
                    {t("aiCoach.aiBadge")}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
                    <Dumbbell className="h-3.5 w-3.5" />
                    {t("aiCoach.manualBadge")}
                  </span>
                )}
              </div>

              {/* Chọn chế độ. Chỉ hiện khi có quyền AI: người chưa mua luôn
                  ở chế độ tập tay sau khi bỏ qua paywall. */}
              {hasAIMonitoring && (
                <div
                  role="group"
                  aria-label={t("aiCoach.mode.label")}
                  className="inline-flex rounded-lg border border-border bg-secondary p-1"
                >
                  <button
                    type="button"
                    onClick={() => handleModeChange(false)}
                    aria-pressed={aiEnabled}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors ${
                      aiEnabled
                        ? "bg-card text-primary-strong shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {t("aiCoach.mode.ai")}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeChange(true)}
                    aria-pressed={!aiEnabled}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors ${
                      !aiEnabled
                        ? "bg-card text-primary-strong shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Dumbbell className="h-3.5 w-3.5" />
                    {t("aiCoach.mode.manual")}
                  </button>
                </div>
              )}
            </div>
            <p className="mt-2 text-muted-foreground">
              {t("aiCoach.sessionSubtitle", { day: currentDay })}
            </p>
            {!aiEnabled && (
              <p className="mt-1 text-sm text-muted-foreground">
                {t("aiCoach.manualHint")}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Main area */}
            <div className="lg:col-span-2 space-y-6">

              {/* Camera feed — chỉ hiện khi đang bật AI */}
              {aiEnabled && (
                <Card className="overflow-hidden bg-black py-0">
                  <CardContent
                    ref={stageRef}
                    className={`relative p-0 ${
                      isFullscreen
                        ? "fixed inset-0 z-[45] flex h-[100dvh] w-full flex-col justify-center bg-black"
                        : ""
                    }`}
                  >
                    <>
                      {/* Video hiển thị trực tiếp; camera trước lật gương */}
                      <div
                        className={`relative w-full overflow-hidden bg-black ${
                          isFullscreen ? "flex-1" : "aspect-[4/3]"
                        }`}
                      >
                        <video
                          ref={videoRef}
                          className={`absolute inset-0 h-full w-full ${
                            isFullscreen ? "object-contain" : "object-cover"
                          }`}
                          style={
                            facingMode === "user"
                              ? { transform: "scaleX(-1)" }
                              : undefined
                          }
                          data-facing={facingMode}
                          autoPlay
                          muted
                          playsInline
                        />
                        {/* Canvas trong suốt — chỉ vẽ skeleton đè lên video */}
                        <canvas
                          ref={canvasRef}
                          className="pointer-events-none absolute inset-0 h-full w-full"
                          width={640}
                          height={480}
                        />

                        {(isStarting || (!isDetecting && !cameraError)) && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 px-6 text-center">
                            <Loader2 className="h-10 w-10 animate-spin text-gold" />
                            <p className="text-sm text-white/80">
                              {t("aiCoach.cameraStarting")}
                            </p>
                          </div>
                        )}

                        {cameraError && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 px-6 text-center">
                            <CameraOff className="h-12 w-12 text-destructive" />
                            <p className="max-w-sm text-sm text-white/80">
                              {t(cameraErrorKeys[cameraError])}
                            </p>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => void startDetection()}
                            >
                              {t("aiCoach.cameraRetry")}
                            </Button>
                          </div>
                        )}

                        {/* Nút trên khung hình: toàn màn hình + đổi camera.
                            z-30 để luôn nằm trên lớp phủ đếm ngược/nghỉ — người
                            dùng vẫn thoát toàn màn hình được khi đang nghỉ. */}
                        <div className="absolute bottom-3 left-3 z-30 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void toggleFullscreen()}
                            aria-label={t(
                              isFullscreen
                                ? "aiCoach.fullscreenExit"
                                : "aiCoach.fullscreenEnter",
                            )}
                            title={t(
                              isFullscreen
                                ? "aiCoach.fullscreenExit"
                                : "aiCoach.fullscreenEnter",
                            )}
                            aria-pressed={isFullscreen}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/25 transition-colors hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                          >
                            {isFullscreen ? (
                              <Minimize className="h-5 w-5" aria-hidden="true" />
                            ) : (
                              <Maximize className="h-5 w-5" aria-hidden="true" />
                            )}
                          </button>

                          {isDetecting && !cameraError && canSwitchCamera && (
                            <button
                              type="button"
                              onClick={() => void switchCamera()}
                              aria-label={t("aiCoach.switchCamera")}
                              title={t("aiCoach.switchCamera")}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/25 transition-colors hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                            >
                              <SwitchCamera
                                className="h-5 w-5"
                                aria-hidden="true"
                              />
                            </button>
                          )}
                        </div>

                        {/* Toàn màn hình: HUD rep/set gọn + nút bắt đầu/tạm dừng/
                            kết thúc ngay trên khung hình để không phải thoát ra. */}
                        {isFullscreen && !cameraError && (
                          <div className="absolute inset-x-0 bottom-16 z-30 flex flex-col items-center gap-2 px-4">
                            {/* Rep/set dạng viên thuốc, chỉ số đậm + nhãn nhỏ */}
                            <div className="pointer-events-none flex items-center gap-2 rounded-full bg-black/60 px-3.5 py-1.5 ring-1 ring-white/20">
                              <span className="font-mono text-base font-bold leading-none text-gold">
                                {currentReps}
                                {targetReps ? (
                                  <span className="text-xs font-medium text-white/70">
                                    /{targetReps}
                                  </span>
                                ) : null}
                              </span>
                              <span className="text-xs font-medium uppercase tracking-wide text-white/70">
                                {t("aiCoach.repShort")}
                              </span>
                              <span
                                className="h-3.5 w-px bg-white/25"
                                aria-hidden="true"
                              />
                              <span className="font-mono text-base font-bold leading-none text-white">
                                {completedSets}
                                {targetSets ? (
                                  <span className="text-xs font-medium text-white/70">
                                    /{targetSets}
                                  </span>
                                ) : null}
                              </span>
                              <span className="text-xs font-medium uppercase tracking-wide text-white/70">
                                {t("aiCoach.setShort")}
                              </span>
                            </div>

                            <div className="flex justify-center gap-2">
                              {!isWorkoutActive ? (
                                <Button
                                  onClick={() => void handleStartWorkout()}
                                  disabled={isStarting}
                                >
                                  <Play className="mr-2 h-4 w-4" />
                                  {t("aiCoach.startExercise")}
                                </Button>
                              ) : (
                                <>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={handlePauseToggle}
                                  >
                                    {isPaused ? (
                                      <>
                                        <Play className="mr-2 h-4 w-4" />
                                        {t("aiCoach.resume")}
                                      </>
                                    ) : (
                                      <>
                                        <Pause className="mr-2 h-4 w-4" />
                                        {t("aiCoach.pause")}
                                      </>
                                    )}
                                  </Button>
                                  <Button
                                    size="sm"
                                    onClick={handleStopWorkout}
                                    disabled={!allSetsDone}
                                    className={
                                      allSetsDone
                                        ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                        : "cursor-not-allowed opacity-50"
                                    }
                                    title={
                                      !allSetsDone
                                        ? targetSets
                                          ? t("aiCoach.completeSetsFirst", {
                                              sets: targetSets - completedSets,
                                            })
                                          : t("aiCoach.completeAllSetsFirst")
                                        : ""
                                    }
                                  >
                                    <CheckCircle2 className="mr-2 h-4 w-4" />
                                    {targetSets
                                      ? t("aiCoach.finishWithSets", {
                                          done: completedSets,
                                          total: targetSets,
                                        })
                                      : t("aiCoach.finish")}
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </div>                      {/* Phase badge overlay */}
                      {isDetecting && (
                        <div className={`absolute top-3 left-3 text-xs font-bold px-3 py-1 rounded-md border ${phaseColor}`}>
                          {phaseLabel}
                        </div>
                      )}
                      {/* Angle badge overlay */}
                      {isDetecting && (
                        <div className="absolute top-3 right-3 bg-black/60 text-xs text-white font-mono px-3 py-1 rounded-md">
                          {t(EXERCISE_CONFIG[exType].angleKey)}: L {currentAngles.left}° / R {currentAngles.right}°
                        </div>
                      )}
                    </>

                  {/* Start countdown overlay — không chặn tương tác để vẫn
                      bấm được nút thoát toàn màn hình / đổi camera */}
                  {countdown !== null && restTimer === null && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-lg bg-black/50">
                      <div className="text-center">
                        <div className="text-8xl font-black text-gold drop-shadow-lg animate-pulse">
                          {countdown}
                        </div>
                        <p className="text-white text-lg font-semibold mt-2">
                          {t("aiCoach.getReady")}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Rest timer overlay — pointer-events-none để khi đang nghỉ
                      vẫn bấm được thoát toàn màn hình, tạm dừng, kết thúc */}
                  {restTimer !== null && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-lg bg-black/70">
                      <div className="text-center px-8 py-6 rounded-2xl border border-white/10 bg-black/40">
                        <p className="text-white/70 text-sm font-medium uppercase tracking-widest mb-2">
                          {t("aiCoach.rest")}
                        </p>
                        {/* Circular countdown */}
                        <div className="relative inline-flex items-center justify-center mb-3">
                          <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                            <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" className="text-white/10" strokeWidth="8" />
                            <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" className="text-primary" strokeWidth="8"
                              strokeLinecap="round"
                              strokeDasharray={`${2 * Math.PI * 50}`}
                              strokeDashoffset={`${2 * Math.PI * 50 * (1 - restTimer / ((selectedExercise?.restTime as number) || restTimer))}`}
                              style={{ transition: "stroke-dashoffset 0.9s linear" }}
                            />
                          </svg>
                          <span className="absolute text-5xl font-black text-white">{restTimer}</span>
                        </div>
                        <p className="text-gold font-semibold text-base">
                          {t("aiCoach.setDone", {
                            set: completedSets,
                            seconds: restTimer,
                          })}
                        </p>
                        <p className="text-white/50 text-xs mt-1">
                          {t("aiCoach.stayInPosition")}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Cảnh báo nghỉ quá lâu giữa các rep: hiện từ giây 15 và tự
                      tạm dừng ở giây 20 nếu không có rep mới hoặc xác nhận */}
                  {aiEnabled &&
                    isWorkoutActive &&
                    !isPaused &&
                    countdown === null &&
                    restTimer === null &&
                    repIdleRemaining !== null && (
                      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-lg bg-black/55 px-4">
                        <div className="pointer-events-auto w-full max-w-sm rounded-2xl border border-white/15 bg-black/80 p-4 text-center shadow-lg">
                          <AlertTriangle
                            className="mx-auto mb-2 h-7 w-7 text-gold"
                            aria-hidden="true"
                          />
                          <p className="text-base font-semibold text-white">
                            {t("aiCoach.idle.title")}
                          </p>
                          <p className="mt-1 text-sm text-white/75" aria-live="polite">
                            {t("aiCoach.idle.desc", {
                              seconds: REP_IDLE_PAUSE_SECONDS - repIdleRemaining,
                              remaining: repIdleRemaining,
                            })}
                          </p>
                          <div className="mt-4 flex flex-wrap justify-center gap-2">
                            <Button size="sm" onClick={handleKeepGoing}>
                              {t("aiCoach.idle.keepGoing")}
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => autoPauseWorkout("idle")}
                            >
                              {t("aiCoach.pause")}
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}

                  {/* Lớp phủ khi tạm dừng (thủ công / do nghỉ quá lâu / rời màn hình) */}
                  {aiEnabled &&
                    isWorkoutActive &&
                    isPaused &&
                    countdown === null &&
                    restTimer === null && (
                      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-lg bg-black/70 px-4">
                        <div className="pointer-events-auto w-full max-w-sm rounded-2xl border border-white/15 bg-black/80 p-5 text-center shadow-lg">
                          {autoPauseReason === "replaced" ? (
                            <AlertTriangle
                              className="mx-auto mb-2 h-7 w-7 text-gold"
                              aria-hidden="true"
                            />
                          ) : (
                            <Pause
                              className="mx-auto mb-2 h-7 w-7 text-gold"
                              aria-hidden="true"
                            />
                          )}
                          <p className="text-base font-semibold text-white">
                            {autoPauseReason === "idle"
                              ? t("aiCoach.paused.idleTitle")
                              : autoPauseReason === "hidden"
                                ? t("aiCoach.paused.hiddenTitle")
                                : autoPauseReason === "replaced"
                                  ? t("aiCoach.paused.replacedTitle")
                                  : t("aiCoach.paused.title")}
                          </p>
                          <p className="mt-1 text-sm text-white/75">
                            {autoPauseReason === "idle"
                              ? t("aiCoach.paused.idleDesc", {
                                  seconds: REP_IDLE_PAUSE_SECONDS,
                                })
                              : autoPauseReason === "hidden"
                                ? t("aiCoach.paused.hiddenDesc")
                                : autoPauseReason === "replaced"
                                  ? t("aiCoach.paused.replacedDesc")
                                  : t("aiCoach.paused.manualDesc")}
                          </p>
                          <Button
                            size="sm"
                            className="mt-4"
                            onClick={handlePauseToggle}
                          >
                            {autoPauseReason === "replaced" ? (
                              <ScanFace className="h-4 w-4" />
                            ) : (
                              <Play className="h-4 w-4" />
                            )}
                            {autoPauseReason === "replaced"
                              ? t("aiCoach.paused.reverify")
                              : t("aiCoach.resume")}
                          </Button>
                        </div>
                      </div>
                    )}

                  {/* Workout timer */}
                  {isWorkoutActive && countdown === null && restTimer === null && (
                    <div className="absolute bottom-4 right-4 bg-black/50 px-4 py-2 rounded-lg flex gap-2">
                      <Timer className="w-5 h-5 text-gold" />
                      <span className="text-white font-mono">{formatTime(workoutTime)}</span>
                    </div>
                  )}
                </CardContent>
                </Card>
              )}

              {/* Exercise info */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Dumbbell className="w-5 h-5 text-gold" />
                      {selectedExercise?.name || t("aiCoach.exercise")}
                    </div>
                    {/* Nút xem video demo */}
                    {selectedExercise?.videoUrl && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="shrink-0 gap-1.5 text-xs"
                        onClick={() => setVideoDemoUrl(
                          videoDemoUrl ? null : selectedExercise.videoUrl!
                        )}
                      >
                        <Play className="w-3.5 h-3.5" />
                        {videoDemoUrl
                          ? t("aiCoach.closeVideo")
                          : t("aiCoach.watchDemo")}
                      </Button>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-muted-foreground">{selectedExercise?.description}</p>

                  {/* Video demo player */}
                  {videoDemoUrl && (
                    <div className="rounded-xl overflow-hidden bg-black border border-border">
                      <video key={videoDemoUrl} src={videoDemoUrl} controls autoPlay loop playsInline
                        className="w-full max-h-64 object-contain" />
                    </div>
                  )}

                  {aiEnabled ? (
                    /* ── AI MODE: live rep/set tracking ── */
                    <>
                      {/* Stats */}
                      <div className="grid grid-cols-4 gap-3">
                        <div className={`rounded-lg p-3 text-center transition-colors ${currentSetRepsDone && isWorkoutActive ? "bg-primary/20" : "bg-primary/10"}`}>
                          <div className={`text-2xl font-bold ${currentSetRepsDone && isWorkoutActive ? "text-primary-strong" : "text-primary-strong"}`}>
                            {repCounter.count}
                            {targetReps ? <span className="text-xs font-normal text-muted-foreground">/{targetReps}</span> : null}
                          </div>
                          <div className="text-xs text-muted-foreground">{t("aiCoach.reps")}</div>
                          {targetReps && isWorkoutActive && (
                            <div className="mt-1.5 h-1 rounded-full bg-border overflow-hidden">
                              <div className="h-full rounded-full transition-[width] duration-300"
                                style={{ width: `${Math.min(100,(currentReps/targetReps)*100)}%`, background: "var(--primary)" }} />
                            </div>
                          )}
                        </div>
                        <div className={`rounded-lg p-3 text-center transition-colors ${allSetsDone && isWorkoutActive ? "bg-primary/20" : "bg-accent/10"}`}>
                          <div className={`text-2xl font-bold ${allSetsDone && isWorkoutActive ? "text-primary-strong" : "text-accent"}`}>
                            {completedSets}
                            {targetSets ? <span className="text-xs font-normal text-muted-foreground">/{targetSets}</span> : null}
                          </div>
                          <div className="text-xs text-muted-foreground">{t("aiCoach.sets")}</div>
                          {targetSets && isWorkoutActive && (
                            <div className="mt-1.5 h-1 rounded-full bg-border overflow-hidden">
                              <div className="h-full rounded-full transition-[width] duration-300"
                                style={{ width: `${Math.min(100,(completedSets/targetSets)*100)}%`, background: allSetsDone ? "var(--primary)" : "var(--accent)" }} />
                            </div>
                          )}
                        </div>
                        <div className="bg-accent/10 rounded-lg p-3 text-center">
                          <div className="text-2xl font-bold text-accent">{totalCalories}</div>
                          <div className="text-xs text-muted-foreground">{t("aiCoach.calories")}</div>
                        </div>
                        <div className="bg-secondary rounded-lg p-3 text-center">
                          <div className="text-xl font-bold">{formatTime(workoutTime)}</div>
                          <div className="text-xs text-muted-foreground">{t("aiCoach.time")}</div>
                        </div>
                      </div>

                      {/* Status banner */}
                      {isWorkoutActive && (targetReps || targetSets) && (
                        <div className={`flex items-center gap-2 text-sm rounded-lg px-3 py-2 border ${
                          allSetsDone ? "text-primary-strong bg-primary/10 border-primary/30"
                          : currentSetRepsDone ? "text-info bg-info/10 border-info/25"
                          : "text-warning bg-warning/10 border-warning/25"
                        }`}>
                          {allSetsDone ? (
                            <><CheckCircle2 className="w-4 h-4 shrink-0" /><span>{t("aiCoach.allSetsDone")}</span></>
                          ) : currentSetRepsDone ? (
                            <><CheckCircle2 className="w-4 h-4 shrink-0" /><span>{t("aiCoach.setDoneBanner", { set: completedSets + 1 })}</span></>
                          ) : (
                            <><AlertTriangle className="w-4 h-4 shrink-0" /><span>
                              {targetReps
                                ? <>{t("aiCoach.moreReps", { count: targetReps - currentReps, set: completedSets + 1, ofSets: targetSets ? t("aiCoach.ofSets", { total: targetSets }) : "" })}</>
                                : <>{t("aiCoach.completeAllSets")}</>}
                            </span></>
                          )}
                        </div>
                      )}

                      {/* AI Controls */}
                      <div className="flex gap-3 pt-2">
                        {!isWorkoutActive ? (
                          <Button onClick={handleStartWorkout} disabled={isStarting || Boolean(cameraError)} className="flex-1">
                            <Play className="w-4 h-4 mr-2" />{t("aiCoach.startExercise")}
                          </Button>
                        ) : (
                          <>
                            <Button onClick={handlePauseToggle} variant="secondary" className="flex-1">
                              {isPaused ? <><Play className="w-4 h-4 mr-2" />{t("aiCoach.resume")}</> : <><Pause className="w-4 h-4 mr-2" />{t("aiCoach.pause")}</>}
                            </Button>
                            <Button
                              onClick={handleStopWorkout}
                              variant="default"
                              disabled={!allSetsDone}
                              className={`flex-1 ${allSetsDone ? "bg-primary hover:bg-primary/90 text-primary-foreground" : "opacity-50 cursor-not-allowed"}`}
                              title={!allSetsDone ? (targetSets ? t("aiCoach.completeSetsFirst", { sets: targetSets - completedSets }) : t("aiCoach.completeAllSetsFirst")) : ""}
                            >
                              <CheckCircle2 className="w-4 h-4 mr-2" />
                              {targetSets
                                ? t("aiCoach.finishWithSets", {
                                    done: completedSets,
                                    total: targetSets,
                                  })
                                : t("aiCoach.finish")}
                            </Button>
                          </>
                        )}
                      </div>
                    </>
                  ) : (
                    /* ── MANUAL MODE: show exercise info + mark done button ── */
                    <>
                      {/* Exercise details */}
                      <div className="grid grid-cols-3 gap-3">
                        {targetReps && (
                          <div className="bg-primary/10 rounded-lg p-3 text-center">
                            <div className="text-2xl font-bold text-primary-strong">{targetReps}</div>
                            <div className="text-xs text-muted-foreground">{t("aiCoach.reps")}</div>
                          </div>
                        )}
                        {targetSets && (
                          <div className="bg-accent/10 rounded-lg p-3 text-center">
                            <div className="text-2xl font-bold text-accent">{targetSets}</div>
                            <div className="text-xs text-muted-foreground">{t("aiCoach.sets")}</div>
                          </div>
                        )}
                        {selectedExercise?.restTime ? (
                          <div className="bg-secondary rounded-lg p-3 text-center">
                            <div className="text-2xl font-bold text-foreground">
                              {selectedExercise.restTime}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {t("aiCoach.restSeconds")}
                            </div>
                          </div>
                        ) : null}
                      </div>

                      {/* Instructions */}
                      {selectedExercise?.instructions && selectedExercise.instructions.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t("aiCoach.instructions")}</p>
                          <ol className="space-y-1.5 list-decimal list-inside">
                            {selectedExercise.instructions.map((step, i) => (
                              <li key={i} className="text-sm text-muted-foreground">{step}</li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {/* Manual mark-done button */}
                      <div className="pt-2">
                        {!completedExercises.has(selectedExercise?.id ?? "") ? (
                          <Button
                            onClick={handleStopWorkout}
                            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                          >
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                            {t("aiCoach.markDone")}
                          </Button>
                        ) : (
                          <div className="flex items-center justify-center gap-2 py-3 rounded-lg bg-primary/10 border border-primary/30 text-primary-strong text-sm font-medium">
                            <CheckCircle2 className="w-4 h-4" />
                            {t("aiCoach.exerciseCompleted")}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">

              {/* Exercise list */}
              <Card>
                <CardHeader>
                  <CardTitle>{t("aiCoach.programExercises")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {programExercises.length > 0 ? (
                    programExercises.map((ex, index) => {
                      const isDone = completedExercises.has(ex.id);
                      const isActive = selectedExercise?.id === ex.id;
                      return (
                        <button
                          key={ex.id}
                          onClick={() => handleSelectExercise(ex, index)}
                          className={`w-full text-left p-3 rounded-lg border transition-colors flex items-center gap-3 ${
                            isActive
                              ? "bg-primary/15 border-primary/50"
                              : isDone
                              ? "bg-primary/5 border-primary/20"
                              : "border-transparent hover:bg-secondary"
                          }`}
                        >
                          {/* Icon trạng thái */}
                          <div className="shrink-0">
                            {isDone ? (
                              <CheckCircle2 className="w-5 h-5 text-primary-strong" />
                            ) : (
                              <div className={`w-5 h-5 rounded-full border-2 ${isActive ? "border-primary" : "border-muted-foreground"}`} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={`font-medium text-sm ${isDone && !isActive ? "line-through text-muted-foreground" : ""}`}>
                              {ex.name}
                            </div>
                            <div className="flex flex-wrap gap-x-2 mt-0.5 text-xs text-muted-foreground">
                              {ex.reps && <span>{t("aiCoach.repsShort", { reps: ex.reps })}</span>}
                              {ex.sets && <span>· {t("aiCoach.setsShort", { sets: ex.sets })}</span>}
                              {ex.restTime ? <span>· {t("aiCoach.restShort", { seconds: ex.restTime })}</span> : null}
                              {ex.duration && !ex.reps && <span>{secondsLabel(t, ex.duration)}</span>}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  ) : isExercisesLoading ? (
                    <div className="text-sm text-muted-foreground">{t("aiCoach.loadingExercises")}</div>
                  ) : (
                    <div className="text-sm text-muted-foreground">{t("aiCoach.noExercises")}</div>
                  )}
                </CardContent>
              </Card>

              {/* Complete Workout button — hiện khi tất cả exercise đã done */}
              {programExercises.length > 0 &&
                completedExercises.size >= programExercises.length && (
                <Card className="border-2 border-primary/50 bg-primary/5">
                  <CardContent className="pt-6 text-center space-y-4">
                    <PartyPopper className="mx-auto h-10 w-10 text-primary-strong" />
                    <div>
                      <p className="font-bold text-lg text-primary-strong">{t("aiCoach.workoutComplete")}</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {t("aiCoach.exercisesSummary", {
                          count: completedExercises.size,
                          time: formatTime(workoutTime),
                        })}
                        {aiEnabled ? ` · ${totalCalories} cal` : ""}
                      </p>
                    </div>
                    <Button
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
                      onClick={handleCompleteDay}
                      disabled={isCompletingDay}
                    >
                      {isCompletingDay ? (
                        <>
                          <svg className="animate-spin w-4 h-4 mr-2" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                          </svg>
                          {t("aiCoach.saving")}
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 mr-2" />
                          {t("aiCoach.completeWorkout")}
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Session summary */}
              <Card className="bg-primary/5">
                <CardHeader>
                  <CardTitle className="text-lg">{t("aiCoach.sessionSummary")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {/* Workout Time — shown for both modes */}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t("aiCoach.workoutTime")}</span>
                    <span className="font-semibold font-mono">{formatTime(workoutTime)}</span>
                  </div>
                  {/* AI-only stats */}
                  {aiEnabled && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("aiCoach.totalReps")}</span>
                        <span className="font-semibold">{repCounter.count}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("aiCoach.totalCalories")}</span>
                        <span className="font-semibold">{totalCalories}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("aiCoach.exerciseType")}</span>
                        <span className="font-semibold capitalize">
                          {t(exTypeKeys[exType])}
                        </span>
                      </div>
                    </>
                  )}
                  {/* Exercises progress — shown for both modes */}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t("aiCoach.exercisesDone")}</span>
                    <span className="font-semibold">{completedExercises.size}/{programExercises.length}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

      {/* Cảnh báo mất tiến độ khi rời buổi tập giữa chừng */}
      <AlertDialog
        open={leaveGuard.open}
        onOpenChange={(next) => {
          if (!next) leaveGuard.stay();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("aiCoach.leave.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("aiCoach.leave.desc", {
                time: formatTime(workoutTime),
                done: completedExercises.size,
                total: programExercises.length,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={leaveGuard.stay}>
              {t("aiCoach.leave.stay")}
            </Button>
            <Button variant="destructive" onClick={leaveGuard.confirmLeave}>
              {t("aiCoach.leave.confirm")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <FaceVerificationGate
        open={isFaceGateOpen}
        onOpenChange={handleFaceGateOpenChange}
        onVerified={(lease) => void handleFaceVerified(lease)}
      />
    </div>
  );
}

export default function AICoachPage() {
  return (
    <Suspense>
      <AICoachContent />
    </Suspense>
  );
}