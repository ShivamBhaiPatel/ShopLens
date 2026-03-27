import { Hono } from 'hono';
import { platformSchema, suggestCouponSchema } from '@shoplens/shared';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';

export const couponsRoute = new Hono();

couponsRoute.get('/', async (c) => {
  const platform = c.req.query('platform');
  const category = c.req.query('category');

  const where: Record<string, unknown> = {
    OR: [
      { validUntil: null },
      { validUntil: { gt: new Date() } },
    ],
  };

  if (platform) {
    const parsed = platformSchema.safeParse(platform);
    if (!parsed.success) {
      return c.json({ success: false, error: 'Invalid platform' }, 400);
    }
    where['platform'] = parsed.data;
  }

  if (category) {
    where['category'] = category;
  }

  try {
    const coupons = await prisma.coupon.findMany({
      where,
      orderBy: [{ verified: 'desc' }, { usageCount: 'desc' }, { createdAt: 'desc' }],
    });

    return c.json({
      success: true,
      data: coupons.map((coupon: { id: string; platform: string; code: string; description: string; discount: string; minOrder: number | null; maxDiscount: number | null; category: string | null; validUntil: Date | null; verified: boolean; usageCount: number }) => ({
        id: coupon.id,
        platform: coupon.platform,
        code: coupon.code,
        description: coupon.description,
        discount: coupon.discount,
        minOrder: coupon.minOrder,
        maxDiscount: coupon.maxDiscount,
        category: coupon.category,
        validUntil: coupon.validUntil?.toISOString() ?? null,
        verified: coupon.verified,
        usageCount: coupon.usageCount,
      })),
    });
  } catch (err) {
    logger.error({ err }, 'Failed to fetch coupons');
    return c.json({ success: false, error: 'Failed to fetch coupons' }, 500);
  }
});

couponsRoute.post('/:id/used', async (c) => {
  const id = c.req.param('id');

  try {
    await prisma.coupon.update({
      where: { id },
      data: { usageCount: { increment: 1 } },
    });

    return c.json({ success: true });
  } catch (err) {
    const prismaError = err as { code?: string };
    if (prismaError.code === 'P2025') {
      return c.json({ success: false, error: 'Coupon not found' }, 404);
    }
    logger.error({ err, couponId: id }, 'Failed to track coupon usage');
    return c.json({ success: false, error: 'Failed to track coupon usage' }, 500);
  }
});

couponsRoute.post('/suggest', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ success: false, error: 'Invalid JSON body' }, 400);
  }

  const parsed = suggestCouponSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ success: false, error: 'Validation failed', details: parsed.error.flatten().fieldErrors }, 400);
  }

  const data = parsed.data;

  try {
    const coupon = await prisma.coupon.create({
      data: {
        platform: data.platform,
        code: data.code,
        description: data.description,
        discount: data.discount,
        verified: false,
        usageCount: 0,
      },
    });

    return c.json({ success: true, data: { id: coupon.id } }, 201);
  } catch (err) {
    logger.error({ err }, 'Failed to suggest coupon');
    return c.json({ success: false, error: 'Failed to suggest coupon' }, 500);
  }
});
