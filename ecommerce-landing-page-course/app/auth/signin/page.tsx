import { SignInForm } from "@/components/auth/signin-form"

export default function SignInPage() {
  return (
    <div className="from-primary/20 via-background to-primary/20 flex min-h-svh flex-col items-center justify-center bg-gradient-to-b p-6 md:p-10">
      <div className="w-full max-w-sm md:max-w-md">
        <SignInForm />
      </div>
    </div>
  )
}
