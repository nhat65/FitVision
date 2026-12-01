"use client";

import { InfoPage } from "@/components/site/info-page";
import { useI18n } from "@/components/providers/language-provider";
import { infoPages } from "@/lib/site-content";

export default function CareersPage() {
  const { locale } = useI18n();
  return <InfoPage content={infoPages.careers[locale]} />;
}
