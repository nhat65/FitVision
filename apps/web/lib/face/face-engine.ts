"use client";

/**
 * Bộ nhận diện khuôn mặt chạy hoàn toàn trong trình duyệt.
 * Model được tải động lần đầu để không làm nặng bundle ban đầu của trang.
 */

type FaceApiModule = typeof import("@vladmandic/face-api");

export interface FaceFrameResult {
  descriptor: number[] | null;
  ear: number;
  yaw: number;
  faceWidth: number;
}

export interface LivenessResult {
  blink: boolean;
  turnLeft: boolean;
  turnRight: boolean;
}

const MODEL_BASE_URL = "/models/face-api";

let apiPromise: Promise<FaceApiModule> | null = null;
let modelsLoaded = false;
let detectorOptions: InstanceType<
  FaceApiModule["TinyFaceDetectorOptions"]
> | null = null;

export async function loadFaceModels(): Promise<FaceApiModule> {
  if (!apiPromise) {
    apiPromise = import("@vladmandic/face-api")
      .then(async (faceapi) => {
        if (!modelsLoaded) {
          await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_BASE_URL),
            faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_BASE_URL),
            faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_BASE_URL),
          ]);
          modelsLoaded = true;
        }
        return faceapi;
      })
      .catch((error) => {
        apiPromise = null;
        throw error;
      });
  }
  return apiPromise;
}

function distance(
  a: { x: number; y: number },
  b: { x: number; y: number },
): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Eye Aspect Ratio từ 6 điểm mắt của mô hình 68 landmark. */
function eyeAspectRatio(
  points: Array<{ x: number; y: number }>,
  indices: number[],
): number {
  const eye = indices.map((index) => points[index]);
  if (eye.some((point) => !point)) return 0;
  const vertical1 = distance(eye[1], eye[5]);
  const vertical2 = distance(eye[2], eye[4]);
  const horizontal = distance(eye[0], eye[3]);
  if (horizontal <= 0) return 0;
  return (vertical1 + vertical2) / (2 * horizontal);
}

const LEFT_EYE = [36, 37, 38, 39, 40, 41];
const RIGHT_EYE = [42, 43, 44, 45, 46, 47];

function buildFrameResult(
  points: Array<{ x: number; y: number }>,
  faceWidth: number,
  descriptor: number[] | null,
): FaceFrameResult | null {
  if (points.length < 68) return null;

  const earLeft = eyeAspectRatio(points, LEFT_EYE);
  const earRight = eyeAspectRatio(points, RIGHT_EYE);
  const ear = (earLeft + earRight) / 2;

  // Góc quay đầu tương đối: vị trí chóp mũi (30) so với trung điểm hai mắt.
  const leftCenter = averagePoint(points, LEFT_EYE);
  const rightCenter = averagePoint(points, RIGHT_EYE);
  const eyeCenter = {
    x: (leftCenter.x + rightCenter.x) / 2,
    y: (leftCenter.y + rightCenter.y) / 2,
  };
  const eyeDistance = distance(leftCenter, rightCenter) || 1;
  const nose = points[30];
  // Ảnh camera chưa lật gương: quay sang trái của người dùng làm chóp mũi
  // dịch sang phải trong ảnh (yaw > 0).
  const yaw = (nose.x - eyeCenter.x) / eyeDistance;

  return { descriptor, ear, yaw, faceWidth };
}

/**
 * Nhận diện khuôn mặt trên một khung video.
 *
 * Mặc định chỉ chạy detector + landmark (nhẹ hơn) để dùng cho các tác vụ
 * kiểm tra tư thế khuôn mặt; chỉ khi `withDescriptor` bật mới chạy thêm
 * mạng nhận dạng (~130ms/khung) cho các khung thu mẫu. Vòng lặp liveness
 * (chớp mắt/quay đầu) dùng Face Mesh ở `face-liveness.ts` để bám mí mắt
 * nhạy hơn trên video.
 */
export async function detectFaceFrame(
  faceapi: FaceApiModule,
  video: HTMLVideoElement,
  withDescriptor = false,
): Promise<FaceFrameResult | null> {
  if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
    return null;
  }
  if (!detectorOptions) {
    detectorOptions = new faceapi.TinyFaceDetectorOptions({
      inputSize: 224,
      scoreThreshold: 0.4,
    });
  }

  if (withDescriptor) {
    const detection = await faceapi
      .detectSingleFace(video, detectorOptions)
      .withFaceLandmarks()
      .withFaceDescriptor();
    if (!detection) return null;
    return buildFrameResult(
      detection.landmarks.positions,
      detection.detection.box.width,
      Array.from(detection.descriptor),
    );
  }

  const detection = await faceapi
    .detectSingleFace(video, detectorOptions)
    .withFaceLandmarks();
  if (!detection) return null;
  return buildFrameResult(
    detection.landmarks.positions,
    detection.detection.box.width,
    null,
  );
}

function averagePoint(
  points: Array<{ x: number; y: number }>,
  indices: number[],
): { x: number; y: number } {
  let x = 0;
  let y = 0;
  for (const index of indices) {
    x += points[index].x;
    y += points[index].y;
  }
  return { x: x / indices.length, y: y / indices.length };
}

export function averageDescriptors(descriptors: number[][]): number[] {
  if (!descriptors.length) return [];
  const length = descriptors[0].length;
  const result = new Array<number>(length).fill(0);
  for (const descriptor of descriptors) {
    for (let i = 0; i < length; i += 1) {
      result[i] += descriptor[i];
    }
  }
  for (let i = 0; i < length; i += 1) {
    result[i] /= descriptors.length;
  }
  return result;
}

export const FACE_LIVENESS = {
  // EAR của Face Mesh (MediaPipe) tách rõ mắt mở (~0.35-0.42) và mắt nhắm
  // (~0.06-0.15). Ngưỡng chớp mắt thích nghi theo mức EAR mắt mở của chính
  // người dùng: coi là nhắm khi EAR tụt dưới 65% mức mở thường, mở lại khi
  // hồi phục trên 82%; blink 1 khung chỉ được tính khi mí khép rất sâu.
  blinkClosedRatio: 0.65,
  blinkClosedFloor: 0.12,
  blinkOpenRatio: 0.82,
  blinkOpenMinDelta: 0.05,
  blinkDeepRatio: 0.45,
  turnThreshold: 0.2,
  frontalYawThreshold: 0.24,
  frontalEarMin: 0.14,
  minFaceWidth: 72,
};

export function isFrontal(frame: FaceFrameResult): boolean {
  return (
    Math.abs(frame.yaw) <= FACE_LIVENESS.frontalYawThreshold &&
    frame.ear >= FACE_LIVENESS.frontalEarMin &&
    frame.faceWidth >= FACE_LIVENESS.minFaceWidth
  );
}
