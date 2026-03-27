import { Worker, type Job } from 'bullmq';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';
import type { ProductEvent } from '@shoplens/shared';

const REDIS_URL = process.env.REDIS_URL ?? 'redis://localhost:6379';
const connection = {
  host: new URL(REDIS_URL).hostname,
  port: Number(new URL(REDIS_URL).port) || 6379,
};

interface ActivityEventData extends ProductEvent {
  userId: string;
}

export function createActivityLoggerWorker(): Worker {
  const worker = new Worker(
    'user-activity',
    async (job: Job) => {
      const event = job.data as ActivityEventData;
      const { clientEventId, userId, type, platform, url, product, geo, timestamp } = event;

      // Extra dedup layer: skip if clientEventId already exists
      const existing = await prisma.userEvent.findUnique({
        where: { clientEventId },
        select: { id: true },
      });

      if (existing) {
        logger.debug({ clientEventId }, 'Activity logger: duplicate event, skipping');
        return;
      }

      await prisma.userEvent.create({
        data: {
          clientEventId,
          userId,
          type,
          platform,
          url,
          productName: product.name,
          price: product.price,
          originalPrice: product.originalPrice,
          category: product.category,
          image: product.image,
          inStock: product.inStock,
          pincode: geo?.pincode,
          city: geo?.city,
          capturedAt: new Date(timestamp),
        },
      });

      logger.debug({ clientEventId, type, platform }, 'Activity logged');
    },
    { connection, concurrency: 5 },
  );

  worker.on('failed', (job, err) => {
    logger.error({ err, jobId: job?.id }, 'Activity logger worker job failed');
  });

  return worker;
}
