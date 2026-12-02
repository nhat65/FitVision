import type { Metadata } from "next";

/**
 * URL công khai của site, dùng cho canonical, sitemap và ảnh OG.
 * Đặt `NEXT_PUBLIC_SITE_URL` khi deploy; fallback localhost để dev không lỗi.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/+$/, "");

export const SITE_NAME = "FitVision AI";

export const DEFAULT_DESCRIPTION =
  "Tập luyện cùng huấn luyện viên AI: camera theo dõi 33 điểm khớp, đếm rep và nhắc tư thế ngay trên điện thoại. Chương trình bodyweight 28–40 ngày, không cần phòng gym.";

interface PageMetadataInput {
  title: string;
  description: string;
  /** Đường dẫn tuyệt đối trên site, ví dụ "/workouts". */
  path?: string;
  /** Trang riêng tư: yêu cầu đăng nhập hoặc không nên xuất hiện trên Google. */
  noindex?: boolean;
}

/** Metadata thống nhất cho mọi trang: title, description, canonical, OG, Twitter. */
export function pageMetadata({
  title,
  description,
  path,
  noindex = false,
}: PageMetadataInput): Metadata {
  const canonical = path ? `${SITE_URL}${path}` : undefined;

  return {
    title,
    description,
    ...(canonical ? { alternates: { canonical } } : {}),
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title,
      description,
      siteName: SITE_NAME,
      locale: "vi_VN",
      type: "website",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: SITE_NAME }],
      ...(canonical ? { url: canonical } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/opengraph-image"],
    },
  };
}
