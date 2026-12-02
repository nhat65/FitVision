import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Tạo tài khoản",
  description:
    "Tạo tài khoản FitVision AI để bắt đầu chương trình tập đầu tiên.",
  path: "/signup",
  noindex: true,
});

export default function SignupLayout({ children }: { children: ReactNode }) {
  return children;
}
