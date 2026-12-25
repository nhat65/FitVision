"use client";

/**
 * Theo dõi cử động khuôn mặt (chớp mắt, quay đầu) bằng MediaPipe Face Mesh.
 *
 * Face-api landmark 68 chỉ cho biết vị trí mắt tương đối, không đủ nhạy với
 * mí mắt khép; Face Mesh theo dõi trực tiếp viền mắt nên EAR chênh lệch rõ
 * giữa mắt mở và mắt nhắm. Ảnh khung hình chỉ xử lý on-device, không gửi đi.
 */

const FACE_MESH_VERSION = "0.4.1633559619";
const FACE_MESH_CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@${FACE_MESH_VERSION}`;

// Các điểm viền mắt ngoài của Face Mesh (chuẩn 468 điểm).
const LEFT_EYE = [33, 160, 158, 133, 153, 144];
const RIGHT_EYE = [362, 385, 387, 263, 373, 380];

export interface LivenessFrame {
  ear: number;
  yaw: number;
}

interface FaceMeshPoint {
  x: number;
  y: number;
  z: number;
}

export interface FaceMeshResults {
  multiFaceLandmarks?: FaceMeshPoint[][];
}

interface FaceMeshInstance {
  setOptions(options: Record<string, unknown>): void;
  onResults(callback: (results: FaceMeshResults) => void): void;
  send(input: { image: HTMLVideoElement }): Promise<void>;
  close?(): void;
}

declare global {
  interface Window {
    FaceMesh?: new (config: {
      locateFile: (file: string) => string;
    }) => FaceMeshInstance;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadFaceMeshScript(): Promise<void> {
  if (typeof window !== "undefined" && window.FaceMesh) {
    return Promise.resolve();
  }
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `${FACE_MESH_CDN}/face_mesh.js`;
      script.async = true;
      script.crossOrigin = "anonymous";
      script.onload = () => {
        if (window.FaceMesh) resolve();
        else {
          scriptPromise = null;
          reject(new Error("FaceMesh global missing"));
        }
      };
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error("Failed to load FaceMesh"));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

function computeLivenessFrame(
  landmarks: FaceMeshPoint[],
  aspect: number,
): LivenessFrame | null {
  if (landmarks.length < 468) return null;

  // MediaPipe trả toạ độ x, y chuẩn hoá theo chiều rộng và chiều cao video.
  // Đưa y về cùng đơn vị với x để khoảng cách không bị méo theo tỉ lệ khung.
  const yScale = 1 / (aspect || 4 / 3);
  const dist = (a: FaceMeshPoint, b: FaceMeshPoint): number =>
    Math.hypot(a.x - b.x, (a.y - b.y) * yScale);

  const eyeAspectRatio = (indices: number[]): number => {
    const points = indices.map((index) => landmarks[index]);
    const vertical1 = dist(points[1], points[5]);
    const vertical2 = dist(points[2], points[4]);
    const horizontal = dist(points[0], points[3]);
    if (horizontal <= 0) return 0;
    return (vertical1 + vertical2) / (2 * horizontal);
  };

  const earLeft = eyeAspectRatio(LEFT_EYE);
  const earRight = eyeAspectRatio(RIGHT_EYE);
  const ear = (earLeft + earRight) / 2;

  // Điểm mắt trái/phải: tâm hai đuôi mắt; chóp mũi là điểm 1.
  const leftCenter = {
    x: (landmarks[33].x + landmarks[133].x) / 2,
    y: ((landmarks[33].y + landmarks[133].y) / 2) * yScale,
  };
  const rightCenter = {
    x: (landmarks[362].x + landmarks[263].x) / 2,
    y: ((landmarks[362].y + landmarks[263].y) / 2) * yScale,
  };
  const eyeDistance = Math.hypot(
    leftCenter.x - rightCenter.x,
    leftCenter.y - rightCenter.y,
  );
  if (eyeDistance <= 0) return null;
  const nose = landmarks[1];
  const eyeCenterX = (leftCenter.x + rightCenter.x) / 2;
  // Ảnh camera chưa lật gương: quay sang trái của người dùng làm chóp mũi
  // dịch sang phải trong ảnh (yaw > 0).
  const yaw = (nose.x - eyeCenterX) / eyeDistance;

  return { ear, yaw };
}

export interface FaceLivenessTracker {
  process(video: HTMLVideoElement, aspect: number): Promise<LivenessFrame | null>;
  close(): void;
}

export async function createFaceLivenessTracker(): Promise<FaceLivenessTracker> {
  await loadFaceMeshScript();
  const FaceMeshConstructor = window.FaceMesh;
  if (!FaceMeshConstructor) {
    throw new Error("FaceMesh unavailable");
  }

  const mesh = new FaceMeshConstructor({
    locateFile: (file: string) => `${FACE_MESH_CDN}/${file}`,
  });
  mesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: false,
    minDetectionConfidence: 0.45,
    minTrackingConfidence: 0.45,
  });

  let pendingResolver: ((results: FaceMeshResults) => void) | null = null;
  mesh.onResults((results) => {
    const resolver = pendingResolver;
    pendingResolver = null;
    resolver?.(results);
  });

  let closed = false;

  const process = (
    video: HTMLVideoElement,
    aspect: number,
  ): Promise<LivenessFrame | null> =>
    new Promise((resolve) => {
      if (closed) {
        resolve(null);
        return;
      }

      let settled = false;
      let timer: number | null = null;
      const finish = (results: FaceMeshResults | null) => {
        if (settled) return;
        settled = true;
        pendingResolver = null;
        if (timer !== null) window.clearTimeout(timer);
        const landmarks = results?.multiFaceLandmarks?.[0];
        resolve(landmarks ? computeLivenessFrame(landmarks, aspect) : null);
      };

      pendingResolver = (results) => finish(results);
      timer = window.setTimeout(() => finish(null), 4000);
      mesh
        .send({ image: video })
        .then(() => finish(null))
        .catch(() => finish(null));
    });

  const close = () => {
    closed = true;
    pendingResolver = null;
    try {
      mesh.close?.();
    } catch {
      // ignore
    }
  };

  return { process, close };
}
