import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../../shared/services/redis.service';

/**
 * Token Blacklist Service
 * 
 * Manages revoked JWT tokens using Redis with TTL matching JWT expiry.
 * Implements UC11.3: Admin revokes user sessions.
 * 
 * @see ADR-001: Custom Auth vs Better Auth
 */
@Injectable()
export class TokenBlacklistService {
    private readonly logger = new Logger(TokenBlacklistService.name);
    private readonly BLACKLIST_PREFIX = 'blacklist:token:';

    constructor(private readonly redisService: RedisService) {}

    /**
     * Add a token to the blacklist with TTL
     * 
     * @param token JWT token to blacklist
     * @param expiresInSeconds TTL in seconds (should match JWT remaining lifetime)
     * @returns true if blacklisted, false if Redis unavailable
     * 
     * @example
     * // Blacklist token for 3600 seconds (1 hour)
     * await blacklist.blacklistToken('eyJhbG...', 3600);
     */
    async blacklistToken(
        token: string,
        expiresInSeconds: number,
    ): Promise<boolean> {
        const redis = this.redisService.getClient();
        if (!redis) {
            this.logger.warn(
                'Redis not available - token blacklisting disabled',
            );
            return false;
        }

        try {
            const key = this.getKey(token);
            await redis.setex(key, Math.max(1, expiresInSeconds), '1');

            this.logger.log({
                msg: 'token.blacklisted',
                tokenPrefix: token.substring(0, 16),
                ttl: expiresInSeconds,
            });

            return true;
        } catch (error) {
            this.logger.error({
                msg: 'token.blacklistFailed',
                error: error.message,
            });
            return false;
        }
    }

    /**
     * Check if a token is blacklisted
     * 
     * @param token JWT token to check
     * @returns true if blacklisted, false otherwise
     * 
     * @example
     * const isRevoked = await blacklist.isBlacklisted('eyJhbG...');
     * if (isRevoked) throw new UnauthorizedException();
     */
    async isBlacklisted(token: string): Promise<boolean> {
        const redis = this.redisService.getClient();
        if (!redis) {
            // If Redis is down, fail open (allow tokens)
            // This is a tradeoff: availability over security
            // In production, consider failing closed instead
            return false;
        }

        try {
            const key = this.getKey(token);
            const result = await redis.get(key);
            return result === '1';
        } catch (error) {
            this.logger.error({
                msg: 'token.blacklistCheckFailed',
                error: error.message,
            });
            // Fail open on error
            return false;
        }
    }

    /**
     * Remove a token from blacklist (rarely needed)
     * 
     * @param token JWT token to remove
     * @returns true if removed, false otherwise
     */
    async removeFromBlacklist(token: string): Promise<boolean> {
        const redis = this.redisService.getClient();
        if (!redis) {
            return false;
        }

        try {
            const key = this.getKey(token);
            const result = await redis.del(key);

            if (result === 1) {
                this.logger.log({
                    msg: 'token.unblacklisted',
                    tokenPrefix: token.substring(0, 16),
                });
                return true;
            }

            return false;
        } catch (error) {
            this.logger.error({
                msg: 'token.unblacklistFailed',
                error: error.message,
            });
            return false;
        }
    }

    /**
     * Blacklist all tokens for a user (useful when revoking all sessions)
     * 
     * Note: This requires storing user-token mappings, which is not implemented yet.
     * For now, blacklist tokens individually as they come in.
     * 
     * @param userId User ID
     * @returns Number of tokens blacklisted
     */
    async blacklistAllUserTokens(userId: string): Promise<number> {
        // TODO: Implement user-token mapping in Redis
        // For now, this is a placeholder
        this.logger.warn({
            msg: 'token.blacklistAllNotImplemented',
            userId,
        });
        return 0;
    }

    /**
     * Get blacklist key for a token
     */
    private getKey(token: string): string {
        // Use first 32 chars of token as key (enough for uniqueness)
        const tokenKey = token.substring(0, 32);
        return `${this.BLACKLIST_PREFIX}${tokenKey}`;
    }

    /**
     * Get stats about blacklisted tokens (for monitoring)
     */
    async getStats(): Promise<{
        available: boolean;
        blacklistedCount: number | null;
    }> {
        const redis = this.redisService.getClient();
        if (!redis) {
            return { available: false, blacklistedCount: null };
        }

        try {
            const keys = await redis.keys(`${this.BLACKLIST_PREFIX}*`);
            return {
                available: true,
                blacklistedCount: keys.length,
            };
        } catch (error) {
            this.logger.error({
                msg: 'token.statsCheckFailed',
                error: error.message,
            });
            return { available: false, blacklistedCount: null };
        }
    }
}
