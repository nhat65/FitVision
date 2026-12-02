import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/seo";

export const alt = `${SITE_NAME} — huấn luyện viên thể hình AI`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Ảnh chia sẻ mặc định: nền kem, logo thật, câu định vị sản phẩm.
 * Satori chỉ nhận style inline và mã màu trực tiếp (không đọc được CSS var
 * hay class Tailwind), nên các token màu của app được chép lại ở đây.
 */
const COLORS = { bg: "#f4eee2", ink: "#2a2418", muted: "#6f675c", line: "#d8cbb0", gold: "#7f5e10" }; // ui-audit-ignore — ảnh OG render bằng satori, không dùng được token CSS

export default async function OpengraphImage() {
  const icon = await readFile(join(process.cwd(), "public", "icon-192.png"));
  const iconSrc = `data:image/png;base64,${icon.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: COLORS.bg,
          padding: "64px 80px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={iconSrc}
            alt=""
            width={68}
            height={68}
            style={{ borderRadius: 16 }}
          />
          <div
            style={{
              display: "flex",
              fontSize: 38,
              fontWeight: 700,
              letterSpacing: 2,
              color: COLORS.ink,
            }}
          >
            FITVISION
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 22,
            paddingBottom: 36,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 68,
              fontWeight: 700,
              lineHeight: 1.12,
              color: COLORS.ink,
              maxWidth: 940,
            }}
          >
            Huấn luyện viên thể hình AI trong túi bạn
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 30,
              lineHeight: 1.45,
              color: COLORS.muted,
              maxWidth: 880,
            }}
          >
            Camera theo dõi 33 điểm khớp, đếm rep và nhắc tư thế. Chương trình
            bodyweight 28–40 ngày.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `1px solid ${COLORS.line}`,
            paddingTop: 22,
            fontSize: 24,
            color: COLORS.muted,
          }}
        >
          <div style={{ display: "flex" }}>FitVision AI</div>
          <div
            style={{
              display: "flex",
              color: COLORS.gold,
              fontWeight: 700,
            }}
          >
            Không cần phòng gym
          </div>
        </div>
      </div>
    ),
    size,
  );
}
