"use client";

import { useEffect, useRef, useState } from "react";
import { Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

type Segment = "d" | "m" | "y";

/** Thứ tự ngày/tháng/năm theo ngôn ngữ đang dùng. */
const ORDER: Record<string, Segment[]> = {
  vi: ["d", "m", "y"],
  en: ["m", "d", "y"],
};

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function isoToParts(iso: string): { d: string; m: string; y: string } | null {
  const match = ISO_DATE.exec(iso);
  if (!match) return null;
  return { y: match[1], m: match[2], d: match[3] };
}

/** "2000-02-01" → "01/02/2000" (vi) hoặc "02/01/2000" (en). */
export function isoToDisplay(iso: string, locale: string): string {
  const parts = isoToParts(iso);
  if (!parts) return "";
  const order = ORDER[locale] ?? ORDER.vi;
  return order.map((segment) => parts[segment]).join("/");
}

/** "01/02/2000" (vi) → "2000-02-01"; trả về "" nếu chưa đủ hoặc không hợp lệ. */
export function displayToIso(text: string, locale: string): string {
  const digits = text.replace(/\D/g, "");
  if (digits.length !== 8) return "";
  const order = ORDER[locale] ?? ORDER.vi;
  const values: Record<Segment, string> = { d: "", m: "", y: "" };
  let cursor = 0;
  for (const segment of order) {
    const size = segment === "y" ? 4 : 2;
    values[segment] = digits.slice(cursor, cursor + size);
    cursor += size;
  }
  const day = Number(values.d);
  const month = Number(values.m);
  const year = Number(values.y);
  if (year < 1900) return "";
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return "";
  }
  return `${values.y}-${values.m}-${values.d}`;
}

/** Chèn dấu "/" theo đúng thứ tự của ngôn ngữ khi người dùng gõ. */
function maskInput(raw: string, locale: string): string {
  const order = ORDER[locale] ?? ORDER.vi;
  const sizes = order.map((segment) => (segment === "y" ? 4 : 2));
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  let result = "";
  let cursor = 0;
  for (let i = 0; i < order.length; i += 1) {
    const chunk = digits.slice(cursor, cursor + sizes[i]);
    if (!chunk) break;
    result += (i > 0 ? "/" : "") + chunk;
    cursor += sizes[i];
  }
  return result;
}

interface DateFieldProps {
  id: string;
  /** Giá trị ISO "yyyy-mm-dd" (chuỗi rỗng khi chưa có). */
  value: string;
  onChange: (iso: string) => void;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  /** Ngày lớn nhất được chọn, dạng ISO. */
  max?: string;
  withIcon?: boolean;
  /** Báo cho form biết ô đang có nội dung nhưng chưa phải ngày hợp lệ. */
  onInvalidChange?: (invalid: boolean) => void;
}

/**
 * Ô nhập ngày hiển thị theo locale của ứng dụng (dd/mm/yyyy với tiếng Việt)
 * thay vì theo locale của trình duyệt như `input type="date"`.
 */
export function DateField({
  id,
  value,
  onChange,
  className,
  disabled,
  required,
  max,
  withIcon = true,
  onInvalidChange,
}: DateFieldProps) {
  const { t, locale } = useI18n();
  const [text, setText] = useState(() => isoToDisplay(value, locale));
  const [error, setError] = useState<"" | "invalid" | "future">("");
  const lastEmitted = useRef(value);
  const lastLocale = useRef(locale);
  const notifyRef = useRef(onInvalidChange);
  notifyRef.current = onInvalidChange;

  const updateError = (next: "" | "invalid" | "future") => {
    if (next !== error) notifyRef.current?.(next !== "");
    setError(next);
  };

  // Đồng bộ khi giá trị bên ngoài đổi (ví dụ bấm Huỷ hoặc nạp dữ liệu hồ sơ)
  // hoặc khi người dùng chuyển ngôn ngữ (thứ tự ngày/tháng thay đổi).
  useEffect(() => {
    const localeChanged = lastLocale.current !== locale;
    if (localeChanged) lastLocale.current = locale;
    if (localeChanged || value !== lastEmitted.current) {
      lastEmitted.current = value;
      setText(isoToDisplay(value, locale));
      setError("");
      notifyRef.current?.(false);
    }
  }, [value, locale]);

  const commit = (nextText: string) => {
    setText(nextText);
    const digits = nextText.replace(/\D/g, "");
    if (digits.length < 8) {
      updateError("");
      if (lastEmitted.current !== "") {
        lastEmitted.current = "";
        onChange("");
      }
      return;
    }
    const iso = displayToIso(nextText, locale);
    if (!iso) {
      updateError("invalid");
      if (lastEmitted.current !== "") {
        lastEmitted.current = "";
        onChange("");
      }
      return;
    }
    if (max && iso > max) {
      updateError("future");
      if (lastEmitted.current !== "") {
        lastEmitted.current = "";
        onChange("");
      }
      return;
    }
    updateError("");
    if (lastEmitted.current !== iso) {
      lastEmitted.current = iso;
      onChange(iso);
    }
  };

  const errorMessage =
    error === "invalid"
      ? t("common.dateInvalid")
      : error === "future"
        ? t("common.dateFuture")
        : "";

  // Khi rời ô mà vẫn thiếu số (ví dụ "12/0"), báo lỗi luôn thay vì để
  // form gửi đi một ngày rỗng.
  const handleBlur = () => {
    if (!text) {
      updateError("");
      return;
    }
    if (text.replace(/\D/g, "").length < 8 && !error) updateError("invalid");
  };

  return (
    <div className="space-y-1.5">
      <div className="relative">
        {withIcon && (
          <Calendar
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        )}
        <Input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="bday"
          placeholder={t("common.datePlaceholder")}
          value={text}
          onChange={(event) => commit(maskInput(event.target.value, locale))}
          onBlur={handleBlur}
          disabled={disabled}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorMessage ? `${id}-error` : undefined}
          className={cn(withIcon && "pl-10", error && "border-destructive", className)}
        />
      </div>
      {errorMessage && (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
