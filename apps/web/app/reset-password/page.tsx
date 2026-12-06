"use client";

import { Suspense, useState } from "react";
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
import { useResetPassword } from "@/hooks/useAuth";
import { ApiError } from "@/lib/api";
import { Eye, EyeOff, KeyRound } from "lucide-react";

const PASSWORD_PATTERN =
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/;

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const reset = useResetPassword();

  const token = searchParams.get("token") ?? "";
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  const describeError = (err: unknown): string => {
    const apiError = err as ApiError;
    switch (apiError?.code) {
      case "RESET_TOKEN_EXPIRED":
        return t("auth.resetTokenExpired");
      case "INVALID_RESET_TOKEN":
        return t("auth.resetInvalidToken");
      default:
        return apiError?.message || t("auth.resetInvalidToken");
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (!token) {
      setError(t("auth.resetMissingToken"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("auth.passwordMismatch"));
      return;
    }
    if (!PASSWORD_PATTERN.test(password)) {
      setError(t("auth.passwordRule"));
      return;
    }

    reset.mutate(
      { token, password },
      {
        onSuccess: () => {
          toast.success(t("auth.resetSuccess"));
          router.push("/login");
        },
        onError: (err) => setError(describeError(err)),
      },
    );
  };

  return (
    <AuthShell>
      <Card className="w-full max-w-md border-border bg-card shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary-strong">
            <KeyRound className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-3xl font-semibold leading-none tracking-normal">
            {t("auth.resetTitle")}
          </h1>
          <CardDescription>{t("auth.resetSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="new-password">{t("auth.newPassword")}</Label>
              <div className="relative">
                <Input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder={t("auth.newPasswordPlaceholder")}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword
                      ? t("auth.hidePassword")
                      : t("auth.showPassword")
                  }
                  className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">
                {t("auth.confirmNewPassword")}
              </Label>
              <Input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder={t("auth.confirmPasswordPlaceholder")}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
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
              disabled={reset.isPending}
            >
              {reset.isPending
                ? t("auth.resetting")
                : t("auth.resetSubmit")}
            </Button>

            <div className="text-center text-sm text-muted-foreground">
              <Link
                href="/forgot-password"
                className="font-medium text-primary-strong hover:underline"
              >
                {t("auth.forgotPassword")}
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordContent />
    </Suspense>
  );
}
