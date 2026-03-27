import { Hono } from 'hono';
import { telemetryBatchSchema } from '@shoplens/shared';
import { logger } from '../lib/logger';

export const telemetryRoute = new Hono();

telemetryRoute.post('/', async (c) => {
  const body = await c.req.json();
  const parsed = telemetryBatchSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ success: false, error: parsed.error.flatten() }, 400);
  }

  for (const event of parsed.data.events) {
    logger.info({ telemetry: event }, 'Telemetry event received');
  }

  return c.json({ success: true });
});
