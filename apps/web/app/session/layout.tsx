import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Buổi tập hôm nay",
  description:
    "Buổi tập hôm nay với hướng dẫn từng động tác và tuỳ chọn bật camera để AI theo dõi.",
  path: "/session",
  noindex: true,
});

export default function SessionLayout({ children }: { children: ReactNode }) {
  return children;
}
