import { Hono } from 'hono';
import { eventBatchSchema } from '@shoplens/shared';
import type { ProductEvent } from '@shoplens/shared';
import { isDuplicate } from '../lib/dedup';
import { enqueueEvent } from '../lib/queue';
import type { QueueName } from '../lib/queue';
import { logger } from '../lib/logger';

type Env = { Variables: { userId: string } };
export const eventsRoute = new Hono<Env>();

function getQueuesForEvent(event: ProductEvent, userId: string): QueueName[] {
  const queues: QueueName[] = ['user-activity', 'alert-check'];

  if (event.type === 'product_view' || event.type === 'price_change') {
    queues.push('price-signals');
  }

  if (event.type === 'cart_add' || event.type === 'cart_remove') {
    queues.push('cart-sync');
  }

  return queues;
}

eventsRoute.post('/', async (c) => {
  const body = await c.req.json();
  const parsed = eventBatchSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ success: false, error: parsed.error.flatten() }, 400);
  }

  const userId = c.get('userId');
  let accepted = 0;
  let duplicates = 0;

  for (const event of parsed.data.events) {
    try {
      const dup = await isDuplicate(event.clientEventId);
      if (dup) {
        duplicates++;
        continue;
      }

      const eventData = { ...event, userId } as unknown as Record<string, unknown>;
      const queues = getQueuesForEvent(event, userId);

      await Promise.all(
        queues.map((queueName) => enqueueEvent(queueName, eventData)),
      );

      accepted++;
    } catch (err) {
      logger.error({ err, clientEventId: event.clientEventId }, 'Failed to process event');
    }
  }

  return c.json({ success: true, accepted, duplicates });
});
