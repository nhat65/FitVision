"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  ImagePlus,
  Loader2,
  Save,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FieldLabel } from "@/components/admin/admin-form";
import { useI18n } from "@/components/providers/language-provider";
import { getExpertInitials } from "@/lib/homepage";
import type {
  HomepageExpertItem,
  UpsertHomepageExpertInput,
} from "@/hooks/useHomepage";

export interface ExpertFormPayload {
  values: UpsertHomepageExpertInput;
  photoFile: File | null;
  removePhoto: boolean;
}

interface ExpertFormDialogProps {
  open: boolean;
  expert: HomepageExpertItem | null;
  saving: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: ExpertFormPayload) => void | Promise<void>;
}

type FormLanguage = "vi" | "en";

interface ExpertFormState {
  nameVi: string;
  nameEn: string;
  roleVi: string;
  roleEn: string;
  credentialVi: string;
  credentialEn: string;
  bioVi: string;
  bioEn: string;
}

const EMPTY_FORM: ExpertFormState = {
  nameVi: "",
  nameEn: "",
  roleVi: "",
  roleEn: "",
  credentialVi: "",
  credentialEn: "",
  bioVi: "",
  bioEn: "",
};

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ExpertFormDialog({
  open,
  expert,
  saving,
  onOpenChange,
  onSubmit,
}: ExpertFormDialogProps) {
  const { t } = useI18n();
  const [langTab, setLangTab] = useState<FormLanguage>("vi");
  const [form, setForm] = useState<ExpertFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<{ nameVi?: boolean; roleVi?: boolean }>(
    {},
  );
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState("");
  const [removePhoto, setRemovePhoto] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef("");

  useEffect(() => {
    if (!open) {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = "";
      }
      setPhotoPreviewUrl("");
      setPhotoFile(null);
      return;
    }

    setLangTab("vi");
    setErrors({});
    setPhotoFile(null);
    setPhotoPreviewUrl("");
    setRemovePhoto(false);
    setPhotoFailed(false);
    setForm({
      nameVi: expert?.nameVi ?? "",
      nameEn: expert?.nameEn ?? "",
      roleVi: expert?.roleVi ?? "",
      roleEn: expert?.roleEn ?? "",
      credentialVi: expert?.credentialVi ?? "",
      credentialEn: expert?.credentialEn ?? "",
      bioVi: expert?.bioVi ?? "",
      bioEn: expert?.bioEn ?? "",
    });
  }, [open, expert]);

  useEffect(
    () => () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    },
    [],
  );

  const currentPhotoUrl = removePhoto
    ? ""
    : photoPreviewUrl || expert?.photoUrl || "";
  const showPhoto = Boolean(currentPhotoUrl) && !photoFailed;
  const previewInitials = getExpertInitials(form.nameVi || form.nameEn);

  const updateField = (key: keyof ExpertFormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (
      (key === "nameVi" || key === "roleVi") &&
      value.trim() &&
      errors[key]
    ) {
      setErrors((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleSelectPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!PHOTO_TYPES.includes(file.type)) {
      toast.error(t("admin.homepage.expertForm.photoTypeError"));
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error(t("admin.homepage.expertForm.photoSizeError"));
      return;
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setPhotoFile(file);
    setPhotoPreviewUrl(url);
    setRemovePhoto(false);
    setPhotoFailed(false);
  };

  const handleRemovePhoto = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = "";
    }
    setPhotoFile(null);
    setPhotoPreviewUrl("");
    setRemovePhoto(Boolean(expert?.photoUrl));
    setPhotoFailed(false);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const nameVi = form.nameVi.trim();
    const roleVi = form.roleVi.trim();
    if (!nameVi || !roleVi) {
      setErrors({ nameVi: !nameVi, roleVi: !roleVi });
      setLangTab("vi");
      return;
    }
    setErrors({});

    void onSubmit({
      values: {
        nameVi,
        nameEn: form.nameEn.trim() || undefined,
        roleVi,
        roleEn: form.roleEn.trim() || undefined,
        credentialVi: form.credentialVi.trim() || undefined,
        credentialEn: form.credentialEn.trim() || undefined,
        bioVi: form.bioVi.trim() || undefined,
        bioEn: form.bioEn.trim() || undefined,
      },
      photoFile,
      removePhoto,
    });
  };

  const renderLanguageFields = (lang: FormLanguage) => {
    const isVi = lang === "vi";
    const suffix = lang;
    return (
      <div className="space-y-4">
        {!isVi ? (
          <p className="text-xs leading-5 text-muted-foreground">
            {t("admin.homepage.expertForm.fallbackHint")}
          </p>
        ) : null}

        <div>
          <FieldLabel htmlFor={`expert-name-${suffix}`}>
            {t("admin.homepage.expertForm.name")}
            {isVi ? (
              <span className="text-destructive" aria-hidden="true">
                {" "}
                *
              </span>
            ) : null}
          </FieldLabel>
          <Input
            id={`expert-name-${suffix}`}
            value={isVi ? form.nameVi : form.nameEn}
            onChange={(event) =>
              updateField(isVi ? "nameVi" : "nameEn", event.target.value)
            }
            placeholder={t("admin.homepage.expertForm.namePlaceholder")}
            maxLength={120}
            autoComplete="off"
            required={isVi}
            aria-invalid={isVi && errors.nameVi ? true : undefined}
            aria-describedby={
              isVi && errors.nameVi ? "expert-name-vi-error" : undefined
            }
          />
          {isVi && errors.nameVi ? (
            <p
              id="expert-name-vi-error"
              className="mt-1 text-xs font-medium text-destructive"
            >
              {t("admin.homepage.expertForm.required")}
            </p>
          ) : null}
        </div>

        <div>
          <FieldLabel htmlFor={`expert-role-${suffix}`}>
            {t("admin.homepage.expertForm.role")}
            {isVi ? (
              <span className="text-destructive" aria-hidden="true">
                {" "}
                *
              </span>
            ) : null}
          </FieldLabel>
          <Input
            id={`expert-role-${suffix}`}
            value={isVi ? form.roleVi : form.roleEn}
            onChange={(event) =>
              updateField(isVi ? "roleVi" : "roleEn", event.target.value)
            }
            placeholder={t("admin.homepage.expertForm.rolePlaceholder")}
            maxLength={160}
            autoComplete="off"
            required={isVi}
            aria-invalid={isVi && errors.roleVi ? true : undefined}
            aria-describedby={
              isVi && errors.roleVi ? "expert-role-vi-error" : undefined
            }
          />
          {isVi && errors.roleVi ? (
            <p
              id="expert-role-vi-error"
              className="mt-1 text-xs font-medium text-destructive"
            >
              {t("admin.homepage.expertForm.required")}
            </p>
          ) : null}
        </div>

        <div>
          <FieldLabel htmlFor={`expert-credential-${suffix}`}>
            {t("admin.homepage.expertForm.credential")}
          </FieldLabel>
          <Input
            id={`expert-credential-${suffix}`}
            value={isVi ? form.credentialVi : form.credentialEn}
            onChange={(event) =>
              updateField(
                isVi ? "credentialVi" : "credentialEn",
                event.target.value,
              )
            }
            placeholder={t(
              "admin.homepage.expertForm.credentialPlaceholder",
            )}
            maxLength={255}
            autoComplete="off"
          />
        </div>

        <div>
          <FieldLabel htmlFor={`expert-bio-${suffix}`}>
            {t("admin.homepage.expertForm.bio")}
          </FieldLabel>
          <Textarea
            id={`expert-bio-${suffix}`}
            value={isVi ? form.bioVi : form.bioEn}
            onChange={(event) =>
              updateField(isVi ? "bioVi" : "bioEn", event.target.value)
            }
            placeholder={t("admin.homepage.expertForm.bioPlaceholder")}
            rows={4}
            maxLength={2000}
          />
        </div>
      </div>
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!saving) onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        className="grid max-h-[92vh] w-full grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-2xl"
        closeLabel={t("common.close")}
      >
        <div className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-6 py-5 pr-14">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-strong">
            <User className="h-5 w-5" />
          </span>
          <DialogHeader className="gap-1">
            <DialogTitle className="text-lg font-bold">
              {expert
                ? t("admin.homepage.expertForm.titleEdit")
                : t("admin.homepage.expertForm.titleCreate")}
            </DialogTitle>
            <DialogDescription className="text-sm">
              {t("admin.homepage.expertForm.description")}
            </DialogDescription>
          </DialogHeader>
        </div>

        <form
          id="homepage-expert-form"
          onSubmit={handleSubmit}
          noValidate
          className="min-h-0 space-y-6 overflow-y-auto px-6 py-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary">
              {showPhoto && currentPhotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentPhotoUrl}
                  alt=""
                  onError={() => setPhotoFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : previewInitials !== "?" ? (
                <span className="font-display text-xl font-semibold text-primary-strong">
                  {previewInitials}
                </span>
              ) : (
                <ImagePlus
                  className="h-6 w-6 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">
                {t("admin.homepage.expertForm.photoTitle")}
              </p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {t("admin.homepage.expertForm.photoHint")}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleSelectPhoto}
              />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={saving}
                >
                  <Upload className="h-4 w-4" />
                  {currentPhotoUrl
                    ? t("admin.homepage.expertForm.changePhoto")
                    : t("admin.homepage.expertForm.uploadPhoto")}
                </Button>
                {currentPhotoUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRemovePhoto}
                    disabled={saving}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                    {t("admin.homepage.expertForm.removePhoto")}
                  </Button>
                ) : null}
              </div>
              {photoFile ? (
                <p className="mt-2 truncate text-xs text-muted-foreground">
                  {photoFile.name}
                </p>
              ) : null}
            </div>
          </div>

          <Tabs
            value={langTab}
            onValueChange={(value) => setLangTab(value as FormLanguage)}
            className="gap-4"
          >
            <TabsList className="w-full sm:w-fit">
              <TabsTrigger value="vi" className="px-4">
                {t("admin.homepage.expertForm.langVi")}
              </TabsTrigger>
              <TabsTrigger value="en" className="px-4">
                {t("admin.homepage.expertForm.langEn")}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="vi">
              {renderLanguageFields("vi")}
            </TabsContent>
            <TabsContent value="en">
              {renderLanguageFields("en")}
            </TabsContent>
          </Tabs>
        </form>

        <DialogFooter className="border-t border-border/70 bg-muted/20 px-6 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            {t("admin.common.cancel")}
          </Button>
          <Button type="submit" form="homepage-expert-form" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t("admin.homepage.expertForm.saving")}
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                {t("admin.homepage.expertForm.save")}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
