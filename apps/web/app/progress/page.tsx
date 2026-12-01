"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Flame,
  Clock,
  Target,
  TrendingUp,
  Calendar,
  Zap,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { getAccessToken } from "@/lib/auth-store";
import {
  useProgressSummary,
  useWeeklyStats,
  useMonthlyStats,
  useRecentSessions,
  type WeeklyStatItem,
  type MonthlyStatItem,
  type SessionItem,
} from "@/hooks/useProgress";
import { useI18n } from "@/components/providers/language-provider";
import type { TranslationKey } from "@/lib/i18n";

const dayKeys: Record<string, TranslationKey> = {
  Mon: "progress.day.mon",
  Tue: "progress.day.tue",
  Wed: "progress.day.wed",
  Thu: "progress.day.thu",
  Fri: "progress.day.fri",
  Sat: "progress.day.sat",
  Sun: "progress.day.sun",
};

/* ─── Sub-components ─────────────────────────────────────────────────────── */

function StatCard({
  icon: Icon,
  label,
  value,
  subtext,
  iconColor = "text-primary-strong",
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  subtext?: string;
  iconColor?: string;
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground sm:text-sm">{label}</p>
            <p className="mt-1 whitespace-nowrap text-2xl font-bold sm:text-3xl">
              {value}
            </p>
            {subtext && (
              <p className="mt-1 text-xs text-muted-foreground">{subtext}</p>
            )}
          </div>
          <div
            className={`hidden shrink-0 rounded-xl bg-secondary p-3 sm:block ${iconColor}`}
          >
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function WeeklyChart({ data }: { data: WeeklyStatItem[] }) {
  const { t } = useI18n();
  // Biểu đồ phản ánh số buổi tập trong tuần (calories có thể = 0 khi tập không AI)
  const maxWorkouts = Math.max(...data.map((d) => d.workouts), 1);
  // BE trả tuần theo thứ tự Mon → Sun
  const todayIndex = (new Date().getDay() + 6) % 7;
  const hasWorkouts = data.some((d) => d.workouts > 0);

  // Tuần trống: 7 cột xám cao bằng nhau trông như biểu đồ bị lỗi, nên thay
  // bằng một khối thông báo có cùng chiều cao.
  if (!hasWorkouts) {
    return (
      <div className="flex h-32 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-secondary/40 px-4 text-center">
        <Calendar className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">{t("progress.weeklyEmpty")}</p>
      </div>
    );
  }

  return (
    <div className="flex h-32 items-end justify-between gap-2">
      {data.map((item, index) => {
        const height =
          item.workouts > 0 ? (item.workouts / maxWorkouts) * 100 : 4;
        const isToday = index === todayIndex;

        return (
          <div
            key={item.day}
            className="flex-1 flex flex-col items-center gap-2"
            title={t("progress.workoutTooltip", {
              count: item.workouts,
              calories: item.calories,
            })}
          >
            <div
              className={`w-full rounded-t-md transition-[width] duration-300 ${
                item.workouts > 0 ? "bg-primary" : "bg-secondary"
              } ${
                isToday
                  ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                  : ""
              }`}
              style={{ height: `${height}%`, minHeight: "12px" }}
            />
            <span
              className={`text-xs ${
                isToday
                  ? "font-bold text-primary-strong"
                  : "text-muted-foreground"
              }`}
            >
              {dayKeys[item.day] ? t(dayKeys[item.day]) : item.day}
            </span>
          </div>
        );
      })}
    </div>
  );
}

const monthNumbers: Record<string, number> = {
  Jan: 1,
  Feb: 2,
  Mar: 3,
  Apr: 4,
  May: 5,
  Jun: 6,
  Jul: 7,
  Aug: 8,
  Sep: 9,
  Oct: 10,
  Nov: 11,
  Dec: 12,
};

function formatWeekLabel(label: string, locale: "vi" | "en") {
  if (locale === "en") return label;

  return label.replace(/([A-Z][a-z]{2}) (\d{1,2})/g, (match, month, day) => {
    const monthNumber = monthNumbers[month];
    return monthNumber ? `${day} thg ${monthNumber}` : match;
  });
}

function MonthlyChart({ data }: { data: MonthlyStatItem[] }) {
  const { t, locale } = useI18n();
  const maxMinutes = Math.max(...data.map((d) => d.minutes), 1);

  if (!data.some((d) => d.minutes > 0)) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-secondary/40 px-4 py-8 text-center">
        <TrendingUp
          className="h-5 w-5 text-muted-foreground"
          aria-hidden="true"
        />
        <p className="text-sm text-muted-foreground">
          {t("progress.monthlyEmpty")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {data.map((item) => {
        const width =
          item.minutes > 0 ? (item.minutes / maxMinutes) * 100 : 0;

        return (
          <div key={item.week} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {formatWeekLabel(item.week, locale)}
              </span>
              <span className="font-medium">
                {t("progress.minutesShort", { count: item.minutes })}
              </span>
            </div>
            <div className="w-full h-3 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-[width] duration-500"
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RecentWorkouts({ sessions }: { sessions: SessionItem[] }) {
  const { t, locale } = useI18n();

  if (sessions.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground mb-4">
          {t("progress.noWorkouts")}
        </p>
        <Button asChild>
          <Link href="/workouts">{t("progress.startTraining")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {sessions.map((session) => {
        const date = new Date(session.date);
        const formattedDate = date.toLocaleDateString(
          locale === "vi" ? "vi-VN" : "en-US",
          {
            weekday: "short",
            day: "numeric",
            month: "short",
          },
        );
        // Buổi tập ngắn (dữ liệu thật có buổi 1–2 giây) không nên làm tròn
        // thành "0 phút".
        const durationText =
          session.duration < 60
            ? t("progress.secondsShort", {
                count: Math.max(1, Math.round(session.duration)),
              })
            : t("progress.minutesShort", {
                count: Math.round(session.duration / 60),
              });

        return (
          <div
            key={session.id}
            className="flex items-center justify-between gap-3 rounded-lg bg-secondary p-3 sm:gap-4 sm:p-4"
          >
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <div className="shrink-0 rounded-lg bg-primary/10 p-2">
                <Zap className="w-5 h-5 text-primary-strong" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium">{session.workoutName}</p>
                <p className="text-sm text-muted-foreground">
                  {formattedDate}
                  {session.dayNumber
                    ? ` · ${t("progress.dayShort", { day: session.dayNumber })}`
                    : ""}
                </p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-medium">{durationText}</p>
              <p className="text-sm text-muted-foreground">
                {session.calories} kcal
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Page ───────────────────────────────────────────────────────────────── */

export default function ProgressPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [isHydrated, setIsHydrated] = useState(false);

  // Guard auth phía client (tránh gọi API khi chưa đăng nhập)
  useEffect(() => {
    if (!getAccessToken()) {
      router.push("/login");
      return;
    }
    setIsHydrated(true);
  }, [router]);

  const isLoggedIn = isHydrated && !!getAccessToken();

  const {
    data: summary,
    isLoading: summaryLoading,
    isError: summaryError,
    error: summaryErr,
  } = useProgressSummary(isLoggedIn);

  const { data: weeklyStats = [], isLoading: weeklyLoading } =
    useWeeklyStats(isLoggedIn);

  const { data: monthlyStats = [], isLoading: monthlyLoading } =
    useMonthlyStats(isLoggedIn);

  const { data: sessions = [], isLoading: sessionsLoading } =
    useRecentSessions(isLoggedIn);

  const isLoading =
    !isHydrated ||
    summaryLoading ||
    weeklyLoading ||
    monthlyLoading ||
    sessionsLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex flex-1 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </main>
      </div>
    );
  }

  if (summaryError || !summary) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex flex-1 items-center justify-center px-6">
          <p className="text-destructive">
            {(summaryErr as Error)?.message || t("progress.loadError")}
          </p>
        </main>
      </div>
    );
  }

  const goalProgress = Math.min((summary.workoutsThisWeek / 5) * 100, 100);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 pb-16 pt-[calc(var(--header-height)+2.5rem)]">
        <div className="shell-container">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t("progress.title")}
            </h1>
            <p className="mt-3 max-w-2xl text-base text-muted-foreground">
              {t("progress.subtitle")}
            </p>
          </div>

          <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              icon={Target}
              label={t("progress.stats.totalWorkouts")}
              value={summary.totalWorkouts}
              subtext={t("progress.stats.sessions")}
            />
            <StatCard
              icon={Clock}
              label={t("progress.stats.trainingTime")}
              value={
                summary.totalMinutes === 0 && summary.totalWorkouts > 0
                  ? t("progress.underOneMinute")
                  : summary.totalMinutes
              }
              subtext={t("progress.stats.minutes")}
              iconColor="text-info"
            />
            <StatCard
              icon={Flame}
              label={t("progress.stats.calories")}
              value={summary.totalCalories.toLocaleString()}
              subtext={t("progress.stats.kcal")}
              iconColor="text-chart-5"
            />
            <StatCard
              icon={TrendingUp}
              label={t("progress.stats.thisWeek")}
              value={summary.workoutsThisWeek}
              subtext={t("progress.stats.workouts")}
              iconColor="text-primary-strong"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  {t("progress.weeklyGoal")}
                </CardTitle>
                <CardDescription>
                  {t("progress.weeklyGoalValue", {
                    count: summary.workoutsThisWeek,
                  })}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-6">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">
                      {t("progress.progressLabel")}
                    </span>
                    <span className="font-medium">
                      {Math.round(goalProgress)}%
                    </span>
                  </div>
                  <div className="w-full h-4 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-[width] duration-500"
                      style={{ width: `${goalProgress}%` }}
                    />
                  </div>
                </div>
                <WeeklyChart data={weeklyStats} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("progress.monthly")}</CardTitle>
                <CardDescription>
                  {t("progress.monthlyDesc")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <MonthlyChart data={monthlyStats} />
              </CardContent>
            </Card>

            <Card className="lg:col-span-3">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>{t("progress.recent")}</CardTitle>
                  <CardDescription>
                    {t("progress.recentDesc")}
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/workouts">
                    {t("progress.continue")}
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent>
                <RecentWorkouts sessions={sessions} />
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}