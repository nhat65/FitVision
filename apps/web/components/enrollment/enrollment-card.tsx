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
import { Plan, ProgramEnrollment } from "@/app/my-programs/page";
import { useI18n } from "@/components/providers/language-provider";
import { durationLabel } from "@/lib/workout-labels";
import { formatDate } from "@/lib/format";

interface EnrollmentCardProps {
  enrollment: ProgramEnrollment;
  program: Plan;
}

export function EnrollmentCard({ enrollment, program }: EnrollmentCardProps) {
  const { t, locale } = useI18n();
  const cover = program.imageUrl ?? null;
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
    <Card className="flex h-full flex-col overflow-hidden transition-colors hover:border-primary/50">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="relative flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-secondary">
              {cover ? (
                <img src={cover} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card">
                  <Dumbbell
                    className="h-4 w-4 text-primary-strong/45"
                    aria-hidden="true"
                  />
                </span>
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

      <CardContent className="flex flex-1 flex-col gap-4">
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
              {durationLabel(t, program.durationPerSession)}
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
              {program.caloriesPerSession
                ? `${program.caloriesPerSession} kcal`
                : "—"}
            </div>
          </div>
        </div>

        {/* Start Date */}
        <div className="text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            {t("enrollment.started", {
              date: formatDate(enrollment.startDate, locale),
            })}
          </div>
        </div>

        {/* Action Button */}
        <Button
          asChild
          className="mt-auto w-full"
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
