"use client"

import { useCallback, useEffect, useState } from "react"
import { getAuthClient } from "@/lib/auth-client"
import type { User } from "@/types/profile"

const GUEST_USER_ROLE = "unregistered"

function mapBetterAuthUser(raw: {
  id: string
  email: string
  name: string
  image?: string | null
  emailVerified?: boolean
  role?: string
  createdAt?: Date | string
  updatedAt?: Date | string
}): User {
  return {
    id: raw.id,
    email: raw.email,
    name: raw.name,
    image: raw.image ?? undefined,
    emailVerified: raw.emailVerified,
    role: raw.role,
    createdAt:
      raw.createdAt instanceof Date
        ? raw.createdAt.toISOString()
        : raw.createdAt,
    updatedAt:
      raw.updatedAt instanceof Date
        ? raw.updatedAt.toISOString()
        : raw.updatedAt,
  }
}

export function useCurrentUser() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const refetch = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await getAuthClient().getSession()

      if (error || !data?.user) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("token")
        }
        setUser(null)
        return
      }

      const u = mapBetterAuthUser(
        data.user as Parameters<typeof mapBetterAuthUser>[0],
      )

      const isGuest =
        u.role === GUEST_USER_ROLE ||
        (typeof u.email === "string" && u.email.endsWith("@temp.local"))

      if (isGuest) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("token")
        }
        setUser(null)
        return
      }

      const sessionToken = data.session?.token
      if (sessionToken && typeof window !== "undefined") {
        localStorage.setItem("token", sessionToken)
      }

      setUser(u)
    } catch {
      if (typeof window !== "undefined") {
        localStorage.removeItem("token")
      }
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refetch()
  }, [refetch])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void refetch()
    }
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) void refetch()
    }
    window.addEventListener("focus", onVisible)
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("pageshow", onPageShow as EventListener)
    return () => {
      window.removeEventListener("focus", onVisible)
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("pageshow", onPageShow as EventListener)
    }
  }, [refetch])

  return { user, loading, refetch }
}
