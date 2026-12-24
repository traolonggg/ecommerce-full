import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { getAuthClient } from '@/lib/auth/auth-client';
import { useRouter } from 'next/navigation';
import { authService } from '@/services/auth.services';
import axiosInstance from '@/lib/api/axios';
import type { SignInDto, SignUpDto, ForgotPasswordDto, ResetPasswordDto, User } from '@/types/api.types';
import { toast } from 'sonner';
import { useState } from 'react';

const GUEST_USER_ROLE = 'unregistered';

type AuthToastMessages = {
  success?: string;
  error?: string;
};

// Kiểu trả về của /auth/me endpoint
type AuthMeResponse = {
  success: boolean;
  authenticated: boolean;
  user?: User | null;
};

export type AuthSession = {
  user: User | null;
  isGuest: boolean;
  isAuthenticated: boolean;
};

// Hook duy nhất cho session auth — tránh 2 request trùng lặp
export const useAuthSession = () => {
  return useQuery<AuthSession>({
    queryKey: ['auth', 'session'],
    queryFn: async () => {
      // Gọi trực tiếp Better Auth session endpoint (không qua NestJS proxy)
      const client = getAuthClient();
      const { data: session } = await client.getSession();

      if (!session?.user) {
        return { user: null, isGuest: false, isAuthenticated: false };
      }

      const u = session.user as unknown as User;
      const isGuest =
        u.role === GUEST_USER_ROLE ||
        (typeof u.email === 'string' && u.email.endsWith('@temp.local'));

      return { user: u, isGuest, isAuthenticated: true };
    },
    staleTime: 5 * 60 * 1000,
  });
};

// Derived: trả về AuthSession đầy đủ (dùng ở payment flow)
export const useAuthMe = () => {
  return useAuthSession();
};

// Derived: trả về User | null, ẩn guest (dùng ở header, account)
export const useCurrentUser = (): { data: User | null; isLoading: boolean } => {
  const { data, isLoading } = useAuthSession();
  const user = data?.isAuthenticated && !data.isGuest ? data.user ?? null : null;
  return { data: user, isLoading };
};

export const useSignIn = (
  messages?: AuthToastMessages,
  redirectPath?: string,
) => {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: SignInDto) => authService.signIn(data),
    onSuccess: (response) => {
      queryClient.setQueryData(['auth', 'session'], {
        user: response.user,
        isGuest: false,
        isAuthenticated: true,
      });

      toast.success(messages?.success ?? 'Sign in successful!');
      const destination =
        redirectPath ||
        (response.user.role === 'admin'
          ? '/admin/dashboard'
          : '/product/catalog');
      router.push(destination);
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(typeof message === 'string' ? message : (messages?.error ?? 'Sign in failed'));
    },
  });
};

export const useSignUp = (messages?: AuthToastMessages & { verifyEmail?: string }) => {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: SignUpDto) => authService.signUp(data),
    onSuccess: (response) => {
      queryClient.setQueryData(['auth', 'session'], {
        user: response.user,
        isGuest: false,
        isAuthenticated: true,
      });

      if (response.token) {
        toast.success(messages?.success ?? 'Account created successfully!');
        router.push('/product/catalog');
        return;
      }

      toast.info(messages?.verifyEmail ?? messages?.success ?? 'Account created! Please check your email to verify your account.');
      router.push('/auth/signin');
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(typeof message === 'string' ? message : (messages?.error ?? 'Sign up failed'));
    },
  });
};

export const useForgotPassword = (messages?: AuthToastMessages) => {
  return useMutation({
    mutationFn: (data: ForgotPasswordDto) => authService.forgotPassword(data),
    onSuccess: () => {
      toast.success(messages?.success ?? 'Password reset email sent!');
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(typeof message === 'string' ? message : (messages?.error ?? 'Failed to send reset email'));
    },
  });
};

export const useResetPassword = (messages?: AuthToastMessages) => {
  const router = useRouter();

  return useMutation({
    mutationFn: (data: ResetPasswordDto) => authService.resetPassword(data),
    onSuccess: () => {
      toast.success(messages?.success ?? 'Password reset successful!');
      router.push('/auth/signin');
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(typeof message === 'string' ? message : (messages?.error ?? 'Password reset failed'));
    },
  });
};

export const useResendVerificationEmail = (messages?: AuthToastMessages) => {
  const [isLoading, setIsLoading] = useState(false);

  const resend = async (email: string) => {
    setIsLoading(true);
    try {
      await authService.resendVerificationEmail(email);
      toast.success(
        messages?.success ?? 'Verification email sent! Please check your inbox.',
      );
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      const message =
        err.response?.data?.message ||
        err.message ||
        (messages?.error ?? 'Failed to send verification email');
      toast.error(message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return { resend, isLoading };
};

export const useSignOut = (messages?: { success?: string }) => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: () => authService.signOut(),
    onSuccess: async () => {
      queryClient.setQueryData(['auth', 'session'], {
        user: null,
        isGuest: false,
        isAuthenticated: false,
      });
      await queryClient.invalidateQueries({ queryKey: ['auth', 'session'] });
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast.success(messages?.success ?? 'Signed out');
      router.push('/auth/signin');
    },
  });
};

export const useGoogleSignIn = (messages?: { error?: string }) => {
  const [isLoading, setIsLoading] = useState(false);

  const signInWithGoogle = async (redirectPath?: string) => {
    try {
      setIsLoading(true);
      await authService.signInWithGoogle(redirectPath);
    } catch (error: unknown) {
      const msg = (error as Error)?.message;
      setIsLoading(false);
      toast.error((messages?.error ?? 'Unable to initialize Google sign in: ') + (msg ?? ''));
      return;
    }

    setIsLoading(false);
  };

  return { signInWithGoogle, isLoading };
};
