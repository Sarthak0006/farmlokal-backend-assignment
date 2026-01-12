import Redis from 'ioredis';
import logger from './logger';
import dotenv from 'dotenv';

dotenv.config();

const redis = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
    },
});

redis.on('connect', () => {
    logger.info('Redis Connected Successfully.');
});

redis.on('error', (err) => {
    logger.error('Redis Connection Error:', err);
});

export default redis;
