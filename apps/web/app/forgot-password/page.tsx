"use client";

import { useState } from "react";
import Link from "next/link";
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
import { useForgotPassword } from "@/hooks/useAuth";
import { MailCheck } from "lucide-react";

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const forgot = useForgotPassword();

  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    forgot.mutate(
      { email: email.trim() },
      {
        onSuccess: () => setSent(true),
        onError: (err) => setError(err.message || t("auth.loginFailed")),
      },
    );
  };

  return (
    <AuthShell>
      <Card className="w-full max-w-md border-border bg-card shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary-strong">
            <MailCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-3xl font-semibold leading-none tracking-normal">
            {t("auth.forgotTitle")}
          </h1>
          <CardDescription>{t("auth.forgotSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="space-y-5">
              <div className="rounded-lg border border-primary/25 bg-primary/10 p-3 text-sm text-foreground">
                {t("auth.forgotSent")}
              </div>
              <Link href="/login" className="block">
                <Button variant="outline" className="h-11 w-full">
                  {t("auth.backToLogin")}
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email">{t("auth.email")}</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder={t("auth.emailPlaceholder")}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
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
                disabled={forgot.isPending}
              >
                {forgot.isPending
                  ? t("auth.sendingResetLink")
                  : t("auth.sendResetLink")}
              </Button>

              <div className="text-center text-sm text-muted-foreground">
                <Link
                  href="/login"
                  className="font-medium text-primary-strong hover:underline"
                >
                  {t("auth.backToLogin")}
                </Link>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </AuthShell>
  );
}
