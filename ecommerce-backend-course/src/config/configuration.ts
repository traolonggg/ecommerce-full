import appConfig from './app/app.config';
import databaseConfig from './database/database.config';
import redisConfig from './redis/redis.config';
import throttlerConfig from './throttler/throttler.config';

export const allConfigs = [
    appConfig,
    databaseConfig,
    redisConfig,
    throttlerConfig,
];
