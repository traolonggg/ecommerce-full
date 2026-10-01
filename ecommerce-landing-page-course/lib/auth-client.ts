import { createAuthClient } from "better-auth/client"

export { getShopUrl } from "./shop-url"

const DEFAULT_API = "http://localhost:8080"

export function getApiBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL || DEFAULT_API).replace(/\/$/, "")
}

function serverBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3002").replace(
    /\/+$/,
    "",
  )
}

let browserClient: ReturnType<typeof createAuthClient> | null = null
let browserOrigin: string | null = null

export function getAuthClient() {
  if (typeof window !== "undefined") {
    const origin = window.location.origin
    if (!browserClient || browserOrigin !== origin) {
      browserClient = createAuthClient({
        baseURL: origin,
        basePath: "/api/auth",
        fetchOptions: { credentials: "include" },
      })
      browserOrigin = origin
    }
    return browserClient
  }
  return createAuthClient({
    baseURL: serverBaseUrl(),
    basePath: "/api/auth",
    fetchOptions: { credentials: "include" },
  })
}

type AuthFetchOptions = {
  redirectOn401?: boolean
}

export async function authFetchJson<T>(
  path: string,
  init?: RequestInit,
  opts?: AuthFetchOptions,
): Promise<T> {
  const base = getApiBase()
  const p = path.startsWith("/") ? path : `/${path}`
  const url = `${base}/api/v1${p}`

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string>),
  }
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token")
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }

  const res = await fetch(url, {
    ...init,
    credentials: "include",
    headers,
  })

  if (res.status === 401) {
    if (opts?.redirectOn401 !== false && typeof window !== "undefined") {
      localStorage.removeItem("token")
      window.location.href = "/auth/signin"
    }
    throw new Error("Unauthorized")
  }

  if (!res.ok) {
    const text = await res.text()
    let msg = text
    try {
      const j = JSON.parse(text) as { message?: string }
      if (j.message) msg = j.message
    } catch {
      /* ignore */
    }
    throw new Error(msg || res.statusText)
  }

  if (res.status === 204) {
    return undefined as T
  }

  return res.json() as Promise<T>
}
