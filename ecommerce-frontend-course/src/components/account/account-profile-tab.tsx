"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import type { ProfileResponse } from "@/types/api.types";
import { useResendVerificationEmail } from "@/hooks/use-auth";
import { useTranslations } from "next-intl";

interface AccountProfileTabProps {
  profile: ProfileResponse;
  name: string;
  phone: string;
  image: string;
  birthday: string;
  gender: string;
  isSaving: boolean;
  onNameChange: (v: string) => void;
  onPhoneChange: (v: string) => void;
  onImageChange: (v: string) => void;
  onBirthdayChange: (v: string) => void;
  onGenderChange: (v: string) => void;
  onSave: () => void;
  onSignOut: () => void;
  isSigningOut: boolean;
  labels: {
    title: string;
    email: string;
    name: string;
    phone: string;
    avatarUrl: string;
    birthday: string;
    gender: string;
    genderPlaceholder: string;
    saving: string;
    saveProfile: string;
    signOut: string;
    signingOut: string;
  };
}

export function AccountProfileTab({
  profile,
  name,
  phone,
  image,
  birthday,
  gender,
  isSaving,
  onNameChange,
  onPhoneChange,
  onImageChange,
  onBirthdayChange,
  onGenderChange,
  onSave,
  onSignOut,
  isSigningOut,
  labels,
}: AccountProfileTabProps) {
  const t = useTranslations("account");
  const {
    resend: resendVerificationEmail,
    isLoading: isResendVerificationLoading,
  } = useResendVerificationEmail({
    success: t("resendVerificationSuccess"),
    error: t("resendVerificationFailed"),
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle>{labels.title}</CardTitle>
      </CardHeader>
      <CardContent className="max-w-xl space-y-4">
        <div className="space-y-2">
          <Label>{labels.email}</Label>
          <Input value={profile.user.email} disabled readOnly />
          {profile.user.emailVerified !== true && (
            <p className="text-sm text-muted-foreground">
              {t("emailNotVerified")}{" "}
              <a
                href="#"
                className="font-medium text-primary hover:underline"
                aria-disabled={isResendVerificationLoading}
                onClick={(e) => {
                  e.preventDefault();
                  if (isResendVerificationLoading) return;
                  void resendVerificationEmail(profile.user.email);
                }}
              >
                {isResendVerificationLoading
                  ? t("resendVerificationSending")
                  : t("resendVerificationEmail")}
              </a>
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="acc-name">{labels.name}</Label>
          <Input
            id="acc-name"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="acc-phone">{labels.phone}</Label>
          <Input
            id="acc-phone"
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="acc-image">{labels.avatarUrl}</Label>
          <Input
            id="acc-image"
            value={image}
            onChange={(e) => onImageChange(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="acc-bday">{labels.birthday}</Label>
          <Input
            id="acc-bday"
            type="date"
            value={birthday}
            onChange={(e) => onBirthdayChange(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="acc-gender">{labels.gender}</Label>
          <Input
            id="acc-gender"
            placeholder={labels.genderPlaceholder}
            value={gender}
            onChange={(e) => onGenderChange(e.target.value)}
          />
        </div>
        <Button onClick={onSave} disabled={isSaving || isSigningOut}>
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {labels.saving}
            </>
          ) : (
            labels.saveProfile
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="w-full border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={onSignOut}
          disabled={isSigningOut || isSaving}
        >
          {isSigningOut ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {labels.signingOut}
            </>
          ) : (
            labels.signOut
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
