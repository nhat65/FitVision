import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Chương trình của tôi",
  description:
    "Các chương trình bạn đã tham gia, tiến độ từng chương trình và buổi tập tiếp theo.",
  path: "/my-programs",
  noindex: true,
});

export default function MyProgramsLayout({ children }: { children: ReactNode }) {
  return children;
}
