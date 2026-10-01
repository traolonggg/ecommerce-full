'use client';

import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldError, FieldSeparator } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSignUp, useGoogleSignIn } from "@/hooks/use-auth";
import type { SignUpDto } from "@/types/api.types";
import { GoogleIcon } from "@/components/auth/social-auth-buttons";

type SignUpFormValues = SignUpDto & { confirmPassword: string };

export function SignUpForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const t = useTranslations("auth.signUp");
  const tToast = useTranslations("auth.toast");
  const tValidation = useTranslations("validation");
  const signUpMutation = useSignUp({
    success: tToast("signUpSuccess"),
    error: tToast("signUpFailed"),
    verifyEmail: tToast("signUpVerifyEmail"),
  });
  const { signInWithGoogle, isLoading: isGoogleLoading } = useGoogleSignIn({
    error: tToast("googleInitError"),
  });
  
  const signUpSchema = useMemo(() => z.object({
    name: z.string().min(2, tValidation("nameMin")),
    email: z.string().email(tValidation("invalidEmail")),
    password: z.string().min(6, tValidation("passwordMin", { min: 6 })),
    confirmPassword: z.string(),
  }).refine((data) => data.password === data.confirmPassword, {
    message: tValidation("passwordsNoMatch"),
    path: ["confirmPassword"],
  }), [tValidation]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
  });

  const onSubmit = async (data: SignUpFormValues) => {
    const { email, password, name } = data;
    await signUpMutation.mutateAsync({ email, password, name });
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden">
        <CardContent className="p-6 md:p-8">
          <form onSubmit={handleSubmit(onSubmit)}>
            <FieldGroup>
              <div className="flex flex-col items-center gap-2 text-center">
                <h1 className="text-2xl font-bold">{t("title")}</h1>
                <p className="text-muted-foreground text-balance">
                  {t("description")}
                </p>
              </div>
              
              <Field>
                <FieldLabel htmlFor="name">{t("fullName")}</FieldLabel>
                <Input
                  id="name"
                  type="text"
                  placeholder={t("fullNamePlaceholder")}
                  {...register("name")}
                  disabled={signUpMutation.isPending}
                />
                {errors.name && (
                  <FieldError>{errors.name.message}</FieldError>
                )}
              </Field>
              
              <Field>
                <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  placeholder={t("emailPlaceholder")}
                  {...register("email")}
                  disabled={signUpMutation.isPending}
                />
                {errors.email && (
                  <FieldError>{errors.email.message}</FieldError>
                )}
              </Field>
              
              <Field>
                <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
                <Input
                  id="password"
                  type="password"
                  {...register("password")}
                  disabled={signUpMutation.isPending}
                />
                {errors.password && (
                  <FieldError>{errors.password.message}</FieldError>
                )}
              </Field>
              
              <Field>
                <FieldLabel htmlFor="confirmPassword">{t("confirmPassword")}</FieldLabel>
                <Input
                  id="confirmPassword"
                  type="password"
                  {...register("confirmPassword")}
                  disabled={signUpMutation.isPending}
                />
                {errors.confirmPassword && (
                  <FieldError>{errors.confirmPassword.message}</FieldError>
                )}
              </Field>
              
              <Field>
                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={signUpMutation.isPending || isGoogleLoading}
                >
                  {signUpMutation.isPending ? t("submitting") : t("submit")}
                </Button>
              </Field>
              
              <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
                {t("orContinue")}
              </FieldSeparator>
              
              <Field>
                <Button 
                  variant="outline" 
                  type="button"
                  className="w-full"
                  disabled={signUpMutation.isPending || isGoogleLoading}
                  onClick={() => void signInWithGoogle()}
                >
                  <GoogleIcon className="h-4 w-4 mr-2" />
                  {t("googleSignUp")}
                </Button>
              </Field>
              
              <FieldDescription className="text-center">
                {t("hasAccount")}{" "}
                <a 
                  href="/auth/signin" 
                  className="font-medium text-primary hover:underline"
                >
                  {t("signIn")}
                </a>
              </FieldDescription>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}