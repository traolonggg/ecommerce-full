import {
    Injectable,
    Logger,
    OnModuleDestroy,
    OnModuleInit,
} from '@nestjs/common';
import { apiNotFound } from '../../shared/helpers/api-i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import Redis from 'ioredis';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { User } from '../user/entities/user.entity';
import { UserRole } from '../../shared/types/enums';
import {
    GUEST_REDIS_PREFIX,
    GUEST_SESSION_TTL_SECONDS,
} from '../../shared/constants/guest-redis.constants';

const DEFAULT_POOL_USER_ID = 'guest-pool';
const POOL_USER_EMAIL = 'guest-pool@system.internal';

@Injectable()
export class GuestService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(GuestService.name);
    private redis: Redis | null = null;
    private poolUserUuidCache: string | null = null;

    constructor(
        private readonly configService: ConfigService,
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
    ) {}

    async onModuleInit(): Promise<void> {
        await this.ensurePoolUser();
        await this.loadPoolUuid();
        await this.initRedis();
        if (!this.redis) {
            this.logger.error(
                'Redis không khả dụng — không thể tạo guest session. Kiểm tra REDIS_URL hoặc REDIS_HOST/REDIS_PORT.',
            );
        }
    }

    async onModuleDestroy(): Promise<void> {
        if (this.redis) {
            await this.redis.quit();
            this.redis = null;
        }
    }

    private async initRedis(): Promise<void> {
        const redisUrl = this.configService.get<string>('REDIS_URL')?.trim();
        const redisHost = this.configService.get<string>('REDIS_HOST')?.trim();
        const redisPortRaw = this.configService.get<string>('REDIS_PORT');
        const redisPort = Number(redisPortRaw);
        const redisPassword = this.configService.get<string>('REDIS_PASSWORD');

        const hasHostConfig =
            !!redisHost &&
            Number.isFinite(redisPort) &&
            redisPort > 0 &&
            redisPort < 65536;

        if (!redisUrl && !hasHostConfig) {
            return;
        }

        try {
            this.redis = redisUrl
                ? new Redis(redisUrl, {
                      lazyConnect: true,
                      maxRetriesPerRequest: 1,
                      retryStrategy: () => null,
                  })
                : new Redis({
                      host: redisHost,
                      port: redisPort,
                      password: redisPassword || undefined,
                      lazyConnect: true,
                      maxRetriesPerRequest: 1,
                      retryStrategy: () => null,
                  });
            this.redis.on('error', (err) => {
                this.logger.warn(`Redis guest connection error: ${err}`);
            });
            await this.redis.connect();
            this.logger.log('Redis connected for guest sessions.');
        } catch (err) {
            this.redis = null;
            this.logger.warn(`Redis guest init failed: ${err}`);
        }
    }

    private keySession(token: string): string {
        return `${GUEST_REDIS_PREFIX}:sess:${token}`;
    }

    private keyCart(guestId: string): string {
        return `${GUEST_REDIS_PREFIX}:cart:${guestId}`;
    }

    private poolUserId(): string {
        return (
            this.configService.get<string>('GUEST_POOL_USER_ID')?.trim() ||
            DEFAULT_POOL_USER_ID
        );
    }

    /**
     * Một user trong DB chỉ để FK orders.user_id — không phải tài khoản guest thật.
     */
    private async ensurePoolUser(): Promise<void> {
        const id = this.poolUserId();
        let user = await this.userRepository.findOne({ where: { id } });
        if (!user) {
            user = this.userRepository.create({
                id,
                name: 'Guest pool',
                email: POOL_USER_EMAIL,
                emailVerified: false,
                role: UserRole.UNREGISTERED,
            });
            await this.userRepository.save(user);
            this.logger.log(`Đã tạo user pool guest (${id}) cho FK đơn hàng.`);
        }
    }

    private async loadPoolUuid(): Promise<void> {
        const id = this.poolUserId();
        const user = await this.userRepository.findOne({ where: { id } });
        if (!user) {
            throw new Error(`GUEST_POOL_USER_ID=${id} không tồn tại trong DB`);
        }
        this.poolUserUuidCache = user.uuid;
    }

    assertRedisAvailable(): void {
        if (!this.redis) {
            throw new Error('Redis chưa cấu hình — không thể dùng guest');
        }
    }

    isGuestUserId(userId: string | undefined | null): boolean {
        return !!userId && userId.startsWith('guest-');
    }

    async getPoolUserUuid(): Promise<string> {
        if (this.poolUserUuidCache) {
            return this.poolUserUuidCache;
        }
        await this.loadPoolUuid();
        return this.poolUserUuidCache;
    }

    async createGuestUserAndSession(): Promise<{
        user: User;
        token: string;
    }> {
        this.assertRedisAvailable();

        const guestId = `guest-${Date.now()}-${randomBytes(8).toString('hex')}`;
        const token = randomBytes(32).toString('hex');
        const poolUuid = await this.getPoolUserUuid();

        const guestUser = this.buildGuestUserEntity(guestId, poolUuid);

        await this.redis.set(
            this.keySession(token),
            guestId,
            'EX',
            GUEST_SESSION_TTL_SECONDS,
        );

        return { user: guestUser, token };
    }

    private buildGuestUserEntity(guestId: string, poolUuid: string): User {
        return {
            uuid: poolUuid,
            id: guestId,
            name: 'Guest User',
            email: `guest-${guestId}@temp.local`,
            emailVerified: false,
            role: UserRole.UNREGISTERED,
        } as User;
    }

    /**
     * Trả về User (pool uuid) + guestId để gắn giỏ hàng Redis.
     */
    async getGuestSessionByToken(
        token: string,
    ): Promise<{ user: User; guestId: string } | null> {
        if (!this.redis || !token) {
            return null;
        }

        const guestId = await this.redis.get(this.keySession(token));
        if (!guestId) {
            return null;
        }

        await this.touchGuestKeys(token, guestId);

        const poolUuid = await this.getPoolUserUuid();
        return {
            user: this.buildGuestUserEntity(guestId, poolUuid),
            guestId,
        };
    }

    async resolveGuestSessionContext(token: string): Promise<{
        session: {
            id: string;
            token: string;
            expiresAt: Date;
        };
        user: User;
    } | null> {
        const resolved = await this.getGuestSessionByToken(token);
        if (!resolved) {
            return null;
        }

        const expiresAt = await this.computeSessionExpiry(token);

        return {
            session: {
                id: `guest-session:${resolved.guestId}`,
                token,
                expiresAt,
            },
            user: resolved.user,
        };
    }

    private async computeSessionExpiry(token: string): Promise<Date> {
        if (!this.redis) {
            return new Date(Date.now() + GUEST_SESSION_TTL_SECONDS * 1000);
        }
        const pttl = await this.redis.pttl(this.keySession(token));
        const ms = pttl > 0 ? pttl : GUEST_SESSION_TTL_SECONDS * 1000;
        return new Date(Date.now() + ms);
    }

    private async touchGuestKeys(
        token: string,
        guestId: string,
    ): Promise<void> {
        if (!this.redis) {
            return;
        }
        const ttl = GUEST_SESSION_TTL_SECONDS;
        await this.redis.expire(this.keySession(token), ttl);
        const cartExists = await this.redis.exists(this.keyCart(guestId));
        if (cartExists) {
            await this.redis.expire(this.keyCart(guestId), ttl);
        }
    }

    async setGuestCartOrderId(guestId: string, orderId: number): Promise<void> {
        this.assertRedisAvailable();
        await this.redis.set(
            this.keyCart(guestId),
            String(orderId),
            'EX',
            GUEST_SESSION_TTL_SECONDS,
        );
    }

    async getGuestCartOrderId(guestId: string): Promise<number | null> {
        if (!this.redis) {
            return null;
        }
        const raw = await this.redis.get(this.keyCart(guestId));
        if (!raw) {
            return null;
        }
        const n = parseInt(raw, 10);
        return Number.isFinite(n) ? n : null;
    }

    async assertGuestOwnsCartOrder(
        guestUserId: string,
        orderId: number,
    ): Promise<void> {
        if (!this.isGuestUserId(guestUserId)) {
            return;
        }
        const gid = guestUserId;
        const cartId = await this.getGuestCartOrderId(gid);
        if (!cartId || cartId !== orderId) {
            apiNotFound('errors.order.notFound');
        }
    }

    async clearGuestCartMapping(guestId: string): Promise<void> {
        if (!this.redis) {
            return;
        }
        await this.redis.del(this.keyCart(guestId));
    }

    async deleteGuestSessionKeys(token: string): Promise<void> {
        if (!this.redis || !token) {
            return;
        }
        const guestId = await this.redis.get(this.keySession(token));
        await this.redis.del(this.keySession(token));
        if (guestId) {
            await this.redis.del(this.keyCart(guestId));
        }
    }
}
