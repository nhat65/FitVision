"use client";

import { useI18n } from "@/components/providers/language-provider";

/**
 * Bản mô phỏng giao diện buổi tập AI Coach.
 * Dựng bằng token + SVG, không dùng ảnh ngoài để không phụ thuộc Cloudinary.
 */
export function SessionPreview() {
  const { t } = useI18n();

  return (
    <figure className="relative mx-auto w-full max-w-[420px]">
      <div className="overflow-hidden rounded-2xl border border-border bg-stage text-stage-foreground">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gold-soft">
            <span
              className="h-2 w-2 rounded-full bg-gold"
              aria-hidden="true"
            />
            {t("landing.preview.live")}
          </span>
          <span className="font-mono text-xs text-stage-muted">00:42</span>
        </div>

        <div className="relative aspect-[4/3] overflow-hidden">
          <svg
            viewBox="0 0 240 280"
            className="h-full w-full text-gold-soft"
            role="img"
            aria-label={t("landing.preview.cameraAlt")}
          >
            <g
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* đầu */}
              <circle cx="118" cy="48" r="16" fill="currentColor" />
              {/* cổ + thân */}
              <path d="M118 64 L118 78" />
              <path d="M118 78 L110 150" />
              {/* vai + tay trái */}
              <path d="M110 92 L88 112" />
              <path d="M88 112 L64 132" />
              <path d="M64 132 L48 156" />
              {/* vai + tay phải */}
              <path d="M110 92 L134 110" />
              <path d="M134 110 L158 130" />
              <path d="M158 130 L176 152" />
              {/* hông */}
              <path d="M110 150 L92 166" />
              <path d="M110 150 L128 166" />
              {/* chân trái */}
              <path d="M92 166 L72 198" />
              <path d="M72 198 L80 240" />
              <path d="M80 240 L62 246" />
              {/* chân phải */}
              <path d="M128 166 L150 198" />
              <path d="M150 198 L142 240" />
              <path d="M142 240 L160 246" />
              {/* sàn */}
              <path
                d="M40 246 L200 246"
                strokeOpacity="0.18"
                strokeWidth="3"
              />
            </g>
            <g fill="currentColor">
              <circle cx="110" cy="92" r="4" />
              <circle cx="88" cy="112" r="4" />
              <circle cx="64" cy="132" r="4" />
              <circle cx="134" cy="110" r="4" />
              <circle cx="158" cy="130" r="4" />
              <circle cx="110" cy="150" r="4" />
              <circle cx="92" cy="166" r="4" />
              <circle cx="128" cy="166" r="4" />
              <circle cx="72" cy="198" r="4" />
              <circle cx="150" cy="198" r="4" />
              <circle cx="80" cy="240" r="4" />
              <circle cx="142" cy="240" r="4" />
            </g>
          </svg>

          <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-xs text-stage-foreground">
            {t("landing.preview.kneeAngle", { value: 94 })}
          </span>
          <span className="absolute bottom-3 left-3 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-xs text-stage-foreground">
            {t("landing.preview.exercise")} ·{" "}
            {t("landing.preview.set", { current: 2, total: 3 })}
          </span>
        </div>

        <div className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10">
          <div className="px-2 py-3 text-center">
            <p className="font-display text-2xl font-bold text-gold-soft">12</p>
            <p className="mt-0.5 text-xs text-stage-muted">
              {t("landing.preview.reps")}
            </p>
          </div>
          <div className="px-2 py-3 text-center">
            <p className="font-display text-2xl font-bold text-stage-foreground">
              2/3
            </p>
            <p className="mt-0.5 text-xs text-stage-muted">
              {t("landing.preview.sets")}
            </p>
          </div>
          <div className="px-2 py-3 text-center">
            <p className="font-display text-2xl font-bold text-stage-foreground">
              60s
            </p>
            <p className="mt-0.5 text-xs text-stage-muted">
              {t("landing.preview.rest")}
            </p>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-muted-foreground">
        {t("landing.preview.caption")}
      </figcaption>
    </figure>
  );
}
