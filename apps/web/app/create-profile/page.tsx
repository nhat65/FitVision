"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { User, Ruler, Scale, Calendar } from "lucide-react";
import { AuthShell } from "@/components/layout/auth-shell";
import { getAccessToken } from "@/lib/auth-store";
import { toast } from "sonner";
import { useCreateProfile } from "@/hooks/useUsers";
import { useI18n } from "@/components/providers/language-provider";

interface ProfileForm {
  fullName: string;
  dateOfBirth: string;
  height: string;
  weight: string;
  fitnessGoal: string;
  fitnessLevel: "beginner" | "intermediate" | "advanced";
}

export default function CreateProfilePage() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const createProfileMutation = useCreateProfile();
  const loading = createProfileMutation.isPending;

  const [form, setForm] = useState<ProfileForm>({
    fullName: "",
    dateOfBirth: "",
    height: "",
    weight: "",
    fitnessGoal: "",
    fitnessLevel: "beginner",
  });

  // Check if user is logged in
  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      router.push("/login");
    }
  }, [router]);

  const handleChange = (field: keyof ProfileForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!getAccessToken()) {
      toast.error(t("createProfile.notLoggedIn"));
      router.push("/login");
      return;
    }

    try {
      await createProfileMutation.mutateAsync({
        fullName: form.fullName,
        dateOfBirth: form.dateOfBirth,
        height: Number(form.height),
        weight: Number(form.weight),
        fitnessGoal: form.fitnessGoal || undefined,
        fitnessLevel: form.fitnessLevel || undefined,
      });

      toast.success(t("createProfile.success"));

      setTimeout(() => {
        router.push("/");
      }, 1500);
    } catch (error: any) {
      console.error("Submit error:", error);
      toast.error(error?.message || t("createProfile.error"));
    }
  };

  return (
    <AuthShell>
      <div className="w-full max-w-2xl">
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <User className="w-8 h-8 text-primary-strong" />
            </div>
            <h1 className="font-display text-3xl font-semibold leading-none tracking-normal">
              {t("createProfile.title")}
            </h1>
            <p className="text-muted-foreground mt-2">
              {t("createProfile.description")}
            </p>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="fullName">{t("createProfile.fullName")}</Label>
                <Input
                  id="fullName"
                  value={form.fullName}
                  onChange={(e) => handleChange("fullName", e.target.value)}
                  placeholder={t("createProfile.fullNamePlaceholder")}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="dateOfBirth">{t("createProfile.dob")}</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="dateOfBirth"
                    type="date"
                    lang={locale === "vi" ? "vi-VN" : "en-US"}
                    max={new Date().toISOString().slice(0, 10)}
                    className="pl-10"
                    value={form.dateOfBirth}
                    onChange={(e) => handleChange("dateOfBirth", e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="height">{t("createProfile.height")}</Label>
                  <div className="relative">
                    <Ruler className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="height"
                      type="number"
                      className="pl-10"
                      value={form.height}
                      onChange={(e) => handleChange("height", e.target.value)}
                      placeholder="170"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="weight">{t("createProfile.weight")}</Label>
                  <div className="relative">
                    <Scale className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="weight"
                      type="number"
                      className="pl-10"
                      value={form.weight}
                      onChange={(e) => handleChange("weight", e.target.value)}
                      placeholder="65"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="fitnessGoal">{t("createProfile.goal")}</Label>
                <Select
                  value={form.fitnessGoal}
                  onValueChange={(v) => handleChange("fitnessGoal", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("createProfile.goalPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weight-loss">
                      {t("createProfile.goal.weightLoss")}
                    </SelectItem>
                    <SelectItem value="muscle-gain">
                      {t("createProfile.goal.muscleGain")}
                    </SelectItem>
                    <SelectItem value="endurance">
                      {t("createProfile.goal.endurance")}
                    </SelectItem>
                    <SelectItem value="flexibility">
                      {t("createProfile.goal.flexibility")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{t("createProfile.level")}</Label>
                <Select
                  value={form.fitnessLevel}
                  onValueChange={(v: any) => handleChange("fitnessLevel", v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">
                      {t("profile.level.beginner")}
                    </SelectItem>
                    <SelectItem value="intermediate">
                      {t("profile.level.intermediate")}
                    </SelectItem>
                    <SelectItem value="advanced">
                      {t("profile.level.advanced")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-base"
                disabled={loading}
              >
                {loading
                  ? t("createProfile.submitting")
                  : t("createProfile.submit")}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AuthShell>
  );
}