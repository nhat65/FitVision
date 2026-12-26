import type { Locale } from "@/lib/i18n";

/**
 * Lấy chữ viết tắt từ họ tên để hiển thị trong avatar tròn khi chuyên gia
 * chưa có ảnh: "Nguyễn Thu Hà" → "TH", "Trần Quốc Bảo" → "QB".
 */
export function getExpertInitials(name: string | null | undefined): string {
  const words = (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  const picked =
    words.length === 1 ? [words[0]] : words.slice(-2);
  return picked
    .map((word) => Array.from(word)[0] ?? "")
    .join("")
    .toUpperCase();
}

/** Chọn nội dung theo ngôn ngữ hiện tại, fallback về tiếng Việt nếu trống. */
export function localizedText(
  locale: Locale,
  vi: string | null | undefined,
  en: string | null | undefined,
): string {
  const viText = vi?.trim() ?? "";
  const enText = en?.trim() ?? "";
  if (locale === "en") return enText || viText;
  return viText || enText;
}
