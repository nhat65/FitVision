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
import {
  Clock,
  Flame,
  ArrowRight,
  Lock,
  Play,
  Dumbbell,
} from "lucide-react";
import type { Workout } from "@/app/workouts/page"; // Import type từ page
import { PricingModal } from "@/components/payment/pricing-modal";
import { getCurrentUser, type UserProfile } from "@/lib/user-store";
import { useI18n } from "@/components/providers/language-provider";
import type { TranslationKey } from "@/lib/i18n";
import { formatCurrency } from "@/lib/format";
import { goalLabel, durationLabel } from "@/lib/workout-labels";
import { difficultyColors } from "@/lib/workout-data";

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

export function WorkoutCard({
  workout,
  isEnrolled = false,
  onEnroll,
}: WorkoutCardProps) {
  const { t, locale } = useI18n();
  const [pricingOpen, setPricingOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const cover = workout.imageUrl ?? null;

  // localStorage chỉ có ở client → đọc sau khi mount để tránh lệch hydration
  useEffect(() => {
    setUser(getCurrentUser());
  }, []);

  return (
    <>
      <Card className="group flex h-full flex-col gap-0 overflow-hidden pt-0 pb-0 transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg">
        {/* Ảnh bìa chương trình */}
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-secondary">
          {cover ? (
            <>
              <img
                src={cover}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover sepia-[0.14] saturate-[0.92] transition-transform duration-500 group-hover:scale-[1.04]"
              />
              {/* Lớp tối giúp chữ trên ảnh luôn đọc được */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-linear-to-t from-stage/85 via-stage/15 to-transparent"
              />
            </>
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Dumbbell
                className="h-12 w-12 text-primary-strong/30"
                aria-hidden="true"
              />
            </div>
          )}

          {/* Thời lượng & calo trên ảnh */}
          <div
            className={`absolute inset-x-0 bottom-0 flex items-center justify-between px-4 pb-3 text-xs font-medium ${
              cover ? "text-stage-foreground" : "text-muted-foreground"
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {durationLabel(t, workout.durationPerSession)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5 text-gold-soft" />
              {workout.caloriesPerSession} kcal
            </span>
          </div>

          {(workout.isPremium || isEnrolled) && (
            <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5">
              {workout.isPremium && (
                <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-stage/70 px-2.5 py-1 text-[11px] font-medium text-gold-soft">
                  <Lock className="h-3 w-3" />
                  {t("workouts.card.premium")}
                </span>
              )}
              {isEnrolled && (
                <span className="inline-block rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground">
                  {t("workouts.card.enrolled")}
                </span>
              )}
            </div>
          )}
        </div>

        <CardHeader className="gap-2 px-5 pt-5">
          <div className="flex flex-wrap items-start gap-2">
            <span
              className={`inline-block rounded-full border px-3 py-1 text-xs font-medium ${difficultyColors[workout.difficulty]}`}
            >
              {t(difficultyKeys[workout.difficulty])}
            </span>
            <span className="inline-block rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary-strong">
              {t("workouts.card.days", { count: workout.totalDays })}
            </span>
            {workout.sessionsPerWeek ? (
              <span className="inline-block rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
                {t("workouts.card.perWeek", {
                  count: workout.sessionsPerWeek,
                })}
              </span>
            ) : null}
          </div>

          <CardTitle className="mt-1 text-xl transition-colors group-hover:text-primary-strong">
            {workout.name}
          </CardTitle>
          <CardDescription className="line-clamp-2">
            {workout.description}
          </CardDescription>
        </CardHeader>

        {/* flex-1 để chiếm phần còn lại của thẻ */}
        <CardContent className="flex flex-1 flex-col gap-4 px-5 pb-5">
          <div className="flex flex-wrap gap-2">
            {workout.goals.slice(0, 3).map((goal, index) => (
              <span
                key={index}
                className="rounded-md bg-secondary px-2 py-1 text-xs text-muted-foreground"
              >
                {goalLabel(t, goal)}
              </span>
            ))}
            {workout.goals.length > 3 && (
              <span className="rounded-md bg-secondary px-2 py-1 text-xs text-muted-foreground">
                {t("workouts.card.more", { count: workout.goals.length - 3 })}
              </span>
            )}
          </div>

          {workout.isPremium && (
            <div className="rounded-lg border border-accent/30 bg-accent/10 p-3 text-sm">
              <div className="font-semibold text-accent">
                {formatCurrency(Number(workout.price ?? 0), locale)}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                {t("workouts.card.aiMonitoring", {
                  fee: formatCurrency(
                    Number(workout.aiMonitoringFee ?? 9.99),
                    locale,
                  ),
                })}
              </div>
            </div>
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
