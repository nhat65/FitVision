"use client";

import { useI18n } from "@/components/providers/language-provider";

type Point = { x: number; y: number };

/**
 * Bộ xương dáng squat nhìn nghiêng, hướng sang phải:
 * hông lùi ra sau, đầu gối đẩy về trước, thân trên ngả nhẹ, tay đưa ra trước
 * để giữ thăng bằng. Mọi đường vẽ suy ra từ các điểm khớp dưới đây nên nhãn
 * "góc gối" luôn khớp với hình.
 */
const HEAD = { cx: 131, cy: 60, r: 14 };
const NECK: Point = { x: 126, y: 74 };
const SHOULDER: Point = { x: 121, y: 92 };
const ELBOW: Point = { x: 154, y: 107 };
const WRIST: Point = { x: 184, y: 103 };
const HIP: Point = { x: 104, y: 160 };
const KNEE: Point = { x: 156, y: 194 };
const ANKLE: Point = { x: 116, y: 248 };
const HEEL: Point = { x: 104, y: 248 };
const TOE: Point = { x: 140, y: 248 };

const GROUND_Y = 248;

const polyline = (...points: Point[]) =>
  `M${points.map((point) => `${point.x} ${point.y}`).join(" L")}`;

function jointAngle(a: Point, b: Point, c: Point) {
  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };
  const dot = v1.x * v2.x + v1.y * v2.y;
  const magnitude = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y);
  const cosine = Math.min(1, Math.max(-1, dot / magnitude));
  return Math.round((Math.acos(cosine) * 180) / Math.PI);
}

/** Cung tròn nhỏ tại khớp b, nối hướng tới a và hướng tới c. */
function jointArc(a: Point, b: Point, c: Point, radius: number) {
  const unit = (from: Point, to: Point) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    return { x: dx / length, y: dy / length };
  };

  const d1 = unit(b, a);
  const d2 = unit(b, c);
  const start = { x: b.x + d1.x * radius, y: b.y + d1.y * radius };
  const end = { x: b.x + d2.x * radius, y: b.y + d2.y * radius };
  const sweep = d1.x * d2.y - d1.y * d2.x > 0 ? 1 : 0;

  return `M${start.x.toFixed(1)} ${start.y.toFixed(1)} A${radius} ${radius} 0 0 ${sweep} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
}

const KNEE_ANGLE = jointAngle(HIP, KNEE, ANKLE);
const KNEE_ARC = jointArc(HIP, KNEE, ANKLE, 24);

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

        <div className="relative aspect-square overflow-hidden">
          <svg
            viewBox="80 30 122 232"
            className="h-full w-full text-gold-soft"
            role="img"
            aria-label={t("landing.preview.cameraAlt")}
          >
            {/* sàn */}
            <path
              d={`M40 ${GROUND_Y} L240 ${GROUND_Y}`}
              stroke="currentColor"
              strokeOpacity="0.16"
              strokeWidth="3"
            />

            <g
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* cổ + thân */}
              <path d={polyline(NECK, SHOULDER, HIP)} />

              {/* tay đưa ra trước giữ thăng bằng */}
              <path d={polyline(SHOULDER, ELBOW, WRIST)} />

              {/* chân: hông → gối → cổ chân, bàn chân đặt phẳng */}
              <path d={polyline(HIP, KNEE, ANKLE)} />
              <path d={polyline(HEEL, TOE)} />

              {/* cung đo góc gối */}
              <path
                d={KNEE_ARC}
                stroke="var(--gold)"
                strokeOpacity="0.9"
                strokeWidth="2"
              />
            </g>

            <g fill="currentColor">
              <circle cx={HEAD.cx} cy={HEAD.cy} r={HEAD.r} />
              <circle cx={SHOULDER.x} cy={SHOULDER.y} r="3.5" />
              <circle cx={ELBOW.x} cy={ELBOW.y} r="3.5" />
              <circle cx={WRIST.x} cy={WRIST.y} r="3.5" />
              <circle cx={HIP.x} cy={HIP.y} r="3.5" />
              <circle cx={ANKLE.x} cy={ANKLE.y} r="3.5" />

              {/* khớp gối đang được đo */}
              <circle cx={KNEE.x} cy={KNEE.y} r="5" fill="var(--gold)" />
            </g>
          </svg>

          <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-xs text-stage-foreground">
            {t("landing.preview.exercise")} ·{" "}
            {t("landing.preview.set", { current: 2, total: 3 })}
          </span>
          <span className="absolute bottom-3 right-3 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-xs text-stage-foreground">
            {t("landing.preview.kneeAngle", { value: KNEE_ANGLE })}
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
