"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock, Flame, ArrowRight, Lock, Play, Dumbbell } from "lucide-react";
import type { Workout } from "@/app/workouts/page"; // Import type từ page
import { PricingModal } from "@/components/payment/pricing-modal";
import { getCurrentUser, type UserProfile } from "@/lib/user-store";
import { useI18n } from "@/components/providers/language-provider";
import type { TranslationKey } from "@/lib/i18n";
import { formatCurrency } from "@/lib/format";
import { AI_MONTHLY_PRICE } from "@/lib/pricing";
import { goalLabel, durationLabel } from "@/lib/workout-labels";

interface WorkoutCardProps {
  workout: Workout;
  isEnrolled?: boolean;
  onEnroll?: (planId: string) => void;
}

const difficultyKeys: Record<
  Workout["difficulty"],
  TranslationKey
> = {
  beginner: "workouts.difficulty.beginner",
  intermediate: "workouts.difficulty.intermediate",
  advanced: "workouts.difficulty.advanced",
};

const difficultyDots: Record<Workout["difficulty"], string> = {
  beginner: "bg-success",
  intermediate: "bg-warning",
  advanced: "bg-destructive",
};

export function WorkoutCard({
  workout,
  isEnrolled = false,
  onEnroll,
}: WorkoutCardProps) {
  const { t, locale } = useI18n();
  const [pricingOpen, setPricingOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const cover = workout.imageUrl ?? null;
  const goals = workout.goals.slice(0, 3).map((goal) => goalLabel(t, goal));

  // localStorage chỉ có ở client → đọc sau khi mount để tránh lệch hydration
  useEffect(() => {
    setUser(getCurrentUser());
  }, []);

  return (
    <>
      <Card className="group flex h-full flex-col gap-0 overflow-hidden pt-0 pb-0 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg">
        {/* Ảnh bìa: giữ chỗ cho ảnh thật, chưa có ảnh thì dùng placeholder có chủ đích */}
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-secondary">
          {cover ? (
            <img
              src={cover}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover sepia-[0.14] saturate-[0.92] transition-transform duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-border bg-card">
                <Dumbbell
                  className="h-6 w-6 text-primary-strong/45"
                  aria-hidden="true"
                />
              </span>
            </span>
          )}

          {/* Độ khó nằm trên ảnh để phần thân card chỉ còn tiêu đề + mô tả */}
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card/95 px-2.5 py-1 text-xs font-medium text-foreground">
            <span
              className={`h-1.5 w-1.5 rounded-full ${difficultyDots[workout.difficulty]}`}
              aria-hidden="true"
            />
            {t(difficultyKeys[workout.difficulty])}
          </span>

          {(workout.isPremium || isEnrolled) && (
            <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5">
              {workout.isPremium && (
                <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-stage/80 px-2.5 py-1 text-xs font-medium text-gold-soft">
                  <Lock className="h-3 w-3" />
                  {t("workouts.card.premium")}
                </span>
              )}
              {isEnrolled && (
                <span className="inline-block rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
                  {t("workouts.card.enrolled")}
                </span>
              )}
            </div>
          )}
        </div>

        <CardHeader className="gap-2 px-5 pt-5">
          <CardTitle className="text-xl transition-colors group-hover:text-primary-strong">
            <Link href={`/workouts/${workout.id}`} className="hover:underline">
              {workout.name}
            </Link>
          </CardTitle>
          <CardDescription className="line-clamp-2">
            {workout.description}
          </CardDescription>
        </CardHeader>

        {/* flex-1 để chiếm phần còn lại của thẻ */}
        <CardContent className="flex flex-1 flex-col gap-3 px-5 pb-5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span>{t("workouts.card.days", { count: workout.totalDays })}</span>
            {workout.sessionsPerWeek ? (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {t("workouts.card.perWeek", {
                    count: workout.sessionsPerWeek,
                  })}
                </span>
              </>
            ) : null}
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {durationLabel(t, workout.durationPerSession)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              {workout.caloriesPerSession} kcal
            </span>
          </div>

          {goals.length > 0 && (
            <p className="line-clamp-1 text-xs text-muted-foreground">
              {goals.join(" · ")}
              {workout.goals.length > 3
                ? ` · ${t("workouts.card.more", {
                    count: workout.goals.length - 3,
                  })}`
                : ""}
            </p>
          )}

          {workout.isPremium && (
            <p className="text-xs">
              <span className="font-semibold text-accent">
                {formatCurrency(Number(workout.price ?? 0), locale)}
              </span>
              <span className="text-muted-foreground">
                {" · "}
                {t("workouts.card.aiMonitoring", {
                  fee: formatCurrency(
                    Number(workout.aiMonitoringFee ?? AI_MONTHLY_PRICE),
                    locale,
                  ),
                })}
              </span>
            </p>
          )}

          {/* mt-auto đẩy button xuống sát đáy */}
          <div className="mt-auto pt-2">
            {isEnrolled ? (
              <Button asChild className="w-full">
                <Link href={`/workouts/${workout.id}`}>
                  <Play className="mr-2 h-4 w-4" />
                  {t("workouts.card.continue")}
                </Link>
              </Button>
            ) : (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  if (!user) {
                    window.location.href = "/login";
                  } else if (workout.isPremium) {
                    setPricingOpen(true);
                  } else {
                    onEnroll?.(workout.id);
                  }
                }}
              >
                {user
                  ? t("workouts.card.enroll")
                  : t("workouts.card.signInToEnroll")}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {user && workout.isPremium && !isEnrolled && (
        <PricingModal
          open={pricingOpen}
          onOpenChange={setPricingOpen}
          program={workout}
          onSuccess={() => {
            window.location.href = `/workouts/${workout.id}`;
          }}
        />
      )}
    </>
  );
}
