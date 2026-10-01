"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import { getPublicApiV1Base } from "@/lib/api-url"
import { getAuthClient } from "@/lib/auth-client"
import type { User } from "@/types/profile"

type MeResponse = {
  success: boolean
  authenticated: boolean
  user?: User | null
}

async function fetchMeWithRetry(token: string): Promise<User | null> {
  const url = `${getPublicApiV1Base()}/auth/me`
  const attempt = async () => {
    const res = await fetch(url, {
      credentials: "include",
      mode: "cors",
      cache: "no-store",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) return null
    const data = (await res.json()) as MeResponse
    if (data.success && data.authenticated && data.user) {
      return data.user
    }
    return null
  }

  let user = await attempt()
  if (!user) {
    await new Promise((r) => setTimeout(r, 500))
    user = await attempt()
  }
  return user
}

export function GoogleCallbackClient() {
  const t = useTranslations("callback")
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading",
  )

  useEffect(() => {
    let cancelled = false
    let redirectTimer: ReturnType<typeof setTimeout> | undefined
    const redirectTo = searchParams.get("redirect") || "/"

    void (async () => {
      const session = await getAuthClient().getSession()
      const token = session.data?.session?.token
      if (token) {
        localStorage.setItem("token", token)
      }

      const user = await fetchMeWithRetry(token ?? "")
      if (cancelled) return

      if (user) {
        void queryClient.invalidateQueries({ queryKey: ["auth", "user"] })
        setStatus("success")
        if (user.emailVerified === false) {
          toast.info(t("verifyEmail"))
        } else {
          toast.success(t("success"))
        }
        redirectTimer = setTimeout(() => router.push(redirectTo), 600)
        return
      }

      setStatus("error")
      toast.error(t("error"))
      redirectTimer = setTimeout(() => router.push("/auth/signin"), 2000)
    })()

    return () => {
      cancelled = true
      if (redirectTimer) clearTimeout(redirectTimer)
    }
  }, [router, searchParams, queryClient, t])

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        {status === "loading" && (
          <p className="text-muted-foreground">{t("processing")}</p>
        )}
        {status === "success" && (
          <p className="text-green-600">{t("success")}</p>
        )}
        {status === "error" && (
          <p className="text-destructive">{t("error")}</p>
        )}
      </div>
    </div>
  )
}
