import { ApiError, fetchApi } from "@/lib/api";

export type FaceAction = "blink" | "turn_left" | "turn_right";

export interface FaceStatus {
  enrolled: boolean;
  locked: boolean;
  lockedUntil: string | null;
  lastVerifiedAt: string | null;
  consentAt: string | null;
  consentVersion: string;
  modelVersion: string;
  maxFailedAttempts: number;
  lockMinutes: number;
}

export interface FaceChallenge {
  challengeId: string;
  challengeToken: string;
  actions: FaceAction[];
  expiresAt: string;
}

export interface FaceVerificationResult {
  verified: boolean;
  verificationToken: string;
  expiresAt: string;
}

export interface FaceEnrollResult {
  enrolled: boolean;
  consentVersion: string;
  modelVersion: string;
  verified: boolean;
  verificationToken: string | null;
  expiresAt: string | null;
}

export interface AiSessionLeaseStart {
  leaseId: string;
  deviceId: string;
  heartbeatIntervalMs: number;
  leaseTimeoutSeconds: number;
  replacedPreviousSession: boolean;
}

const DEVICE_ID_KEY = "fitvision_device_id";

export function getDeviceId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const created =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(DEVICE_ID_KEY, created);
    return created;
  } catch {
    return `dev-${Date.now()}`;
  }
}

export function getDeviceLabel(): string {
  if (typeof navigator === "undefined") return "Thiết bị";
  const ua = navigator.userAgent;
  const os = /Android/i.test(ua)
    ? "Android"
    : /iPhone|iPad|iPod/i.test(ua)
      ? "iOS"
      : /Windows/i.test(ua)
        ? "Windows"
        : /Mac OS X|Macintosh/i.test(ua)
          ? "macOS"
          : /Linux/i.test(ua)
            ? "Linux"
            : "Thiết bị";
  const browser = /Edg\//i.test(ua)
    ? "Edge"
    : /Chrome\//i.test(ua)
      ? "Chrome"
      : /Firefox\//i.test(ua)
        ? "Firefox"
        : /Safari\//i.test(ua)
          ? "Safari"
          : "Trình duyệt";
  return `${browser} · ${os}`;
}

export async function fetchFaceStatus(): Promise<FaceStatus> {
  return fetchApi<FaceStatus>("/face/status");
}

export async function createFaceChallenge(): Promise<FaceChallenge> {
  return fetchApi<FaceChallenge>("/face/challenge", { method: "POST" });
}

export async function enrollFace(payload: {
  challengeId: string;
  challengeToken: string;
  descriptor: number[];
  performedActions: string[];
  consentAccepted: boolean;
  consentVersion: string;
  currentPassword?: string;
  deviceId?: string;
}): Promise<FaceEnrollResult> {
  return fetchApi<FaceEnrollResult>("/face/enroll", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function verifyFace(payload: {
  challengeId: string;
  challengeToken: string;
  descriptor: number[];
  performedActions: string[];
  deviceId: string;
}): Promise<FaceVerificationResult> {
  return fetchApi<FaceVerificationResult>("/face/verify", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteFaceCredential(
  currentPassword: string,
): Promise<{ enrolled: boolean }> {
  return fetchApi<{ enrolled: boolean }>("/face/credential", {
    method: "DELETE",
    body: JSON.stringify({ currentPassword }),
  });
}

export async function startAiSessionLease(payload: {
  verificationToken: string;
  deviceId: string;
  deviceLabel?: string;
}): Promise<AiSessionLeaseStart> {
  return fetchApi<AiSessionLeaseStart>("/ai-sessions/start", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function heartbeatAiSessionLease(
  leaseId: string,
  deviceId: string,
): Promise<{ leaseId: string; active: boolean }> {
  return fetchApi<{ leaseId: string; active: boolean }>(
    `/ai-sessions/${leaseId}/heartbeat`,
    {
      method: "POST",
      body: JSON.stringify({ deviceId }),
    },
  );
}

export async function endAiSessionLease(
  leaseId: string,
  deviceId: string,
): Promise<{ leaseId: string; ended: boolean }> {
  return fetchApi<{ leaseId: string; ended: boolean }>(
    `/ai-sessions/${leaseId}/end`,
    {
      method: "POST",
      body: JSON.stringify({ deviceId }),
      keepalive: true,
    },
  );
}

export function getApiErrorCode(error: unknown): string | undefined {
  return error instanceof ApiError ? error.code : undefined;
}

export function getApiErrorPayload(error: unknown): Record<string, unknown> {
  if (error instanceof ApiError && error.payload && typeof error.payload === "object") {
    return error.payload as Record<string, unknown>;
  }
  return {};
}
