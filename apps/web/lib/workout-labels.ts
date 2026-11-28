import type { TranslationKey, TranslationVars } from "@/lib/i18n";

type Translate = (key: TranslationKey, vars?: TranslationVars) => string;

/**
 * Mục tiêu chương trình lưu trong DB là chuỗi tiếng Anh tự do
 * ("Fat Loss", "Core Strength"...). Map các giá trị đã biết sang i18n,
 * giữ nguyên chuỗi gốc nếu chưa có bản dịch.
 */
const GOAL_KEYS: Record<string, TranslationKey> = {
  "fat loss": "goal.fatLoss",
  "giảm mỡ": "goal.fatLoss",
  "weight loss": "goal.weightLoss",
  "giảm cân": "goal.weightLoss",
  "full body strength": "goal.fullBodyStrength",
  "sức mạnh toàn thân": "goal.fullBodyStrength",
  "core strength": "goal.coreStrength",
  "sức mạnh lõi": "goal.coreStrength",
  "posture improvement": "goal.postureImprovement",
  "cải thiện tư thế": "goal.postureImprovement",
  "muscle gain": "goal.muscleGain",
  "tăng cơ": "goal.muscleGain",
  "health improvement": "goal.healthImprovement",
  "nâng cao sức khoẻ": "goal.healthImprovement",
  endurance: "goal.endurance",
  "sức bền": "goal.endurance",
  flexibility: "goal.flexibility",
  "dẻo dai": "goal.flexibility",
  mobility: "goal.mobility",
  "linh hoạt": "goal.mobility",
  "stress relief": "goal.stressRelief",
  "giảm căng thẳng": "goal.stressRelief",
  "heart health": "goal.heartHealth",
  "sức khoẻ tim mạch": "goal.heartHealth",
};

export function goalLabel(t: Translate, value: string): string {
  const key = GOAL_KEYS[value.trim().toLowerCase()];
  return key ? t(key) : value;
}

/**
 * "30 min" → "30 phút"; "1 hour" → "1 giờ"; "20-25 min" → "20-25 phút".
 * Giữ nguyên nếu không khớp định dạng.
 */
export function durationLabel(t: Translate, value: string | null | undefined) {
  if (!value) return "—";
  const hour = value.match(/^(\d+(?:[.,]\d+)?)\s*hours?/i);
  if (hour) return t("common.duration.hours", { count: hour[1] });
  const minute = value.match(/^([\d-]+)\s*min/i);
  if (minute) return t("common.duration.minutes", { count: minute[1] });
  return value;
}

/** "30-60 seconds" → "30-60 giây"; giữ nguyên nếu không khớp. */
export function secondsLabel(t: Translate, value: string | null | undefined) {
  if (!value) return "";
  const match = value.match(/^([\d-]+)\s*seconds?$/i);
  return match ? t("aiCoach.secondsShort", { count: match[1] }) : value;
}
