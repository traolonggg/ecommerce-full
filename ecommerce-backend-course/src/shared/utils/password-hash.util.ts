import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scryptCallback) as (
    password: string,
    salt: string,
    keylen: number,
    options: { N: number; r: number; p: number; maxmem: number },
) => Promise<Buffer>;

/**
 * Password hashing compatible with Better Auth's default scrypt implementation.
 *
 * This backend does not own user signup/login (Better Auth on the frontend
 * does, writing directly into the shared `account` table). To keep passwords
 * changed via this API interchangeable with Better Auth logins, the exact
 * same scrypt parameters and `salt:hexKey` format are used here.
 *
 * Reference: https://github.com/better-auth/utils/blob/main/src/password.ts
 *   const config = { N: 16384, r: 16, p: 1, dkLen: 64 };
 *   hash = `${salt}:${hex(scrypt(password, salt))}`
 */
const SCRYPT_CONFIG = {
    N: 16384,
    r: 16,
    p: 1,
    keylen: 64,
    // Matches better-auth's own safety margin (128 * N * r * 2)
    maxmem: 128 * 16384 * 16 * 2,
};

async function deriveKey(password: string, salt: string): Promise<Buffer> {
    return scryptAsync(password.normalize('NFKC'), salt, SCRYPT_CONFIG.keylen, {
        N: SCRYPT_CONFIG.N,
        r: SCRYPT_CONFIG.r,
        p: SCRYPT_CONFIG.p,
        maxmem: SCRYPT_CONFIG.maxmem,
    });
}

/**
 * Hash a plaintext password into the `salt:hexKey` format used by Better Auth.
 */
export async function hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');
    const key = await deriveKey(password, salt);
    return `${salt}:${key.toString('hex')}`;
}

/**
 * Verify a plaintext password against a `salt:hexKey` hash produced by
 * Better Auth (frontend signup) or by `hashPassword()` above.
 */
export async function verifyPassword(
    password: string,
    hash: string,
): Promise<boolean> {
    const [salt, key] = hash.split(':');
    if (!salt || !key) return false;

    const targetKey = await deriveKey(password, salt);
    const storedKey = Buffer.from(key, 'hex');
    if (targetKey.length !== storedKey.length) return false;

    return timingSafeEqual(targetKey, storedKey);
}
