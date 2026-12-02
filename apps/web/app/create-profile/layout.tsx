import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Hoàn thiện hồ sơ",
  description:
    "Điền chiều cao, cân nặng và mục tiêu để AI Coach chọn chương trình phù hợp.",
  path: "/create-profile",
  noindex: true,
});

export default function CreateProfileLayout({ children }: { children: ReactNode }) {
  return children;
}
