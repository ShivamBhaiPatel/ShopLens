import type { Worker } from 'bullmq';
import { createPriceSignalWorker } from './price-signal';
import { createActivityLoggerWorker } from './activity-logger';
import { createAlertCheckerWorker } from './alert-checker';
import { createCartSyncWorker } from './cart-sync';
import { logger } from '../lib/logger';

const workers: Worker[] = [];

export function startWorkers(): void {
  workers.push(
    createPriceSignalWorker(),
    createActivityLoggerWorker(),
    createAlertCheckerWorker(),
    createCartSyncWorker(),
  );

  logger.info({ count: workers.length }, 'BullMQ workers started');
}

export async function stopWorkers(): Promise<void> {
  logger.info('Shutting down workers...');
  await Promise.all(workers.map((w) => w.close()));
  workers.length = 0;
  logger.info('All workers stopped');
}
