import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { Response } from 'express';
import {
    ApiOkResponse,
    ApiOperation,
    ApiServiceUnavailableResponse,
    ApiTags,
} from '@nestjs/swagger';
import { HealthService } from './health.service';

@ApiTags('Giám sát hệ thống (Health)')
@Controller('health')
export class HealthController {
    constructor(private readonly healthService: HealthService) {}

    @Get()
    @ApiOperation({
        summary: 'Kiểm tra tình trạng hệ thống',
        operationId: 'health_check',
    })
    @ApiOkResponse({
        description:
            'Tất cả phụ thuộc (PostgreSQL, Redis, Supabase Storage) đều khỏe mạnh',
        schema: {
            example: {
                status: 'ok',
                dependencies: { postgres: 'ok', redis: 'ok', storage: 'ok' },
            },
        },
    })
    @ApiServiceUnavailableResponse({
        description: 'Một hoặc nhiều phụ thuộc đang suy giảm',
        schema: {
            example: {
                status: 'degraded',
                dependencies: {
                    postgres: 'ok',
                    redis: 'error',
                    storage: 'ok',
                },
            },
        },
    })
    async check(@Res() res: Response): Promise<void> {
        const result = await this.healthService.checkHealth();

        // Response is sent manually (bypassing the global exception filter)
        // so the full { status, dependencies } body is preserved verbatim
        // for both the healthy (200) and degraded (503) cases.
        const httpStatus =
            result.status === 'ok'
                ? HttpStatus.OK
                : HttpStatus.SERVICE_UNAVAILABLE;

        res.status(httpStatus).json(result);
    }

    @Get('db-analysis')
    @ApiOperation({
        summary: '[TEMP] Analyze database data statistics',
        operationId: 'db_analysis',
        deprecated: true,
    })
    @ApiOkResponse({
        description: 'Database statistics',
    })
    async analyzeDatabase() {
        return await this.healthService.analyzeDatabaseStats();
    }

    @Get('db-sync')
    @ApiOperation({
        summary: '[TEMP] Force database schema synchronization',
        operationId: 'db_sync',
        deprecated: true,
    })
    @ApiOkResponse({
        description: 'Database synchronized',
    })
    async syncDatabase() {
        return await this.healthService.syncDatabase();
    }

    @Get('db-tables')
    @ApiOperation({
        summary: '[TEMP] List all database tables',
        operationId: 'db_tables',
        deprecated: true,
    })
    @ApiOkResponse({
        description: 'List of tables',
    })
    async listTables() {
        return await this.healthService.listAllTables();
    }
}

