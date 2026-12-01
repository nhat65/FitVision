"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertCircle,
  CheckCircle2,
  Mail,
  User,
  Zap,
  Lock,
  LogOut,
} from "lucide-react";
import { getAccessToken } from "@/lib/auth-store";
import { useLogout } from "@/hooks/useAuth";
import { formatDate, todayISO } from "@/lib/format";
import { DateField } from "@/components/forms/date-field";
import { useI18n } from "@/components/providers/language-provider";
import {
  useUserProfile,
  useUpdateProfile,
  useChangePassword,
  type UserItem,
} from "@/hooks/useUsers";

interface ProfileForm {
  name: string;
  height: string;
  weight: string;
  dateOfBirth: string;
  fitnessLevel: string;
  fitnessGoal: string;
}

const EMPTY_FORM: ProfileForm = {
  name: "",
  height: "",
  weight: "",
  dateOfBirth: "",
  fitnessLevel: "",
  fitnessGoal: "",
};

function buildFormFromProfile(profile: UserItem): ProfileForm {
  return {
    name: profile.fullName || profile.name || "",
    height: profile.height != null ? String(profile.height) : "",
    weight: profile.weight != null ? String(profile.weight) : "",
    dateOfBirth: profile.dateOfBirth
      ? String(profile.dateOfBirth).slice(0, 10)
      : "",
    fitnessLevel: profile.fitnessLevel || "",
    fitnessGoal: profile.fitnessGoal || "",
  };
}

export default function ProfilePage() {
  const router = useRouter();
  const { t, locale } = useI18n();

  // TanStack Query hooks
  const {
    data: profile,
    isLoading: isProfileLoading,
    isError,
    error,
  } = useUserProfile();
  const updateProfileMutation = useUpdateProfile();
  const changePasswordMutation = useChangePassword();
  const logout = useLogout();

  const isSaving =
    updateProfileMutation.isPending || changePasswordMutation.isPending;

  // Local UI states
  const [isEditing, setIsEditing] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isHydrated, setIsHydrated] = useState(false);

  const [formData, setFormData] = useState<ProfileForm>(EMPTY_FORM);
  const [dobInvalid, setDobInvalid] = useState(false);

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Đồng bộ form khi profile tải xong hoặc được cập nhật
  useEffect(() => {
    if (profile) {
      setFormData(buildFormFromProfile(profile));
    }
  }, [profile]);

  // Chặn truy cập khi chưa đăng nhập
  useEffect(() => {
    if (!getAccessToken()) {
      router.push("/login");
    }
    setIsHydrated(true);
  }, [router]);

  // Hiển thị lỗi tải profile từ query
  useEffect(() => {
    if (isError) {
      setErrorMessage((error as Error)?.message || t("profile.loadError"));
    }
  }, [isError, error, t]);

  const syncFormWithProfile = () => {
    if (profile) {
      setFormData(buildFormFromProfile(profile));
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setErrorMessage("");
    setSuccessMessage("");

    if (dobInvalid) {
      setErrorMessage(t("common.dateInvalid"));
      return;
    }

    try {
      await updateProfileMutation.mutateAsync({
        id: profile.id,
        fullName: formData.name,
        height: Number(formData.height),
        weight: Number(formData.weight),
        dateOfBirth: formData.dateOfBirth,
        fitnessLevel: formData.fitnessLevel,
        fitnessGoal: formData.fitnessGoal,
      });

      setSuccessMessage(t("profile.updated"));
      setIsEditing(false);
    } catch (err: any) {
      setErrorMessage(err?.message || t("profile.updateFailed"));
    }
  };

  // ... (phần handleChangePassword và handleLogout giữ nguyên)

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setErrorMessage(t("profile.passwordMismatch"));
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setErrorMessage(t("profile.passwordTooShort"));
      return;
    }

    try {
      await changePasswordMutation.mutateAsync({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });

      setSuccessMessage(t("profile.passwordChanged"));
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err: any) {
      setErrorMessage(err?.message || t("profile.passwordFailed"));
    }
  };

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSettled: () => router.push("/login"),
    });
  };

  if (!isHydrated || isProfileLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            <p className="mt-4 text-muted-foreground">
              {t("profile.loading")}
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-12 w-full">
        <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">
              {t("profile.title")}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {t("profile.subtitle")}
            </p>
          </div>

          {successMessage && (
            <div className="mb-6 p-4 rounded-lg bg-primary/10 border border-primary/30 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-primary-strong mt-0.5 flex-shrink-0" />
              <p className="text-primary-strong text-sm">{successMessage}</p>
            </div>
          )}

          {errorMessage && (
            <div className="mb-6 p-4 rounded-lg bg-destructive/10 border border-destructive/30 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0" />
              <p className="text-destructive text-sm">{errorMessage}</p>
            </div>
          )}

          <Tabs defaultValue="profile" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="profile" className="flex items-center gap-2">
                <User className="w-4 h-4 shrink-0" />
                <span className="text-xs sm:text-sm">
                  {t("profile.tab.profile")}
                </span>
              </TabsTrigger>
              <TabsTrigger value="fitness" className="flex items-center gap-2">
                <Zap className="w-4 h-4 shrink-0" />
                <span className="text-xs sm:text-sm">
                  {t("profile.tab.fitness")}
                </span>
              </TabsTrigger>
              <TabsTrigger value="security" className="flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                <span className="text-xs sm:text-sm">
                  {t("profile.tab.security")}
                </span>
              </TabsTrigger>
            </TabsList>

            {/* Profile Tab */}
            <TabsContent value="profile" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>{t("profile.account.title")}</CardTitle>
                  <CardDescription>
                    {t("profile.account.desc")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-2">
                    <Label htmlFor="email" className="text-base">
                      {t("profile.email")}
                    </Label>
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-secondary/30 border border-border">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm">{profile?.account?.email}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("profile.emailLocked")}
                    </p>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="name">{t("profile.fullName")}</Label>
                    <Input
                      id="name"
                      placeholder={t("profile.fullNamePlaceholder")}
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      disabled={!isEditing}
                      className="bg-secondary/30"
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="dateOfBirth">{t("profile.dob")}</Label>
                    {isEditing ? (
                      <DateField
                        id="dateOfBirth"
                        max={todayISO()}
                        value={formData.dateOfBirth}
                        onChange={(iso) =>
                          setFormData({
                            ...formData,
                            dateOfBirth: iso,
                          })
                        }
                        withIcon={false}
                        className="bg-secondary/30"
                        onInvalidChange={setDobInvalid}
                      />
                    ) : (
                      // Chế độ chỉ đọc: in ngày theo locale ứng dụng (dd/mm/yyyy).
                      <div className="flex h-9 items-center rounded-md border border-input bg-secondary/30 px-3 text-sm">
                        {formData.dateOfBirth
                          ? formatDate(formData.dateOfBirth, locale)
                          : "—"}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-3 pt-4">
                    {!isEditing ? (
                      <Button
                        onClick={() => setIsEditing(true)}
                        variant="default"
                      >
                        {t("profile.edit")}
                      </Button>
                    ) : (
                      <>
                        <Button
                          onClick={handleUpdateProfile}
                          disabled={isSaving}
                          className="flex-1"
                        >
                          {isSaving ? t("profile.saving") : t("profile.save")}
                        </Button>
                        <Button
                          onClick={() => {
                            setIsEditing(false);
                            setDobInvalid(false);
                            syncFormWithProfile();
                          }}
                          variant="outline"
                          className="flex-1"
                        >
                          {t("profile.cancel")}
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Fitness Tab */}
            <TabsContent value="fitness" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>{t("profile.fitness.title")}</CardTitle>
                  <CardDescription>
                    {t("profile.fitness.desc")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="height">{t("profile.height")}</Label>
                      <Input
                        id="height"
                        type="number"
                        placeholder="170"
                        value={formData.height}
                        onChange={(e) =>
                          setFormData({ ...formData, height: e.target.value })
                        }
                        disabled={!isEditing}
                        className="bg-secondary/30"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="weight">{t("profile.weight")}</Label>
                      <Input
                        id="weight"
                        type="number"
                        placeholder="70"
                        value={formData.weight}
                        onChange={(e) =>
                          setFormData({ ...formData, weight: e.target.value })
                        }
                        disabled={!isEditing}
                        className="bg-secondary/30"
                      />
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="level">{t("profile.level")}</Label>
                    <Select
                      value={formData.fitnessLevel}
                      onValueChange={(value) =>
                        setFormData({ ...formData, fitnessLevel: value })
                      }
                      disabled={!isEditing}
                    >
                      <SelectTrigger id="level" className="bg-secondary/30">
                        <SelectValue placeholder={t("profile.levelPlaceholder")} />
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

                  <div className="grid gap-2">
                    <Label htmlFor="goal">{t("profile.goal")}</Label>
                    <Select
                      value={formData.fitnessGoal}
                      onValueChange={(value) =>
                        setFormData({ ...formData, fitnessGoal: value })
                      }
                      disabled={!isEditing}
                    >
                      <SelectTrigger id="goal" className="bg-secondary/30">
                        <SelectValue placeholder={t("profile.goalPlaceholder")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="weight-loss">
                          {t("profile.goal.weightLoss")}
                        </SelectItem>
                        <SelectItem value="muscle-gain">
                          {t("profile.goal.muscleGain")}
                        </SelectItem>
                        <SelectItem value="endurance">
                          {t("profile.goal.endurance")}
                        </SelectItem>
                        <SelectItem value="flexibility">
                          {t("profile.goal.flexibility")}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex gap-3 pt-4">
                    {!isEditing ? (
                      <Button
                        onClick={() => setIsEditing(true)}
                        variant="default"
                      >
                        {t("profile.editFitness")}
                      </Button>
                    ) : (
                      <>
                        <Button
                          onClick={handleUpdateProfile}
                          disabled={isSaving}
                          className="flex-1"
                        >
                          {isSaving ? t("profile.saving") : t("profile.save")}
                        </Button>
                        <Button
                          onClick={() => {
                            setIsEditing(false);
                            setDobInvalid(false);
                            syncFormWithProfile();
                          }}
                          variant="outline"
                          className="flex-1"
                        >
                          {t("profile.cancel")}
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security Tab */}
            <TabsContent value="security" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>{t("profile.security.title")}</CardTitle>
                  <CardDescription>
                    {t("profile.security.desc")}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleChangePassword} className="space-y-4">
                    <div className="grid gap-2">
                      <Label htmlFor="current-password">
                        {t("profile.currentPassword")}
                      </Label>
                      <Input
                        id="current-password"
                        type="password"
                        placeholder={t("profile.currentPasswordPlaceholder")}
                        value={passwordData.currentPassword}
                        onChange={(e) =>
                          setPasswordData({
                            ...passwordData,
                            currentPassword: e.target.value,
                          })
                        }
                        className="bg-secondary/30"
                      />
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="new-password">
                        {t("profile.newPassword")}
                      </Label>
                      <Input
                        id="new-password"
                        type="password"
                        placeholder={t("profile.newPasswordPlaceholder")}
                        value={passwordData.newPassword}
                        onChange={(e) =>
                          setPasswordData({
                            ...passwordData,
                            newPassword: e.target.value,
                          })
                        }
                        className="bg-secondary/30"
                      />
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="confirm-password">
                        {t("profile.confirmNewPassword")}
                      </Label>
                      <Input
                        id="confirm-password"
                        type="password"
                        placeholder={t("profile.confirmNewPasswordPlaceholder")}
                        value={passwordData.confirmPassword}
                        onChange={(e) =>
                          setPasswordData({
                            ...passwordData,
                            confirmPassword: e.target.value,
                          })
                        }
                        className="bg-secondary/30"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isSaving}
                      className="w-full"
                    >
                      {isSaving
                        ? t("profile.updating")
                        : t("profile.updatePassword")}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="border-destructive/30 bg-destructive/5">
                <CardHeader>
                  <CardTitle className="text-destructive">
                    {t("profile.logout.title")}
                  </CardTitle>
                  <CardDescription>
                    {t("profile.logout.desc")}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    onClick={handleLogout}
                    variant="destructive"
                    className="w-full flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    {t("profile.logout.all")}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />
    </div>
  );
}
