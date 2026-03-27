import { Worker, type Job } from 'bullmq';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';
import type { ProductEvent } from '@shoplens/shared';

const REDIS_URL = process.env.REDIS_URL ?? 'redis://localhost:6379';
const connection = {
  host: new URL(REDIS_URL).hostname,
  port: Number(new URL(REDIS_URL).port) || 6379,
};

interface CartEventData extends ProductEvent {
  userId: string;
}

export function createCartSyncWorker(): Worker {
  const worker = new Worker(
    'cart-sync',
    async (job: Job) => {
      const event = job.data as CartEventData;
      const { userId, type, platform, url, product, timestamp } = event;

      if (type === 'cart_add') {
        await prisma.userCart.upsert({
          where: {
            userId_platform_productUrl: {
              userId,
              platform,
              productUrl: url,
            },
          },
          create: {
            userId,
            platform,
            productUrl: url,
            productName: product.name,
            price: product.price,
            image: product.image,
            quantity: 1,
            addedAt: new Date(timestamp),
          },
          update: {
            productName: product.name,
            price: product.price,
            image: product.image,
          },
        });
        logger.debug({ userId, platform, url }, 'Cart item added/updated');
      } else if (type === 'cart_remove') {
        try {
          await prisma.userCart.delete({
            where: {
              userId_platform_productUrl: {
                userId,
                platform,
                productUrl: url,
              },
            },
          });
          logger.debug({ userId, platform, url }, 'Cart item removed');
        } catch {
          // Record may not exist, that's fine
          logger.debug({ userId, platform, url }, 'Cart item not found for removal');
        }
      }
    },
    { connection, concurrency: 5 },
  );

  worker.on('failed', (job, err) => {
    logger.error({ err, jobId: job?.id }, 'Cart sync worker job failed');
  });

  return worker;
}
