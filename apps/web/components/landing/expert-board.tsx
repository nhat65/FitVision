"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import { useI18n } from "@/components/providers/language-provider";
import { useHomepageContent } from "@/hooks/useHomepage";
import { getExpertInitials, localizedText } from "@/lib/homepage";
import type { TranslationKey } from "@/lib/i18n";

interface DisplayExpert {
  id: string;
  name: string;
  role: string;
  credential: string;
  bio: string;
  photo?: string | null;
}

interface FallbackExpert {
  id: string;
  nameKey: TranslationKey;
  roleKey: TranslationKey;
  credentialKey: TranslationKey;
  bioKey: TranslationKey;
}

const FALLBACK_EXPERTS: FallbackExpert[] = [
  {
    id: "fallback-medical",
    nameKey: "landing.experts.medical.name",
    roleKey: "landing.experts.medical.role",
    credentialKey: "landing.experts.medical.credential",
    bioKey: "landing.experts.medical.bio",
  },
  {
    id: "fallback-strength",
    nameKey: "landing.experts.strength.name",
    roleKey: "landing.experts.strength.role",
    credentialKey: "landing.experts.strength.credential",
    bioKey: "landing.experts.strength.bio",
  },
  {
    id: "fallback-ai",
    nameKey: "landing.experts.ai.name",
    roleKey: "landing.experts.ai.role",
    credentialKey: "landing.experts.ai.credential",
    bioKey: "landing.experts.ai.bio",
  },
];

function ExpertAvatar({ expert }: { expert: DisplayExpert }) {
  const { t } = useI18n();
  const [photoFailed, setPhotoFailed] = useState(false);
  const alt = t("landing.experts.photoAlt", { name: expert.name });
  const showPhoto = Boolean(expert.photo) && !photoFailed;

  useEffect(() => {
    setPhotoFailed(false);
  }, [expert.photo]);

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
          {getExpertInitials(expert.name)}
        </span>
      )}
    </div>
  );
}

export function ExpertBoard() {
  const { t, locale } = useI18n();
  const { data, isLoading, isError } = useHomepageContent();

  const fallbackExperts: DisplayExpert[] = FALLBACK_EXPERTS.map((expert) => ({
    id: expert.id,
    name: t(expert.nameKey),
    role: t(expert.roleKey),
    credential: t(expert.credentialKey),
    bio: t(expert.bioKey),
  }));

  const experts: DisplayExpert[] =
    !data || isLoading || isError
      ? fallbackExperts
      : data.experts.map((expert) => ({
          id: expert.id,
          name: localizedText(locale, expert.nameVi, expert.nameEn),
          role: localizedText(locale, expert.roleVi, expert.roleEn),
          credential: localizedText(
            locale,
            expert.credentialVi,
            expert.credentialEn,
          ),
          bio: localizedText(locale, expert.bioVi, expert.bioEn),
          photo: expert.photoUrl,
        }));

  // Admin đã xoá toàn bộ chuyên gia: ẩn khối thay vì hiện lại dữ liệu tĩnh.
  if (experts.length === 0) return null;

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
          {experts.map((expert) => (
            <article
              key={expert.id}
              className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm"
            >
              <div className="flex items-center gap-4">
                <ExpertAvatar expert={expert} />
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-semibold">
                    {expert.name}
                  </h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {expert.role}
                  </p>
                </div>
              </div>
              {expert.credential ? (
                <p className="mt-4 flex items-start gap-1.5 text-xs font-semibold leading-5 text-primary-strong">
                  <BadgeCheck
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{expert.credential}</span>
                </p>
              ) : null}
              {expert.bio ? (
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {expert.bio}
                </p>
              ) : null}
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
