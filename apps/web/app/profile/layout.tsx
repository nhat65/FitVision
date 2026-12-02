import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Hồ sơ của tôi",
  description:
    "Quản lý tài khoản, thông tin thể lực và mật khẩu FitVision AI.",
  path: "/profile",
  noindex: true,
});

export default function ProfileLayout({ children }: { children: ReactNode }) {
  return children;
}
