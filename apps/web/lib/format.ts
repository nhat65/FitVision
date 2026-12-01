import type { Locale } from "@/lib/i18n";

const INTL_LOCALE: Record<Locale, string> = {
  vi: "vi-VN",
  en: "en-US",
};

function toDate(value?: string | Date | null): Date | null {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  // "yyyy-mm-dd" phải hiểu là ngày theo giờ máy, nếu để Date() tự parse
  // sẽ thành 00:00 UTC và lệch sang ngày trước ở múi giờ âm.
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) {
    const date = new Date(
      Number(dateOnly[1]),
      Number(dateOnly[2]) - 1,
      Number(dateOnly[3]),
    );
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Ngày hôm nay theo giờ máy, dạng "yyyy-mm-dd" (dùng cho max của ô ngày). */
export function todayISO(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** 19/11/2026 */
export function formatDate(
  value: string | Date | null | undefined,
  locale: Locale = "vi",
): string {
  const date = toDate(value);
  if (!date) return "—";
  return date.toLocaleDateString(INTL_LOCALE[locale], {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** 19/11/2026 14:30 */
export function formatDateTime(
  value: string | Date | null | undefined,
  locale: Locale = "vi",
): string {
  const date = toDate(value);
  if (!date) return "—";
  return date.toLocaleString(INTL_LOCALE[locale], {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** 1.234.567 */
export function formatNumber(
  value: number | null | undefined,
  locale: Locale = "vi",
): string {
  if (value == null || Number.isNaN(value)) return "0";
  return value.toLocaleString(INTL_LOCALE[locale]);
}

/** $1,234.00 / 1.234,00 US$ */
export function formatCurrency(
  value: number | null | undefined,
  locale: Locale = "vi",
  currency = "USD",
): string {
  if (value == null || Number.isNaN(value)) value = 0;
  return value.toLocaleString(INTL_LOCALE[locale], {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Tên hiển thị dự phòng khi tài khoản chưa có hồ sơ.
 * "trinh@gmail.com" → "Trinh"; "nguyen.van.a@..." → "Nguyen Van A".
 */
export function nameFromEmail(email?: string | null): string | null {
  if (!email) return null;
  const local = email.split("@")[0]?.replace(/\d+/g, "").trim();
  if (!local) return null;
  const words = local.split(/[._-]+/).filter(Boolean);
  if (!words.length) return null;
  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** "2 giờ trước" / "2 hours ago" */
export function formatRelativeTime(
  value: string | Date | null | undefined,
  locale: Locale = "vi",
): string {
  const date = toDate(value);
  if (!date) return "—";

  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  const abs = Math.abs(diffSeconds);

  const rtf = new Intl.RelativeTimeFormat(
    locale === "vi" ? "vi" : "en",
    { numeric: "auto" },
  );

  if (abs < 60) return rtf.format(diffSeconds, "second");
  if (abs < 3600) return rtf.format(Math.round(diffSeconds / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSeconds / 3600), "hour");
  if (abs < 2592000) return rtf.format(Math.round(diffSeconds / 86400), "day");
  if (abs < 31536000)
    return rtf.format(Math.round(diffSeconds / 2592000), "month");
  return rtf.format(Math.round(diffSeconds / 31536000), "year");
}

/** 2026-11-19 → Thứ Năm, 19/11 */
export function formatChartDay(dateKey: string, locale: Locale = "vi"): string {
  const date = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateKey;
  return date.toLocaleDateString(INTL_LOCALE[locale], {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  });
}
