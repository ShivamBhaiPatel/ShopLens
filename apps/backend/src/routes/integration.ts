import { Hono } from 'hono';
import { z } from 'zod';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';
import { integrationAuthMiddleware } from '../middleware/integration-auth';
import type { PriceSignal, ApiResponse, Platform } from '@shoplens/shared';
import { platformSchema } from '@shoplens/shared';

const integration = new Hono();

// All integration routes require API key auth
integration.use('*', integrationAuthMiddleware);

// Rate limit: 10 req/min per integration key (separate from global)
const integrationRateStore = new Map<string, { count: number; resetAt: number }>();
const INTEGRATION_WINDOW_MS = 60_000;
const INTEGRATION_MAX_REQUESTS = 10;

integration.use('*', async (c, next) => {
  const key = c.req.header('X-Integration-Key') ?? 'unknown';
  const now = Date.now();

  let entry = integrationRateStore.get(key);
  if (!entry || now > entry.resetAt) {
    entry = { count: 0, resetAt: now + INTEGRATION_WINDOW_MS };
    integrationRateStore.set(key, entry);
  }

  entry.count++;

  if (entry.count > INTEGRATION_MAX_REQUESTS) {
    return c.json({ success: false, error: 'Rate limit exceeded (10 req/min)' }, 429);
  }

  return next();
});

// Periodic cleanup
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of integrationRateStore) {
    if (now > entry.resetAt) {
      integrationRateStore.delete(key);
    }
  }
}, INTEGRATION_WINDOW_MS);

const priceSignalsQuerySchema = z.object({
  since: z.string().datetime({ message: 'since must be a valid ISO timestamp' }),
  platform: platformSchema.optional(),
  limit: z.coerce.number().int().min(1).max(5000).default(1000),
  cursor: z.string().optional(),
});

/**
 * GET /price-signals
 * Returns anonymized price signals captured after `since`.
 */
integration.get('/price-signals', async (c) => {
  const parsed = priceSignalsQuerySchema.safeParse({
    since: c.req.query('since'),
    platform: c.req.query('platform') || undefined,
    limit: c.req.query('limit') ?? '1000',
    cursor: c.req.query('cursor') || undefined,
  });

  if (!parsed.success) {
    return c.json(
      { success: false, error: parsed.error.issues.map((i) => i.message).join('; ') },
      400,
    );
  }

  const { since, platform, limit, cursor } = parsed.data;

  try {
    const where: Record<string, unknown> = {
      capturedAt: { gt: new Date(since) },
    };

    if (platform) {
      where.platform = platform;
    }

    if (cursor) {
      where.id = { gt: cursor };
    }

    const records = await prisma.priceSignal.findMany({
      where,
      orderBy: { id: 'asc' },
      take: limit + 1,
      select: {
        id: true,
        platform: true,
        platformProductId: true,
        productName: true,
        price: true,
        originalPrice: true,
        inStock: true,
        pincode: true,
        capturedAt: true,
      },
    });

    const hasMore = records.length > limit;
    const results = hasMore ? records.slice(0, limit) : records;
    const nextCursor = hasMore ? results[results.length - 1].id : null;

    const signals: PriceSignal[] = results.map((r: { platform: string; platformProductId: string; productName: string; price: number; originalPrice: number | null; inStock: boolean | null; pincode: string | null; capturedAt: Date; id: string }) => ({
      platform: r.platform as Platform,
      platformProductId: r.platformProductId,
      productName: r.productName,
      price: r.price,
      originalPrice: r.originalPrice ?? undefined,
      inStock: r.inStock ?? undefined,
      pincode: r.pincode ?? undefined,
      capturedAt: r.capturedAt.toISOString(),
    }));

    const response: ApiResponse<{ signals: PriceSignal[]; nextCursor: string | null }> = {
      success: true,
      data: { signals, nextCursor },
    };

    return c.json(response);
  } catch (err) {
    logger.error({ err }, 'Failed to fetch price signals for integration');
    return c.json({ success: false, error: 'Internal server error' }, 500);
  }
});

/**
 * GET /health
 * Returns signal stats: total signals today, unique products, platforms active.
 */
integration.get('/health', async (c) => {
  try {
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);

    const [totalToday, uniqueProducts, activePlatforms] = await Promise.all([
      prisma.priceSignal.count({
        where: { capturedAt: { gte: todayStart } },
      }),
      prisma.priceSignal.groupBy({
        by: ['platformProductId'],
        where: { capturedAt: { gte: todayStart } },
      }).then((r: Array<{ platformProductId: string }>) => r.length),
      prisma.priceSignal.groupBy({
        by: ['platform'],
        where: { capturedAt: { gte: todayStart } },
      }).then((r: Array<{ platform: string }>) => r.map((p: { platform: string }) => p.platform)),
    ]);

    return c.json({
      success: true,
      data: {
        signalsToday: totalToday,
        uniqueProducts,
        activePlatforms,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    logger.error({ err }, 'Failed to fetch integration health');
    return c.json({ success: false, error: 'Internal server error' }, 500);
  }
});

export { integration as integrationRoute };
