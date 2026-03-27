import { Hono } from 'hono';
import { z } from 'zod';
import { platformSchema } from '@shoplens/shared';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';

type Env = { Variables: { userId: string } };
export const alertsRoute = new Hono<Env>();

const createAlertSchema = z.object({
  productUrl: z.string().startsWith('https://'),
  productName: z.string().min(1),
  platform: platformSchema,
  currentPrice: z.number().int().min(100),
  targetPrice: z.number().int().min(100),
}).refine((data) => data.targetPrice < data.currentPrice, {
  message: 'targetPrice must be less than currentPrice',
  path: ['targetPrice'],
});

alertsRoute.get('/', async (c) => {
  const userId = c.get('userId');

  try {
    const [active, triggered] = await Promise.all([
      prisma.userAlert.findMany({
        where: { userId, triggered: false },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.userAlert.findMany({
        where: { userId, triggered: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const format = (a: typeof active[number]) => ({
      id: a.id,
      platform: a.platform,
      productUrl: a.productUrl,
      productName: a.productName,
      currentPrice: a.currentPrice,
      targetPrice: a.targetPrice,
      triggered: a.triggered,
      createdAt: a.createdAt.toISOString(),
    });

    return c.json({
      success: true,
      data: {
        active: active.map(format),
        triggered: triggered.map(format),
      },
    });
  } catch (err) {
    logger.error({ err, userId }, 'Failed to fetch alerts');
    return c.json({ success: false, error: 'Failed to fetch alerts' }, 500);
  }
});

alertsRoute.post('/', async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json();
  const parsed = createAlertSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ success: false, error: parsed.error.flatten() }, 400);
  }

  try {
    const alert = await prisma.userAlert.create({
      data: {
        userId,
        platform: parsed.data.platform,
        productUrl: parsed.data.productUrl,
        productName: parsed.data.productName,
        currentPrice: parsed.data.currentPrice,
        targetPrice: parsed.data.targetPrice,
      },
    });

    return c.json({
      success: true,
      data: {
        id: alert.id,
        platform: alert.platform,
        productUrl: alert.productUrl,
        productName: alert.productName,
        currentPrice: alert.currentPrice,
        targetPrice: alert.targetPrice,
        triggered: alert.triggered,
        createdAt: alert.createdAt.toISOString(),
      },
    }, 201);
  } catch (err) {
    logger.error({ err, userId }, 'Failed to create alert');
    return c.json({ success: false, error: 'Failed to create alert' }, 500);
  }
});

alertsRoute.delete('/:id', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');

  try {
    const alert = await prisma.userAlert.findUnique({ where: { id } });

    if (!alert) {
      return c.json({ success: false, error: 'Alert not found' }, 404);
    }

    if (alert.userId !== userId) {
      return c.json({ success: false, error: 'Forbidden' }, 403);
    }

    await prisma.userAlert.delete({ where: { id } });

    return c.json({ success: true });
  } catch (err) {
    logger.error({ err, userId, alertId: id }, 'Failed to delete alert');
    return c.json({ success: false, error: 'Failed to delete alert' }, 500);
  }
});
