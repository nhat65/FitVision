"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { Eye, EyeOff } from "lucide-react";
import { useLogin } from "@/hooks/useAuth";
import { ApiError } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const login = useLogin();
  const { t } = useI18n();

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setUnverifiedEmail("");

    login.mutate(formData, {
      onSuccess: (data) => {
        const user = data.user;
        // Chưa có profile → tạo profile; đã có → vào workouts
        if (!user?.userId) {
          router.push("/create-profile");
        } else {
          router.push("/workouts");
        }
      },
      onError: (err) => {
        // Email chưa xác thực: đưa người dùng sang trang nhập mã.
        if (err instanceof ApiError && err.code === "EMAIL_NOT_VERIFIED") {
          setUnverifiedEmail(formData.email.trim());
          setError(t("auth.emailNotVerified"));
          return;
        }
        setError(err.message || t("auth.loginFailed"));
      },
    });
  };

  return (
    <AuthShell>
      <Card className="w-full max-w-md border-border bg-card shadow-lg">
        <CardHeader className="text-center">
          <h1 className="font-display text-3xl font-semibold leading-none tracking-normal">
            {t("auth.welcomeBack")}
          </h1>
          <CardDescription>{t("auth.loginSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-lg border border-destructive/25 bg-destructive/10 p-3 text-sm text-destructive">
                <p>{error}</p>
                {unverifiedEmail && (
                  <Link
                    href={`/verify-email?email=${encodeURIComponent(unverifiedEmail)}`}
                    className="mt-2 inline-block font-medium underline underline-offset-2"
                  >
                    {t("auth.goVerify")}
                  </Link>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">{t("auth.email")}</Label>
              <Input
                id="email"
                type="text"
                autoComplete="email"
                placeholder={t("auth.emailPlaceholder")}
                value={formData.email}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    email: e.target.value,
                  }))
                }
                required
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="password">{t("auth.password")}</Label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-primary-strong hover:underline"
                >
                  {t("auth.forgotPassword")}
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder={t("auth.passwordPlaceholder")}
                  value={formData.password}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      password: e.target.value,
                    }))
                  }
                  required
                  className="pr-11"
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

            <Button
              type="submit"
              className="h-11 w-full"
              disabled={login.isPending}
            >
              {login.isPending ? t("auth.signingIn") : t("auth.signIn")}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            {t("auth.noAccount")}{" "}
            <Link
              href="/signup"
              className="font-medium text-primary-strong hover:underline"
            >
              {t("auth.signUp")}
            </Link>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
