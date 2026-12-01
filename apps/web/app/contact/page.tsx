"use client";

import { useMemo } from "react";
import { InfoPage } from "@/components/site/info-page";
import { useI18n } from "@/components/providers/language-provider";
import { infoPages, SUPPORT_EMAIL } from "@/lib/site-content";

export default function ContactPage() {
  const { locale } = useI18n();

  const content = useMemo(() => {
    const base = infoPages.contact[locale];
    if (!SUPPORT_EMAIL) return base;

    // Chỉ hiện khối email khi đã cấu hình hộp thư thật.
    const emailSection = {
      heading: locale === "vi" ? "Email hỗ trợ" : "Support email",
      paragraphs: [
        locale === "vi"
          ? "Gửi mô tả vấn đề kèm ảnh chụp màn hình nếu có. Email được trả lời trong 1–2 ngày làm việc."
          : "Send a description of the issue with a screenshot if possible. Email is answered within 1–2 business days.",
      ],
      links: [{ label: SUPPORT_EMAIL, href: `mailto:${SUPPORT_EMAIL}` }],
    };

    return {
      ...base,
      sections: [emailSection, ...base.sections],
    };
  }, [locale]);

  return <InfoPage content={content} />;
}
