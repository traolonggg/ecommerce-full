"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { authService } from "@/services/auth.services"
import type {
  SignInDto,
  SignUpDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from "@/types/auth.types"
import { toast } from "sonner"
import { useState } from "react"

type AuthToastMessages = {
  success?: string
  error?: string
}

export const useSignIn = (messages?: AuthToastMessages) => {
  const router = useRouter()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: SignInDto) => authService.signIn(data),
    onSuccess: (response) => {
      if (response.token) {
        localStorage.setItem("token", response.token)
      }
      void queryClient.invalidateQueries({ queryKey: ["auth", "user"] })
      toast.success(messages?.success ?? "Đăng nhập thành công!")
      router.push("/")
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      const message =
        error.response?.data?.message || messages?.error || "Đăng nhập thất bại"
      toast.error(message)
    },
  })
}

export const useSignUp = (messages?: AuthToastMessages) => {
  const router = useRouter()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: SignUpDto) => authService.signUp(data),
    onSuccess: (response) => {
      if (response.token) {
        localStorage.setItem("token", response.token)
      }
      void queryClient.invalidateQueries({ queryKey: ["auth", "user"] })
      toast.success(messages?.success ?? "Đã tạo tài khoản!")
      if (response.token) {
        router.push("/")
        return
      }
      router.push("/auth/signin")
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      const message =
        error.response?.data?.message || messages?.error || "Đăng ký thất bại"
      toast.error(message)
    },
  })
}

export const useForgotPassword = (messages?: AuthToastMessages) => {
  return useMutation({
    mutationFn: (data: ForgotPasswordDto) => authService.forgotPassword(data),
    onSuccess: () => {
      toast.success(
        messages?.success ?? "Đã gửi email đặt lại mật khẩu!",
      )
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      const message =
        error.response?.data?.message ||
        messages?.error ||
        "Gửi email thất bại"
      toast.error(message)
    },
  })
}

export const useResetPassword = (messages?: AuthToastMessages) => {
  const router = useRouter()

  return useMutation({
    mutationFn: (data: ResetPasswordDto) => authService.resetPassword(data),
    onSuccess: () => {
      toast.success(messages?.success ?? "Đặt lại mật khẩu thành công!")
      router.push("/auth/signin")
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      const message =
        error.response?.data?.message ||
        messages?.error ||
        "Đặt lại mật khẩu thất bại"
      toast.error(message)
    },
  })
}

export const useGoogleSignIn = (messages?: { error?: string }) => {
  const [isLoading, setIsLoading] = useState(false)

  const signInWithGoogle = async () => {
    try {
      setIsLoading(true)
      await authService.signInWithGoogle()
    } catch (error: unknown) {
      console.error("Error signing in with Google:", error)
      setIsLoading(false)
      const msg =
        error instanceof Error ? error.message : "Unknown error"
      toast.error((messages?.error ?? "Không thể khởi tạo Google: ") + msg)
      return
    }

    setIsLoading(false)
  }

  return {
    signInWithGoogle,
    isLoading,
  }
}
