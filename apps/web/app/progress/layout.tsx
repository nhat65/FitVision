import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Tiến độ của tôi",
  description:
    "Theo dõi số buổi đã tập, chuỗi ngày và biểu đồ tiến độ theo tuần, theo tháng.",
  path: "/progress",
  noindex: true,
});

export default function ProgressLayout({ children }: { children: ReactNode }) {
  return children;
}
