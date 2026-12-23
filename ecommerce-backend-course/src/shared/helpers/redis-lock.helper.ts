import Redis from 'ioredis';
import { randomBytes } from 'crypto';
import { Logger } from '@nestjs/common';

/**
 * Redis Distributed Lock Helper
 * 
 * Provides atomic lock acquisition and release using Redis SET NX PX pattern.
 * Used to prevent race conditions in concurrent operations (e.g., inventory updates).
 * 
 * @see ADR-002: Redis Distributed Locking for Inventory
 */
export class RedisLockHelper {
    private readonly logger = new Logger(RedisLockHelper.name);

    constructor(private readonly redis: Redis) {}

    /**
     * Acquire a distributed lock with TTL
     * 
     * @param key Lock key (e.g., 'inventory:lock:product:123')
     * @param ttlMs Time-to-live in milliseconds (default: 10000ms = 10s)
     * @returns Lock token (UUID) if successful, null if lock is already held
     * 
     * @example
     * const token = await lockHelper.acquireLock('inventory:lock:1', 10000);
     * if (!token) throw new ConflictException('Product locked');
     */
    async acquireLock(key: string, ttlMs = 10000): Promise<string | null> {
        const token = randomBytes(16).toString('hex');

        try {
            // SET key value NX PX milliseconds
            // NX: Only set if key doesn't exist
            // PX: Set expiry in milliseconds
            const result = await this.redis.set(key, token, 'PX', ttlMs, 'NX');

            if (result === 'OK') {
                this.logger.debug(`Lock acquired: ${key} (token: ${token.substring(0, 8)}...)`);
                return token;
            }

            this.logger.debug(`Lock already held: ${key}`);
            return null;
        } catch (error) {
            this.logger.error(`Failed to acquire lock ${key}: ${error.message}`);
            return null;
        }
    }

    /**
     * Release a distributed lock with token validation
     * 
     * @param key Lock key
     * @param token Lock token returned from acquireLock()
     * @returns true if released, false if token mismatch or key doesn't exist
     * 
     * @example
     * const released = await lockHelper.releaseLock('inventory:lock:1', token);
     * if (!released) logger.warn('Lock was not held or expired');
     */
    async releaseLock(key: string, token: string): Promise<boolean> {
        try {
            // Lua script for atomic check-and-delete
            // Only delete if the stored token matches our token
            const script = `
                if redis.call("get", KEYS[1]) == ARGV[1] then
                    return redis.call("del", KEYS[1])
                else
                    return 0
                end
            `;

            const result = await this.redis.eval(script, 1, key, token);

            if (result === 1) {
                this.logger.debug(`Lock released: ${key} (token: ${token.substring(0, 8)}...)`);
                return true;
            }

            this.logger.debug(`Lock release failed (token mismatch or expired): ${key}`);
            return false;
        } catch (error) {
            this.logger.error(`Failed to release lock ${key}: ${error.message}`);
            return false;
        }
    }

    /**
     * Check if a lock is currently held
     * 
     * @param key Lock key
     * @returns true if lock exists, false otherwise
     */
    async isLocked(key: string): Promise<boolean> {
        try {
            const exists = await this.redis.exists(key);
            return exists === 1;
        } catch (error) {
            this.logger.error(`Failed to check lock ${key}: ${error.message}`);
            return false;
        }
    }

    /**
     * Get remaining TTL of a lock
     * 
     * @param key Lock key
     * @returns Remaining TTL in milliseconds, or null if lock doesn't exist
     */
    async getLockTTL(key: string): Promise<number | null> {
        try {
            const pttl = await this.redis.pttl(key);
            if (pttl === -2) return null; // Key doesn't exist
            if (pttl === -1) return null; // Key exists but has no expiry (shouldn't happen)
            return pttl;
        } catch (error) {
            this.logger.error(`Failed to get TTL for lock ${key}: ${error.message}`);
            return null;
        }
    }

    /**
     * Force release a lock (use with caution!)
     * 
     * This bypasses token validation. Only use in cleanup/admin operations.
     * 
     * @param key Lock key
     * @returns true if deleted, false otherwise
     */
    async forceReleaseLock(key: string): Promise<boolean> {
        try {
            const result = await this.redis.del(key);
            if (result === 1) {
                this.logger.warn(`Lock force-released: ${key}`);
                return true;
            }
            return false;
        } catch (error) {
            this.logger.error(`Failed to force-release lock ${key}: ${error.message}`);
            return false;
        }
    }
}
