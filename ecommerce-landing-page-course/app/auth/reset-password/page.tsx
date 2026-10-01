"use client"

import { useTranslations } from "next-intl"
import { ResetPasswordForm } from "@/components/auth/reset-password-form"
import { useSearchParams } from "next/navigation"
import { Suspense } from "react"

function ResetPasswordContent() {
  const t = useTranslations("errors")
  const searchParams = useSearchParams()
  const token = searchParams.get("token")

  if (!token) {
    return (
      <div className="from-primary/20 via-background to-primary/20 flex min-h-svh flex-col items-center justify-center bg-gradient-to-b p-6 md:p-10">
        <div className="bg-card w-full max-w-sm rounded-lg p-6 text-center md:max-w-md">
          <h1 className="mb-4 text-2xl font-bold">{t("error")}</h1>
          <p className="text-muted-foreground mb-4">{t("invalidToken")}</p>
          <a
            href="/auth/forgot-password"
            className="text-primary font-medium hover:underline"
          >
            {t("requestNewLink")}
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="from-primary/20 via-background to-primary/20 flex min-h-svh flex-col items-center justify-center bg-gradient-to-b p-6 md:p-10">
      <div className="w-full max-w-sm md:max-w-md">
        <ResetPasswordForm token={token} />
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  const tCommon = useTranslations("common")
  return (
    <Suspense
      fallback={
        <div className="from-primary/20 via-background to-primary/20 flex min-h-svh flex-col items-center justify-center bg-gradient-to-b p-6 md:p-10">
          <p className="text-muted-foreground">{tCommon("loading")}</p>
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  )
}
