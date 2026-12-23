import { Test, TestingModule } from '@nestjs/testing';
import { Response } from 'express';
import { HealthController } from './health.controller';
import { HealthService, HealthCheckResult } from './health.service';

describe('HealthController', () => {
    let controller: HealthController;
    let healthService: { checkHealth: jest.Mock };

    const mockResponse = (): Partial<Response> => {
        const res: Partial<Response> = {};
        res.status = jest.fn().mockReturnValue(res);
        res.json = jest.fn().mockReturnValue(res);
        return res;
    };

    beforeEach(async () => {
        healthService = { checkHealth: jest.fn() };

        const module: TestingModule = await Test.createTestingModule({
            controllers: [HealthController],
            providers: [{ provide: HealthService, useValue: healthService }],
        }).compile();

        controller = module.get<HealthController>(HealthController);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('GET /api/v1/health', () => {
        it('returns HTTP 200 with the healthy body when all dependencies report ok', async () => {
            const healthy: HealthCheckResult = {
                status: 'ok',
                dependencies: { postgres: 'ok', redis: 'ok', storage: 'ok' },
            };
            healthService.checkHealth.mockResolvedValue(healthy);
            const res = mockResponse();

            await controller.check(res as Response);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(healthy);
        });

        it('returns HTTP 503 when the service reports a degraded dependency', async () => {
            const degraded: HealthCheckResult = {
                status: 'degraded',
                dependencies: {
                    postgres: 'ok',
                    redis: 'error',
                    storage: 'ok',
                },
            };
            healthService.checkHealth.mockResolvedValue(degraded);
            const res = mockResponse();

            await controller.check(res as Response);

            expect(res.status).toHaveBeenCalledWith(503);
            expect(res.json).toHaveBeenCalledWith(degraded);
        });
    });
});
