import { Hono } from 'hono';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';

type Env = { Variables: { userId: string } };
export const cartsRoute = new Hono<Env>();

interface CartGroup {
  platform: string;
  items: Array<{
    id: string;
    productUrl: string;
    productName: string;
    price: number;
    image: string | null;
    quantity: number;
    addedAt: string;
  }>;
  subtotal: number;
}

cartsRoute.get('/', async (c) => {
  const userId = c.get('userId');

  try {
    const cartItems = await prisma.userCart.findMany({
      where: { userId },
      orderBy: [{ platform: 'asc' }, { addedAt: 'desc' }],
    });

    const groupMap = new Map<string, CartGroup>();

    for (const item of cartItems) {
      let group = groupMap.get(item.platform);
      if (!group) {
        group = { platform: item.platform, items: [], subtotal: 0 };
        groupMap.set(item.platform, group);
      }
      group.items.push({
        id: item.id,
        productUrl: item.productUrl,
        productName: item.productName,
        price: item.price,
        image: item.image,
        quantity: item.quantity,
        addedAt: item.addedAt.toISOString(),
      });
      group.subtotal += item.price * item.quantity;
    }

    const platforms = Array.from(groupMap.values());
    const grandTotal = platforms.reduce((sum, g) => sum + g.subtotal, 0);

    return c.json({
      success: true,
      data: {
        platforms,
        grandTotal,
        totalItems: cartItems.length,
      },
    });
  } catch (err) {
    logger.error({ err, userId }, 'Failed to fetch cart items');
    return c.json({ success: false, error: 'Failed to fetch cart items' }, 500);
  }
});

cartsRoute.delete('/:id', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');

  try {
    const cartItem = await prisma.userCart.findUnique({ where: { id } });

    if (!cartItem) {
      return c.json({ success: false, error: 'Cart item not found' }, 404);
    }

    if (cartItem.userId !== userId) {
      return c.json({ success: false, error: 'Forbidden' }, 403);
    }

    await prisma.userCart.delete({ where: { id } });

    return c.json({ success: true });
  } catch (err) {
    logger.error({ err, userId, cartItemId: id }, 'Failed to delete cart item');
    return c.json({ success: false, error: 'Failed to delete cart item' }, 500);
  }
});
