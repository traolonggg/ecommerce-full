import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { UserService } from '../user/user.service';
import * as jwt from 'jsonwebtoken';

const SECRET = 'test-secret-key-1234';

const mockUserService = () => ({
    verifyUser: jest.fn().mockResolvedValue(undefined),
});

const mockConfigService = (secret: string | undefined) => ({
    get: jest.fn((key: string) =>
        key === 'BETTER_AUTH_SECRET' ? secret : undefined,
    ),
});

describe('AuthService', () => {
    let service: AuthService;
    let userService: ReturnType<typeof mockUserService>;

    const buildModule = async (secret: string | undefined) => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AuthService,
                { provide: UserService, useFactory: mockUserService },
                { provide: ConfigService, useValue: mockConfigService(secret) },
            ],
        }).compile();
        return module;
    };

    beforeEach(async () => {
        const module = await buildModule(SECRET);
        service = module.get<AuthService>(AuthService);
        userService = module.get(UserService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('verifyEmailCustom', () => {
        const makeToken = (payload: object, expiresInSec = 3600) =>
            jwt.sign(payload, SECRET, {
                algorithm: 'HS256',
                expiresIn: expiresInSec,
            });

        it('verifies a valid email token and calls verifyUser', async () => {
            const token = makeToken({ email: 'user@test.com' });
            const result = await service.verifyEmailCustom(
                token,
                'user@test.com',
            );
            expect(result.success).toBe(true);
            expect(userService.verifyUser).toHaveBeenCalledWith(
                'user@test.com',
            );
        });

        it('is case-insensitive for email comparison', async () => {
            const token = makeToken({ email: 'USER@TEST.COM' });
            await service.verifyEmailCustom(token, 'user@test.com');
            expect(userService.verifyUser).toHaveBeenCalled();
        });

        it('throws when token is expired', async () => {
            const token = makeToken({ email: 'user@test.com' }, -1);
            await expect(
                service.verifyEmailCustom(token, 'user@test.com'),
            ).rejects.toThrow();
        });

        it('throws when token email does not match provided email', async () => {
            const token = makeToken({ email: 'other@test.com' });
            await expect(
                service.verifyEmailCustom(token, 'user@test.com'),
            ).rejects.toThrow();
        });

        it('throws when BETTER_AUTH_SECRET is not set', async () => {
            const module = await buildModule(undefined);
            const serviceNoSecret = module.get<AuthService>(AuthService);
            const token = makeToken({ email: 'user@test.com' });
            await expect(
                serviceNoSecret.verifyEmailCustom(token, 'user@test.com'),
            ).rejects.toThrow();
        });

        it('throws when token has updateTo field (storefront-only flow)', async () => {
            const token = makeToken({
                email: 'user@test.com',
                updateTo: 'new@test.com',
            });
            await expect(
                service.verifyEmailCustom(token, 'user@test.com'),
            ).rejects.toThrow();
        });
    });
});
