"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { getPublicApiV1Base } from "@/lib/api-url"
import { Button } from "@/components/ui/button"

function MissingParamsView() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Xác thực email</h1>
      <p className="text-destructive">
        Thiếu token hoặc email trong liên kết.
      </p>
      <Button asChild variant="outline">
        <Link href="/auth/signin">Về trang đăng nhập</Link>
      </Button>
    </div>
  )
}

export function VerifyEmailClient() {
  const searchParams = useSearchParams()
  const token = searchParams.get("token")
  const email = searchParams.get("email")

  if (!token || !email) {
    return <MissingParamsView />
  }

  return <VerifyEmailFetch token={token} email={email} />
}

function VerifyEmailFetch({ token, email }: { token: string; email: string }) {
  const [status, setStatus] = useState<"loading" | "ok" | "err">("loading")
  const [message, setMessage] = useState("")

  useEffect(() => {
    let cancelled = false
    const url = `${getPublicApiV1Base()}/auth/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`

    void fetch(url, { credentials: "include", mode: "cors" })
      .then(async (res) => {
        if (cancelled) return
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          setStatus("err")
          setMessage(
            (data as { message?: string }).message ||
              "Xác thực thất bại. Token có thể đã hết hạn.",
          )
          return
        }
        setStatus("ok")
        setMessage(
          (data as { message?: string }).message ||
            "Xác thực email thành công! Bạn có thể đăng nhập.",
        )
      })
      .catch(() => {
        if (cancelled) return
        setStatus("err")
        setMessage("Không thể kết nối máy chủ. Thử lại sau.")
      })

    return () => {
      cancelled = true
    }
  }, [token, email])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Xác thực email</h1>
      {status === "loading" && (
        <p className="text-muted-foreground">Đang xác thực…</p>
      )}
      {(status === "ok" || status === "err") && (
        <p
          className={
            status === "ok" ? "text-green-600" : "text-destructive"
          }
        >
          {message}
        </p>
      )}
      <Button asChild variant="outline">
        <Link href="/auth/signin">Về trang đăng nhập</Link>
      </Button>
    </div>
  )
}
