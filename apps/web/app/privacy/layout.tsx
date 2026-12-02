import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";
import { infoPages } from "@/lib/site-content";

export const metadata: Metadata = pageMetadata({
  title: infoPages.privacy.vi.title,
  description: infoPages.privacy.vi.intro,
  path: "/privacy",
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
