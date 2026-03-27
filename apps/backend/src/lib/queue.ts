import { Queue } from 'bullmq';
import { env } from './env';
import { logger } from './logger';

const QUEUE_NAMES = ['price-signals', 'user-activity', 'alert-check', 'cart-sync'] as const;
export type QueueName = (typeof QUEUE_NAMES)[number];

const redisUrl = new URL(env.REDIS_URL);
const connection = {
  host: redisUrl.hostname,
  port: Number(redisUrl.port) || 6379,
};

const queues = new Map<QueueName, Queue>();

for (const name of QUEUE_NAMES) {
  queues.set(name, new Queue(name, { connection }));
}

export function getQueue(name: QueueName): Queue {
  const q = queues.get(name);
  if (!q) {
    throw new Error(`Queue ${name} not found`);
  }
  return q;
}

export async function enqueueEvent(queueName: QueueName, data: Record<string, unknown>): Promise<void> {
  try {
    const queue = getQueue(queueName);
    await queue.add(queueName, data);
  } catch (err) {
    logger.error({ err, queueName }, 'Failed to enqueue event');
    throw err;
  }
}
