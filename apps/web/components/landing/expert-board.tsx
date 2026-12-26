"use client";

import { useState } from "react";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import { useI18n } from "@/components/providers/language-provider";
import type { TranslationKey } from "@/lib/i18n";

interface Expert {
  /**
   * Ảnh chân dung thật của chuyên gia sau khi upload (ví dụ
   * `/experts/nguyen-thu-ha.jpg`). Để trống khi chưa có ảnh — giao diện
   * chỉ hiển thị hình tròn với chữ viết tắt, không vẽ minh hoạ.
   */
  photo?: string;
  initials: string;
  nameKey: TranslationKey;
  roleKey: TranslationKey;
  credentialKey: TranslationKey;
  bioKey: TranslationKey;
  altKey: TranslationKey;
}

const EXPERTS: Expert[] = [
  {
    initials: "TH",
    nameKey: "landing.experts.medical.name",
    roleKey: "landing.experts.medical.role",
    credentialKey: "landing.experts.medical.credential",
    bioKey: "landing.experts.medical.bio",
    altKey: "landing.experts.medical.alt",
  },
  {
    initials: "QB",
    nameKey: "landing.experts.strength.name",
    roleKey: "landing.experts.strength.role",
    credentialKey: "landing.experts.strength.credential",
    bioKey: "landing.experts.strength.bio",
    altKey: "landing.experts.strength.alt",
  },
  {
    initials: "HN",
    nameKey: "landing.experts.ai.name",
    roleKey: "landing.experts.ai.role",
    credentialKey: "landing.experts.ai.credential",
    bioKey: "landing.experts.ai.bio",
    altKey: "landing.experts.ai.alt",
  },
];

function ExpertAvatar({ expert }: { expert: Expert }) {
  const { t } = useI18n();
  const [photoFailed, setPhotoFailed] = useState(false);
  const alt = t(expert.altKey);
  const showPhoto = Boolean(expert.photo) && !photoFailed;

  return (
    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-border bg-secondary">
      {showPhoto && expert.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={expert.photo}
          alt={alt}
          loading="lazy"
          onError={() => setPhotoFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span
          role="img"
          aria-label={alt}
          className="flex h-full w-full items-center justify-center font-display text-xl font-semibold text-primary-strong"
        >
          {expert.initials}
        </span>
      )}
    </div>
  );
}

export function ExpertBoard() {
  const { t } = useI18n();

  return (
    <section className="border-t border-border/70 bg-card/40">
      <div className="shell-container py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-strong">
            {t("landing.experts.eyebrow")}
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold uppercase leading-tight tracking-tight text-balance sm:text-4xl">
            {t("landing.experts.title")}
          </h2>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            {t("landing.experts.description")}
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {EXPERTS.map((expert) => (
            <article
              key={expert.nameKey}
              className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm"
            >
              <div className="flex items-center gap-4">
                <ExpertAvatar expert={expert} />
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-semibold">
                    {t(expert.nameKey)}
                  </h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {t(expert.roleKey)}
                  </p>
                </div>
              </div>
              <p className="mt-4 flex items-start gap-1.5 text-xs font-semibold leading-5 text-primary-strong">
                <BadgeCheck
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{t(expert.credentialKey)}</span>
              </p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {t(expert.bioKey)}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-8 space-y-2 border-t border-border/70 pt-5">
          <p className="flex items-start gap-2 text-sm leading-6 text-foreground">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-primary-strong"
              aria-hidden="true"
            />
            <span>{t("landing.experts.note")}</span>
          </p>
          <p className="text-xs leading-5 text-muted-foreground">
            {t("landing.experts.disclaimer")}
          </p>
        </div>
      </div>
    </section>
  );
}
