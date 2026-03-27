import { Worker, type Job } from 'bullmq';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';
import type { ProductEvent } from '@shoplens/shared';

const REDIS_URL = process.env.REDIS_URL ?? 'redis://localhost:6379';
const connection = {
  host: new URL(REDIS_URL).hostname,
  port: Number(new URL(REDIS_URL).port) || 6379,
};

export function createPriceSignalWorker(): Worker {
  const worker = new Worker(
    'price-signals',
    async (job: Job) => {
      const event = job.data as ProductEvent;
      const { platform, product, geo, timestamp } = event;

      if (!product.platformProductId) {
        logger.warn({ url: event.url }, 'Skipping price signal: no platformProductId');
        return;
      }

      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

      // Upsert: update if same platform+productId within last hour, else insert
      const existing = await prisma.priceSignal.findFirst({
        where: {
          platform,
          platformProductId: product.platformProductId,
          capturedAt: { gte: oneHourAgo },
        },
        orderBy: { capturedAt: 'desc' },
      });

      if (existing) {
        await prisma.priceSignal.update({
          where: { id: existing.id },
          data: {
            price: product.price,
            originalPrice: product.originalPrice,
            inStock: product.inStock,
            pincode: geo?.pincode,
            capturedAt: new Date(timestamp),
          },
        });
        logger.debug({ platform, productId: product.platformProductId }, 'Price signal updated');
      } else {
        await prisma.priceSignal.create({
          data: {
            platform,
            platformProductId: product.platformProductId,
            productName: product.name,
            price: product.price,
            originalPrice: product.originalPrice,
            inStock: product.inStock,
            pincode: geo?.pincode,
            capturedAt: new Date(timestamp),
          },
        });
        logger.debug({ platform, productId: product.platformProductId }, 'Price signal created');
      }

      // Always insert into PriceHistory (historical record, never upsert)
      await prisma.priceHistory.create({
        data: {
          platform,
          platformProductId: product.platformProductId,
          productName: product.name,
          price: product.price,
          capturedAt: new Date(timestamp),
        },
      });
      logger.debug({ platform, productId: product.platformProductId }, 'Price history recorded');
    },
    { connection, concurrency: 5 },
  );

  worker.on('failed', (job, err) => {
    logger.error({ err, jobId: job?.id }, 'Price signal worker job failed');
  });

  return worker;
}
