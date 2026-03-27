import { Hono } from 'hono';
import { z } from 'zod';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';

type Env = { Variables: { userId: string } };
export const dashboardRoute = new Hono<Env>();

const analyticsQuerySchema = z.object({
  period: z.enum(['month', '3months', '6months', 'year']).default('month'),
});

function getPeriodStartDate(period: string): Date {
  const now = new Date();
  switch (period) {
    case 'month':
      return new Date(now.getFullYear(), now.getMonth(), 1);
    case '3months':
      return new Date(now.getFullYear(), now.getMonth() - 2, 1);
    case '6months':
      return new Date(now.getFullYear(), now.getMonth() - 5, 1);
    case 'year':
      return new Date(now.getFullYear() - 1, now.getMonth() + 1, 1);
    default:
      return new Date(now.getFullYear(), now.getMonth(), 1);
  }
}

dashboardRoute.get('/', async (c) => {
  const userId = c.get('userId');

  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - 7);

    const [
      totalEventsToday,
      totalEventsWeek,
      platformsActiveRaw,
      alertsActive,
      cartItemsTotal,
      recentActivity,
    ] = await Promise.all([
      prisma.userEvent.count({
        where: { userId, capturedAt: { gte: todayStart } },
      }),
      prisma.userEvent.count({
        where: { userId, capturedAt: { gte: weekStart } },
      }),
      prisma.userEvent.groupBy({
        by: ['platform'],
        where: { userId },
      }),
      prisma.userAlert.count({
        where: { userId, triggered: false },
      }),
      prisma.userCart.count({
        where: { userId },
      }),
      prisma.userEvent.findMany({
        where: { userId },
        orderBy: { capturedAt: 'desc' },
        take: 50,
        select: {
          id: true,
          type: true,
          platform: true,
          productName: true,
          price: true,
          image: true,
          capturedAt: true,
        },
      }),
    ]);

    const platformsActive = platformsActiveRaw.map(
      (p: { platform: string }) => p.platform,
    );

    return c.json({
      success: true,
      data: {
        stats: {
          totalEventsToday,
          totalEventsWeek,
          platformsActive,
          alertsActive,
          cartItemsTotal,
        },
        recentActivity: recentActivity.map((e: { id: string; type: string; platform: string; productName: string; price: number; image: string | null; capturedAt: Date }) => ({
          id: e.id,
          type: e.type,
          platform: e.platform,
          productName: e.productName,
          price: e.price,
          image: e.image ?? undefined,
          timestamp: e.capturedAt.toISOString(),
        })),
      },
    });
  } catch (err) {
    logger.error({ err, userId }, 'Failed to fetch dashboard data');
    return c.json({ success: false, error: 'Failed to fetch dashboard data' }, 500);
  }
});

dashboardRoute.get('/analytics', async (c) => {
  const userId = c.get('userId');

  const parsed = analyticsQuerySchema.safeParse({
    period: c.req.query('period') || undefined,
  });

  if (!parsed.success) {
    return c.json({ success: false, error: parsed.error.flatten() }, 400);
  }

  const { period } = parsed.data;
  const periodStart = getPeriodStartDate(period);

  try {
    const [purchaseEvents, spendingByPlatformRaw, spendingByCategoryRaw] =
      await Promise.all([
        prisma.userEvent.findMany({
          where: { userId, type: 'purchase', capturedAt: { gte: periodStart } },
          select: { price: true, capturedAt: true },
        }),
        prisma.userEvent.groupBy({
          by: ['platform'],
          where: { userId, type: 'purchase', capturedAt: { gte: periodStart } },
          _sum: { price: true },
        }),
        prisma.userEvent.groupBy({
          by: ['category'],
          where: {
            userId,
            type: 'purchase',
            capturedAt: { gte: periodStart },
            category: { not: null },
          },
          _sum: { price: true },
        }),
      ]);

    const totalSpent = purchaseEvents.reduce((sum: number, e: { price: number }) => sum + e.price, 0);

    const spendingByPlatform = spendingByPlatformRaw.map(
      (r: { platform: string; _sum: { price: number | null } }) => ({
        platform: r.platform,
        total: r._sum.price ?? 0,
      }),
    );

    const spendingByCategory = spendingByCategoryRaw.map(
      (r: { category: string | null; _sum: { price: number | null } }) => ({
        category: r.category ?? 'uncategorized',
        total: r._sum.price ?? 0,
      }),
    );

    // Build spending trend by month
    const trendMap = new Map<string, number>();
    for (const event of purchaseEvents) {
      const d = event.capturedAt;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      trendMap.set(key, (trendMap.get(key) ?? 0) + event.price);
    }
    const spendingTrend = Array.from(trendMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, total]) => ({ month, total }));

    // Fetch top viewed products
    const topProductsRaw = await prisma.userEvent.groupBy({
      by: ['productName', 'platform'],
      where: { userId, type: 'product_view', capturedAt: { gte: periodStart } },
      _count: { id: true },
      _max: { price: true },
      orderBy: { _count: { id: 'desc' } },
      take: 10,
    });

    const topProducts = topProductsRaw.map(
      (r: { productName: string; platform: string; _max: { price: number | null } }) => ({
        name: r.productName,
        price: r._max.price ?? 0,
        platform: r.platform,
      }),
    );

    return c.json({
      success: true,
      data: {
        totalSpent,
        spendingByPlatform,
        spendingByCategory,
        spendingTrend,
        topProducts,
      },
    });
  } catch (err) {
    logger.error({ err, userId }, 'Failed to fetch analytics data');
    return c.json({ success: false, error: 'Failed to fetch analytics data' }, 500);
  }
});
