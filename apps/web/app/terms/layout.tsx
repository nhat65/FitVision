import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";
import { infoPages } from "@/lib/site-content";

export const metadata: Metadata = pageMetadata({
  title: infoPages.terms.vi.title,
  description: infoPages.terms.vi.intro,
  path: "/terms",
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
