import { ApiError } from "@/lib/api";
import type { TranslationKey, TranslationVars } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

type TranslateFn = (key: TranslationKey, vars?: TranslationVars) => string;

export function getFaceErrorMessage(
  error: unknown,
  t: TranslateFn,
  locale: Locale,
  options: { fallbackKey?: TranslationKey; context?: "profile" | "session" } = {},
): string {
  const fallbackKey =
    options.fallbackKey ??
    (options.context === "profile"
      ? "profile.face.enrollFailed"
      : "face.error.generic");

  if (!(error instanceof ApiError)) return t(fallbackKey);

  const payload =
    error.payload && typeof error.payload === "object"
      ? (error.payload as Record<string, unknown>)
      : {};
  const code = error.code;

  if (code === "FACE_LOCKED") {
    const lockedUntil =
      typeof payload.lockedUntil === "string" ? payload.lockedUntil : null;
    return t("face.error.locked", {
      time: lockedUntil ? formatDateTime(lockedUntil, locale) : "—",
    });
  }
  if (code === "FACE_MISMATCH") {
    const remaining = Number(payload.remainingAttempts);
    return t("face.error.mismatch", {
      count: Number.isFinite(remaining) ? remaining : 0,
    });
  }
  if (
    code === "FACE_CHALLENGE_EXPIRED" ||
    code === "FACE_CHALLENGE_INVALID" ||
    code === "FACE_LIVENESS_INCOMPLETE" ||
    code === "FACE_VERIFICATION_EXPIRED"
  ) {
    return t("face.error.expired");
  }
  if (code === "FACE_PASSWORD_REQUIRED") {
    return t("profile.face.passwordRequired");
  }
  if (code === "FACE_PASSWORD_INVALID") {
    return t("profile.face.passwordInvalid");
  }
  if (code === "FACE_CONSENT_REQUIRED") {
    return t("face.gate.consentRequired");
  }
  if (code === "FACE_NOT_ENROLLED") {
    return t("face.error.notEnrolled");
  }
  if (code === "AI_SUBSCRIPTION_INVALID") {
    return t("face.error.subscription");
  }
  return t(fallbackKey);
}
