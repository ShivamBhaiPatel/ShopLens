import Redis from 'ioredis';
import { env } from './env';
import { logger } from './logger';

const DEDUP_TTL_SECONDS = 60;
const DEDUP_PREFIX = 'dedup:';

let redis: Redis | null = null;

function getRedis(): Redis {
  if (!redis) {
    redis = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      lazyConnect: true,
    });
    redis.on('error', (err) => {
      logger.warn({ err }, 'Redis dedup connection error');
    });
    redis.connect().catch(() => {
      // handled by error event
    });
  }
  return redis;
}

export async function isDuplicate(clientEventId: string): Promise<boolean> {
  try {
    const result = await getRedis().set(
      `${DEDUP_PREFIX}${clientEventId}`,
      '1',
      'EX',
      DEDUP_TTL_SECONDS,
      'NX',
    );
    // NX returns 'OK' if key was set (not duplicate), null if already exists (duplicate)
    return result === null;
  } catch (err) {
    logger.warn({ err, clientEventId }, 'Redis dedup check failed, allowing through');
    return false;
  }
}
