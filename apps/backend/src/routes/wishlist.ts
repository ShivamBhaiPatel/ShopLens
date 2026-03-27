import { Hono } from 'hono';
import { platformSchema, createWishlistItemSchema, updateWishlistTagsSchema } from '@shoplens/shared';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';

type Env = { Variables: { userId: string } };
export const wishlistRoute = new Hono<Env>();

wishlistRoute.get('/', async (c) => {
  const userId = c.get('userId');
  const tag = c.req.query('tag');

  try {
    const items = await prisma.wishlist.findMany({
      where: {
        userId,
        ...(tag ? { tags: { has: tag } } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    return c.json({
      success: true,
      data: items.map((item: { id: string; platform: string; platformProductId: string; productName: string; productUrl: string; image: string | null; priceWhenAdded: number; currentPrice: number | null; category: string | null; tags: string[]; createdAt: Date; updatedAt: Date }) => ({
        id: item.id,
        platform: item.platform,
        platformProductId: item.platformProductId,
        productName: item.productName,
        productUrl: item.productUrl,
        image: item.image,
        priceWhenAdded: item.priceWhenAdded,
        currentPrice: item.currentPrice,
        category: item.category,
        tags: item.tags,
        createdAt: item.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    logger.error({ err, userId }, 'Failed to fetch wishlist');
    return c.json({ success: false, error: 'Failed to fetch wishlist' }, 500);
  }
});

wishlistRoute.post('/', async (c) => {
  const userId = c.get('userId');

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ success: false, error: 'Invalid JSON body' }, 400);
  }

  const parsed = createWishlistItemSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ success: false, error: 'Validation failed', details: parsed.error.flatten().fieldErrors }, 400);
  }

  const data = parsed.data;

  try {
    const item = await prisma.wishlist.upsert({
      where: {
        userId_platform_platformProductId: {
          userId,
          platform: data.platform,
          platformProductId: data.platformProductId,
        },
      },
      update: {
        productName: data.productName,
        productUrl: data.productUrl,
        image: data.image ?? null,
        priceWhenAdded: data.priceWhenAdded,
        category: data.category ?? null,
        tags: data.tags,
      },
      create: {
        userId,
        platform: data.platform,
        platformProductId: data.platformProductId,
        productName: data.productName,
        productUrl: data.productUrl,
        image: data.image ?? null,
        priceWhenAdded: data.priceWhenAdded,
        category: data.category ?? null,
        tags: data.tags,
      },
    });

    return c.json({
      success: true,
      data: {
        id: item.id,
        platform: item.platform,
        platformProductId: item.platformProductId,
        productName: item.productName,
        productUrl: item.productUrl,
        image: item.image,
        priceWhenAdded: item.priceWhenAdded,
        currentPrice: item.currentPrice,
        category: item.category,
        tags: item.tags,
        createdAt: item.createdAt.toISOString(),
      },
    }, 201);
  } catch (err) {
    logger.error({ err, userId }, 'Failed to add to wishlist');
    return c.json({ success: false, error: 'Failed to add to wishlist' }, 500);
  }
});

wishlistRoute.delete('/:id', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');

  try {
    const item = await prisma.wishlist.findUnique({ where: { id } });

    if (!item) {
      return c.json({ success: false, error: 'Wishlist item not found' }, 404);
    }

    if (item.userId !== userId) {
      return c.json({ success: false, error: 'Forbidden' }, 403);
    }

    await prisma.wishlist.delete({ where: { id } });

    return c.json({ success: true });
  } catch (err) {
    logger.error({ err, userId, wishlistId: id }, 'Failed to remove from wishlist');
    return c.json({ success: false, error: 'Failed to remove from wishlist' }, 500);
  }
});

wishlistRoute.get('/check', async (c) => {
  const userId = c.get('userId');
  const platform = c.req.query('platform');
  const productId = c.req.query('productId');

  if (!platform || !productId) {
    return c.json({ success: false, error: 'Missing platform or productId query params' }, 400);
  }

  const platformParsed = platformSchema.safeParse(platform);
  if (!platformParsed.success) {
    return c.json({ success: false, error: 'Invalid platform' }, 400);
  }

  try {
    const item = await prisma.wishlist.findUnique({
      where: {
        userId_platform_platformProductId: {
          userId,
          platform: platformParsed.data,
          platformProductId: productId,
        },
      },
    });

    return c.json({
      success: true,
      data: { inWishlist: !!item, wishlistId: item?.id ?? null },
    });
  } catch (err) {
    logger.error({ err, userId, platform, productId }, 'Failed to check wishlist');
    return c.json({ success: false, error: 'Failed to check wishlist' }, 500);
  }
});

wishlistRoute.patch('/:id/tags', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ success: false, error: 'Invalid JSON body' }, 400);
  }

  const parsed = updateWishlistTagsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ success: false, error: 'Validation failed', details: parsed.error.flatten().fieldErrors }, 400);
  }

  try {
    const item = await prisma.wishlist.findUnique({ where: { id } });

    if (!item) {
      return c.json({ success: false, error: 'Wishlist item not found' }, 404);
    }

    if (item.userId !== userId) {
      return c.json({ success: false, error: 'Forbidden' }, 403);
    }

    const updated = await prisma.wishlist.update({
      where: { id },
      data: { tags: parsed.data.tags },
    });

    return c.json({
      success: true,
      data: { id: updated.id, tags: updated.tags },
    });
  } catch (err) {
    logger.error({ err, userId, wishlistId: id }, 'Failed to update wishlist tags');
    return c.json({ success: false, error: 'Failed to update tags' }, 500);
  }
});
