export interface AuthUser {
  id: string
  email: string
  name: string
  image?: string
  phone?: string | null
  emailVerified?: boolean
  role?: string
  birthday?: string | null
  gender?: string | null
  createdAt: string
  updatedAt: string
}

export interface AuthResponse {
  success: boolean
  user: AuthUser
  token: string
}

export interface SignInDto {
  email: string
  password: string
}

export interface SignUpDto {
  email: string
  password: string
  name: string
  confirmPassword?: string
}

export interface ForgotPasswordDto {
  email: string
}

export interface ResetPasswordDto {
  token: string
  newPassword: string
}

export interface ForgotPasswordResponse {
  success: boolean
  message?: string
}

export interface ResetPasswordResponse {
  success: boolean
  message?: string
}
