import * as fc from 'fast-check';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { HealthService } from './health.service';
import { RedisService } from '../../shared/services/redis.service';
import { SupabaseService } from '../supabase/supabase.service';

describe('HealthService', () => {
    let service: HealthService;
    let dataSource: { query: jest.Mock };
    let redisService: { getClient: jest.Mock };
    let supabaseService: { getClient: jest.Mock };

    beforeEach(async () => {
        dataSource = { query: jest.fn() };
        redisService = { getClient: jest.fn() };
        supabaseService = { getClient: jest.fn() };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                HealthService,
                { provide: getDataSourceToken(), useValue: dataSource },
                { provide: RedisService, useValue: redisService },
                { provide: SupabaseService, useValue: supabaseService },
            ],
        }).compile();

        service = module.get<HealthService>(HealthService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('checkHealth', () => {
        it('returns status ok with every dependency ok when Postgres, Redis and Supabase Storage all succeed', async () => {
            dataSource.query.mockResolvedValue([{ '?column?': 1 }]);

            const ping = jest.fn().mockResolvedValue('PONG');
            redisService.getClient.mockReturnValue({ ping });

            const listBuckets = jest
                .fn()
                .mockResolvedValue({ data: [], error: null });
            supabaseService.getClient.mockReturnValue({
                storage: { listBuckets },
            });

            const result = await service.checkHealth();

            expect(result).toEqual({
                status: 'ok',
                dependencies: { postgres: 'ok', redis: 'ok', storage: 'ok' },
            });
            expect(dataSource.query).toHaveBeenCalledWith('SELECT 1');
            expect(ping).toHaveBeenCalledTimes(1);
            expect(listBuckets).toHaveBeenCalledTimes(1);
        });
    });
});

/**
 * Property 7: Trạng thái health phản ánh đúng mọi tổ hợp phụ thuộc lỗi.
 *
 * Với mọi tổ hợp con khác rỗng của {PostgreSQL, Redis, Dịch vụ lưu trữ ảnh}
 * ở trạng thái lỗi, endpoint `/api/v1/health` (ở đây kiểm thử trực tiếp
 * `HealthService.checkHealth()`) trả về trạng thái tổng hợp khác `ok`.
 *
 * Validates: Requirements 8.2
 */
describe('HealthService.checkHealth - Property 7 (status reflects any failing subset)', () => {
    type DependencyName = 'postgres' | 'redis' | 'storage';

    let service: HealthService;
    let dataSource: { query: jest.Mock };
    let redisService: { getClient: jest.Mock };
    let supabaseService: { getClient: jest.Mock };

    beforeEach(async () => {
        dataSource = { query: jest.fn() };
        redisService = { getClient: jest.fn() };
        supabaseService = { getClient: jest.fn() };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                HealthService,
                { provide: getDataSourceToken(), useValue: dataSource },
                { provide: RedisService, useValue: redisService },
                { provide: SupabaseService, useValue: supabaseService },
            ],
        }).compile();

        service = module.get<HealthService>(HealthService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    const ALL_DEPENDENCIES: readonly DependencyName[] = [
        'postgres',
        'redis',
        'storage',
    ];

    // Every non-empty subset of {postgres, redis, storage} - a 3-element set
    // has exactly 7 non-empty subsets, so they are enumerated directly
    // instead of generated via a generic subset arbitrary; the space is
    // small enough that exhaustive listing is clearer.
    const NON_EMPTY_SUBSETS: readonly DependencyName[][] = [
        ['postgres'],
        ['redis'],
        ['storage'],
        ['postgres', 'redis'],
        ['postgres', 'storage'],
        ['redis', 'storage'],
        ['postgres', 'redis', 'storage'],
    ];

    /** Mocks a single dependency to either succeed or fail/reject. */
    function mockDependency(name: DependencyName, shouldFail: boolean): void {
        switch (name) {
            case 'postgres':
                if (shouldFail) {
                    dataSource.query.mockRejectedValue(
                        new Error('postgres unavailable'),
                    );
                } else {
                    dataSource.query.mockResolvedValue([{ '?column?': 1 }]);
                }
                break;
            case 'redis':
                if (shouldFail) {
                    redisService.getClient.mockReturnValue({
                        ping: jest
                            .fn()
                            .mockRejectedValue(new Error('redis unavailable')),
                    });
                } else {
                    redisService.getClient.mockReturnValue({
                        ping: jest.fn().mockResolvedValue('PONG'),
                    });
                }
                break;
            case 'storage':
                if (shouldFail) {
                    supabaseService.getClient.mockReturnValue({
                        storage: {
                            listBuckets: jest.fn().mockResolvedValue({
                                data: null,
                                error: new Error('storage unavailable'),
                            }),
                        },
                    });
                } else {
                    supabaseService.getClient.mockReturnValue({
                        storage: {
                            listBuckets: jest
                                .fn()
                                .mockResolvedValue({ data: [], error: null }),
                        },
                    });
                }
                break;
        }
    }

    it('never reports status "ok" when any non-empty subset of dependencies fails', async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom(...NON_EMPTY_SUBSETS),
                async (failingSet) => {
                    for (const name of ALL_DEPENDENCIES) {
                        mockDependency(name, failingSet.includes(name));
                    }

                    const result = await service.checkHealth();

                    expect(result.status).not.toBe('ok');
                    expect(result.status).toBe('degraded');
                    for (const name of failingSet) {
                        expect(result.dependencies[name]).toBe('error');
                    }
                },
            ),
            { numRuns: 100 },
        );
    });
});
