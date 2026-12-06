"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { AuthShell } from "@/components/layout/auth-shell";
import { useI18n } from "@/components/providers/language-provider";
import {
  useResendVerification,
  useVerifyEmail,
} from "@/hooks/useAuth";
import { ApiError } from "@/lib/api";
import { MailCheck } from "lucide-react";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const verify = useVerifyEmail();
  const resend = useResendVerification();

  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const describeError = (err: unknown): string => {
    const apiError = err as ApiError;
    switch (apiError?.code) {
      case "INVALID_VERIFICATION_CODE":
        return t("auth.verifyInvalid");
      case "VERIFICATION_CODE_EXPIRED":
        return t("auth.verifyExpired");
      case "TOO_MANY_VERIFICATION_ATTEMPTS":
        return t("auth.verifyTooMany");
      case "EMAIL_ALREADY_VERIFIED":
        return t("auth.verifyAlready");
      case "ACCOUNT_NOT_FOUND":
        return t("auth.verifyAccountNotFound");
      case "VERIFICATION_EMAIL_FAILED":
        return t("auth.verifyEmailFailed");
      default:
        return apiError?.message || t("auth.verifyInvalid");
    }
  };

  const handleVerify = (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (!email.trim()) {
      setError(t("auth.emailRequired"));
      return;
    }
    if (!/^\d{6}$/.test(code.trim())) {
      setError(t("auth.verifyCodeInvalidFormat"));
      return;
    }

    verify.mutate(
      { email: email.trim(), code: code.trim() },
      {
        onSuccess: () => {
          toast.success(t("auth.verifySuccess"));
          router.push("/login");
        },
        onError: (err) => setError(describeError(err)),
      },
    );
  };

  const handleResend = () => {
    setError("");

    if (!email.trim()) {
      setError(t("auth.emailRequired"));
      return;
    }

    resend.mutate(
      { email: email.trim() },
      {
        onSuccess: () => {
          toast.success(t("auth.resendSuccess"));
          setCooldown(60);
        },
        onError: (err) => {
          const apiError = err as ApiError & {
            payload?: { retryAfterSeconds?: number };
          };
          if (apiError?.code === "VERIFICATION_RESEND_TOO_SOON") {
            const seconds = Number(apiError.payload?.retryAfterSeconds) || 60;
            setCooldown(seconds);
            setError(t("auth.resendTooSoon", { seconds }));
            return;
          }
          setError(describeError(err));
        },
      },
    );
  };

  const resendLabel =
    cooldown > 0
      ? t("auth.resendIn", { seconds: cooldown })
      : resend.isPending
        ? t("auth.resending")
        : t("auth.resendCode");

  return (
    <AuthShell>
      <Card className="w-full max-w-md border-border bg-card shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary-strong">
            <MailCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-3xl font-semibold leading-none tracking-normal">
            {t("auth.verifyTitle")}
          </h1>
          <CardDescription>{t("auth.verifySubtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleVerify} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="verify-email">{t("auth.email")}</Label>
              <Input
                id="verify-email"
                type="email"
                autoComplete="email"
                placeholder={t("auth.emailPlaceholder")}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="verify-code">{t("auth.verifyCode")}</Label>
              <Input
                id="verify-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder={t("auth.verifyCodePlaceholder")}
                value={code}
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                className="text-center font-mono text-lg tracking-[0.5em]"
                required
              />
            </div>

            {error && (
              <div className="rounded-lg border border-destructive/25 bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <Button
              type="submit"
              className="h-11 w-full"
              disabled={verify.isPending}
            >
              {verify.isPending
                ? t("auth.verifying")
                : t("auth.verifySubmit")}
            </Button>

            <Button
              type="button"
              variant="outline"
              className="h-11 w-full"
              onClick={handleResend}
              disabled={resend.isPending || cooldown > 0}
            >
              {resendLabel}
            </Button>
          </form>

          <div className="mt-6 flex flex-col items-center gap-2 text-center text-sm text-muted-foreground">
            <Link
              href="/login"
              className="font-medium text-primary-strong hover:underline"
            >
              {t("auth.backToLogin")}
            </Link>
            <Link href="/signup" className="hover:text-foreground">
              {t("auth.backToSignup")}
            </Link>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailContent />
    </Suspense>
  );
}
