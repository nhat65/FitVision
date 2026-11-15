"use client";

import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Calendar,
  Flame,
  Clock,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
} from "lucide-react";
import { format } from "date-fns";
import { enUS, vi as viLocale } from "date-fns/locale";
import { Plan, ProgramEnrollment } from "@/app/my-programs/page";
import { useI18n } from "@/components/providers/language-provider";
import { getProgramCover } from "@/lib/program-media";

interface EnrollmentCardProps {
  enrollment: ProgramEnrollment;
  program: Plan;
}

export function EnrollmentCard({ enrollment, program }: EnrollmentCardProps) {
  const { t, locale } = useI18n();
  const cover = getProgramCover(program);
  const sessionsPerWeek = program.sessionsPerWeek || 3;

  const fallbackTotalSessions =
    (program.durationWeeks || Math.ceil((program.totalDays || 30) / 7)) *
    sessionsPerWeek;

  // Ưu tiên số liệu BE đã tính sẵn
  const totalSessions = enrollment.totalSessions ?? fallbackTotalSessions;

  const completedDaysCount =
    enrollment.completedSessions ??
    (Array.isArray(enrollment.completedDays)
      ? enrollment.completedDays.length
      : 0);

  const progressPercentage =
    enrollment.progressPercentage ??
    (totalSessions > 0
      ? Math.min(Math.round((completedDaysCount / totalSessions) * 100), 100)
      : 0);

  const isCompleted =
    enrollment.completed === true ||
    (totalSessions > 0 && completedDaysCount >= totalSessions);

  return (
    <Card className="overflow-hidden transition-all hover:border-primary/50">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-secondary">
              {cover ? (
                <img src={cover} alt="" className="h-full w-full object-cover" />
              ) : (
                <Dumbbell className="m-auto h-6 w-6 text-primary-strong/40" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center gap-2">
                <CardTitle className="text-xl">{program.name}</CardTitle>
                {isCompleted && (
                  <CheckCircle2 className="w-5 h-5 text-primary-strong" />
                )}
              </div>
              <CardDescription className="text-sm">
                {t("enrollment.workoutProgram")}
              </CardDescription>
            </div>
          </div>

          <div className="text-right">
            <div className="text-sm font-semibold text-primary-strong">
              {progressPercentage}%
            </div>
            <div className="text-xs text-muted-foreground">
              {t("enrollment.sessions", {
                done: completedDaysCount,
                total: totalSessions,
              })}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Progress Bar */}
        <div className="space-y-2">
          <Progress value={progressPercentage} className="h-2" />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{t("enrollment.trainingProgress")}</span>
            {isCompleted ? (
              <span className="font-semibold text-primary-strong">
                {t("enrollment.completed")}
              </span>
            ) : (
              <span>
                {t("enrollment.sessionsLeft", {
                  count: Math.max(totalSessions - completedDaysCount, 0),
                })}
              </span>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg bg-secondary/30 p-2">
            <div className="text-xs text-muted-foreground">
              {t("enrollment.duration")}
            </div>
            <div className="mt-1 flex items-center gap-1 text-sm font-semibold">
              <Clock className="w-4 h-4" />
              {program.durationPerSession || "45 mins"}
            </div>
          </div>

          <div className="rounded-lg bg-secondary/30 p-2">
            <div className="text-xs text-muted-foreground">
              {t("enrollment.sessionsPerWeek")}
            </div>
            <div className="mt-1 text-sm font-semibold">
              {t("enrollment.sessionsPerWeekValue", {
                count: sessionsPerWeek,
              })}
            </div>
          </div>

          <div className="rounded-lg bg-secondary/30 p-2">
            <div className="text-xs text-muted-foreground">
              {t("enrollment.calories")}
            </div>
            <div className="mt-1 flex items-center gap-1 text-sm font-semibold">
              <Flame className="w-4 h-4 text-accent" />
              {program.caloriesPerSession || "400"}
            </div>
          </div>
        </div>

        {/* Start Date */}
        <div className="text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            {t("enrollment.started", {
              date: format(new Date(enrollment.startDate), "MMM d, yyyy", {
                locale: locale === "vi" ? viLocale : enUS,
              }),
            })}
          </div>
        </div>

        {/* Action Button */}
        <Button
          asChild
          className="w-full"
          variant={isCompleted ? "outline" : "default"}
        >
          <Link href={`/workouts/${program.id}`}>
            {isCompleted ? t("enrollment.review") : t("enrollment.continue")}
            <ChevronRight className="ml-1 h-4 w-4" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
