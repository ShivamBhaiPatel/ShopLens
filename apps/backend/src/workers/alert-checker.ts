import { Worker, type Job } from 'bullmq';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';
import type { ProductEvent } from '@shoplens/shared';

const REDIS_URL = process.env.REDIS_URL ?? 'redis://localhost:6379';
const connection = {
  host: new URL(REDIS_URL).hostname,
  port: Number(new URL(REDIS_URL).port) || 6379,
};

export function createAlertCheckerWorker(): Worker {
  const worker = new Worker(
    'alert-check',
    async (job: Job) => {
      const event = job.data as ProductEvent;
      const { url, product } = event;

      // Find all untriggered alerts for this product URL where target price >= current price
      const matchingAlerts = await prisma.userAlert.findMany({
        where: {
          productUrl: url,
          triggered: false,
          targetPrice: { gte: product.price },
        },
      });

      if (matchingAlerts.length === 0) {
        return;
      }

      // Mark all matching alerts as triggered
      const alertIds = matchingAlerts.map((a: { id: string }) => a.id);
      await prisma.userAlert.updateMany({
        where: { id: { in: alertIds } },
        data: { triggered: true },
      });

      // TODO: send notifications (push, email, etc.)
      for (const alert of matchingAlerts) {
        logger.info(
          { alertId: alert.id, userId: alert.userId, price: product.price, targetPrice: alert.targetPrice },
          'Price alert triggered',
        );
      }
    },
    { connection, concurrency: 5 },
  );

  worker.on('failed', (job, err) => {
    logger.error({ err, jobId: job?.id }, 'Alert checker worker job failed');
  });

  return worker;
}
