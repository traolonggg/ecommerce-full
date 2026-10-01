'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import type { User } from '@/types/api.types';

type MeResponse = {
  success: boolean;
  authenticated: boolean;
  user?: User | null;
};

async function fetchMeWithRetry(): Promise<User | null> {
  const attempt = async () => {
    const res = await fetch('/api/nest/auth/me', {
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as MeResponse;
    if (data.success && data.authenticated && data.user) {
      return data.user;
    }
    return null;
  };

  let user = await attempt();
  if (!user) {
    await new Promise((r) => setTimeout(r, 500));
    user = await attempt();
  }
  return user;
}

function GoogleCallbackPageInner() {
  const t = useTranslations('callback');
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(
    'loading',
  );

  useEffect(() => {
    let cancelled = false;
    let redirectTimer: ReturnType<typeof setTimeout> | undefined;
    const redirectTo = searchParams.get('redirect') || '/product/catalog';

    void (async () => {
      const user = await fetchMeWithRetry();
      if (cancelled) return;

      if (user) {
        queryClient.setQueryData(['auth', 'session'], {
          user,
          isGuest: false,
          isAuthenticated: true,
        });
        setStatus('success');
        if (user.emailVerified === false) {
          toast.info(t('verifyEmail'));
        } else {
          toast.success(t('success'));
        }
        redirectTimer = setTimeout(() => router.push(redirectTo), 600);
        return;
      }

      setStatus('error');
      toast.error(t('error'));
      redirectTimer = setTimeout(() => router.push('/auth/signin'), 2000);
    })();

    return () => {
      cancelled = true;
      if (redirectTimer) clearTimeout(redirectTimer);
    };
  }, [router, searchParams, queryClient, t]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        {status === 'loading' && (
          <>
            <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" />
            <p className="text-muted-foreground">{t('processing')}</p>
          </>
        )}
        {status === 'success' && (
          <>
            <div className="mb-4 text-green-500">
              <svg
                className="mx-auto h-12 w-12"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <p className="text-muted-foreground">{t('success')}</p>
          </>
        )}
        {status === 'error' && (
          <>
            <div className="mb-4 text-destructive">
              <svg
                className="mx-auto h-12 w-12"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            <p className="text-muted-foreground">{t('error')}</p>
          </>
        )}
      </div>
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" />
        </div>
      }
    >
      <GoogleCallbackPageInner />
    </Suspense>
  );
}
