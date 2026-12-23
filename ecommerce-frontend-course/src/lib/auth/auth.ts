import { betterAuth } from 'better-auth';
import { bearer } from 'better-auth/plugins';
import { nextCookies } from 'better-auth/next-js';
import { createAuthMiddleware, APIError } from 'better-auth/api';
import { Pool } from 'pg';
import { parseEnvOrigins } from '@/lib/parse-env-origins';
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from '@/lib/auth/send-auth-email';

/**
 * UC02.2 exception flow: tài khoản đã bị admin khóa/xóa mềm
 * (user.deletedAt != null) phải bị từ chối đăng nhập với HTTP 403,
 * không được cấp session mới.
 */
async function isAccountLocked(
  pool: Pool,
  where: { email?: string; userId?: string },
): Promise<boolean> {
  const result = where.email
    ? await pool.query(
        'SELECT "deletedAt" FROM "user" WHERE email = $1 LIMIT 1',
        [where.email],
      )
    : await pool.query(
        'SELECT "deletedAt" FROM "user" WHERE id = $1 LIMIT 1',
        [where.userId],
      );
  return Boolean(result.rows[0]?.deletedAt);
}

function getAppUrl(): string {
  const raw =
    process.env.BETTER_AUTH_APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

function isCrossSiteAuthCookies(): boolean {
  if (process.env.BETTER_AUTH_SAMESITE_NONE === 'false') {
    return false;
  }
  if (process.env.BETTER_AUTH_SAMESITE_NONE === 'true') {
    return true;
  }
  const url = process.env.BETTER_AUTH_URL || '';
  return url.startsWith('https://');
}

const authCookieRootDomain =
  process.env.BETTER_AUTH_COOKIE_DOMAIN?.trim().replace(/^\./, '') || '';

const crossSiteCookies = isCrossSiteAuthCookies();
const advancedAuth =
  crossSiteCookies || authCookieRootDomain
    ? {
        advanced: {
          ...(crossSiteCookies
            ? {
                defaultCookieAttributes: {
                  sameSite: 'none' as const,
                  secure: true,
                },
              }
            : {}),
          ...(authCookieRootDomain
            ? {
                crossSubDomainCookies: {
                  enabled: true,
                  domain: authCookieRootDomain,
                },
              }
            : {}),
        },
      }
    : {};

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'ecommerce',
  ssl:
    String(process.env.DB_SSL).toLowerCase() === 'true'
      ? { rejectUnauthorized: false }
      : undefined,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

const appUrl = getAppUrl();

export const auth = betterAuth({
  database: pool,
  plugins: [nextCookies(), bearer()],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      // UC02.2: chặn sớm đăng nhập email/password nếu tài khoản đã bị
      // khóa/xóa mềm, trả message rõ ràng thay vì lỗi chung chung.
      if (ctx.path === '/sign-in/email' && ctx.body?.email) {
        const locked = await isAccountLocked(pool, {
          email: ctx.body.email,
        });
        if (locked) {
          throw new APIError('FORBIDDEN', {
            message: 'Tài khoản này đã bị khóa. Vui lòng liên hệ quản trị viên.',
          });
        }
      }
    }),
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          // UC02.2: lưới an toàn cho mọi luồng tạo session (kể cả Google
          // OAuth), chặn nếu tài khoản đã bị khóa/xóa mềm.
          const locked = await isAccountLocked(pool, {
            userId: session.userId,
          });
          if (locked) {
            return false;
          }
          return { data: session };
        },
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    sendResetPassword: async ({ user, token }) => {
      const resetPasswordUrl = `${appUrl}/auth/reset-password?token=${encodeURIComponent(token)}`;
      await sendPasswordResetEmail(user.email, user.name, resetPasswordUrl);
    },
    onPasswordReset: async ({ user }) => {
      console.log(`Password for user ${user.email} has been reset.`);
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: false,
    expiresIn: 24 * 60 * 60,
    sendVerificationEmail: async ({ user, token }) => {
      const verifyUrl = `${appUrl}/auth/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(user.email)}`;
      await sendVerificationEmail(user.email, user.name, verifyUrl);
    },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      mapProfileToUser: () => ({
        emailVerified: true,
      }),
    },
  },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ['google'],
    },
  },
  secret: process.env.BETTER_AUTH_SECRET || '',
  baseURL: process.env.BETTER_AUTH_URL || appUrl,
  basePath: '/api/auth',
  ...advancedAuth,
  trustedOrigins: parseEnvOrigins(
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.CLIENT_URL,
    process.env.NEXT_PUBLIC_API_URL,
    process.env.NEXT_PUBLIC_LANDING_URL,
    process.env.BETTER_AUTH_TRUSTED_ORIGINS,
    appUrl,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:3002',
    'http://127.0.0.1:3002',
    'http://localhost:8080',
    'http://127.0.0.1:8080',
  ),
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
});

export type Auth = typeof auth;
