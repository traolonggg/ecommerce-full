import { Suspense } from "react"
import { VerifyEmailClient } from "./verify-email-client"

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6">
          <p className="text-muted-foreground">Đang tải…</p>
        </div>
      }
    >
      <VerifyEmailClient />
    </Suspense>
  )
}
