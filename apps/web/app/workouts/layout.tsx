import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Chương trình tập luyện",
  description:
    "Chương trình bodyweight 28–40 ngày, 3–4 buổi mỗi tuần, có AI đếm rep và nhắc tư thế. Chọn theo độ khó và mục tiêu.",
  path: "/workouts",
  noindex: false,
});

export default function WorkoutsLayout({ children }: { children: ReactNode }) {
  return children;
}
