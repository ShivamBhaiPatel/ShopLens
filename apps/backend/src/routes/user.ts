import { Hono } from 'hono';
import { z } from 'zod';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';

type Env = { Variables: { userId: string } };
export const userRoute = new Hono<Env>();

const exportQuerySchema = z.object({
  format: z.enum(['json', 'csv']).default('json'),
});

const deleteAccountSchema = z.object({
  confirm: z.literal('DELETE'),
});

userRoute.get('/profile', async (c) => {
  const userId = c.get('userId');

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, createdAt: true },
    });

    if (!user) {
      return c.json({ success: false, error: 'User not found' }, 404);
    }

    const [eventsCount, cartsCount, alertsCount, budgetsCount] = await Promise.all([
      prisma.userEvent.count({ where: { userId } }),
      prisma.userCart.count({ where: { userId } }),
      prisma.userAlert.count({ where: { userId } }),
      prisma.userBudget.count({ where: { userId } }),
    ]);

    return c.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt.toISOString(),
        stats: {
          events: eventsCount,
          carts: cartsCount,
          alerts: alertsCount,
          budgets: budgetsCount,
        },
      },
    });
  } catch (err) {
    logger.error({ err, userId }, 'Failed to fetch user profile');
    return c.json({ success: false, error: 'Failed to fetch user profile' }, 500);
  }
});

userRoute.get('/export', async (c) => {
  const userId = c.get('userId');

  const parsed = exportQuerySchema.safeParse({
    format: c.req.query('format') || undefined,
  });

  if (!parsed.success) {
    return c.json({ success: false, error: parsed.error.flatten() }, 400);
  }

  const { format } = parsed.data;

  try {
    const [events, carts, alerts, budgets] = await Promise.all([
      prisma.userEvent.findMany({
        where: { userId },
        orderBy: { capturedAt: 'desc' },
      }),
      prisma.userCart.findMany({
        where: { userId },
        orderBy: { addedAt: 'desc' },
      }),
      prisma.userAlert.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.userBudget.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    if (format === 'csv') {
      const lines: string[] = [];
      lines.push('type,platform,productName,price,category,url,capturedAt');
      for (const e of events) {
        const row = [
          e.type,
          e.platform,
          `"${e.productName.replace(/"/g, '""')}"`,
          String(e.price),
          e.category ?? '',
          e.url,
          e.capturedAt.toISOString(),
        ].join(',');
        lines.push(row);
      }
      const csv = lines.join('\n');

      c.header('Content-Type', 'text/csv; charset=utf-8');
      c.header('Content-Disposition', 'attachment; filename="shoplens-export.csv"');
      return c.body(csv);
    }

    // JSON format
    const data = {
      exportedAt: new Date().toISOString(),
      events: events.map((e: { id: string; type: string; platform: string; url: string; productName: string; price: number; originalPrice: number | null; category: string | null; image: string | null; capturedAt: Date }) => ({
        id: e.id,
        type: e.type,
        platform: e.platform,
        url: e.url,
        productName: e.productName,
        price: e.price,
        originalPrice: e.originalPrice,
        category: e.category,
        image: e.image,
        capturedAt: e.capturedAt.toISOString(),
      })),
      carts: carts.map((item: { id: string; platform: string; productUrl: string; productName: string; price: number; image: string | null; quantity: number; addedAt: Date }) => ({
        id: item.id,
        platform: item.platform,
        productUrl: item.productUrl,
        productName: item.productName,
        price: item.price,
        image: item.image,
        quantity: item.quantity,
        addedAt: item.addedAt.toISOString(),
      })),
      alerts: alerts.map((a: { id: string; platform: string; productUrl: string; productName: string; currentPrice: number; targetPrice: number; triggered: boolean; createdAt: Date }) => ({
        id: a.id,
        platform: a.platform,
        productUrl: a.productUrl,
        productName: a.productName,
        currentPrice: a.currentPrice,
        targetPrice: a.targetPrice,
        triggered: a.triggered,
        createdAt: a.createdAt.toISOString(),
      })),
      budgets: budgets.map((b: { id: string; category: string | null; amount: number; month: number; year: number }) => ({
        id: b.id,
        category: b.category,
        amount: b.amount,
        month: b.month,
        year: b.year,
      })),
    };

    c.header('Content-Type', 'application/json; charset=utf-8');
    c.header('Content-Disposition', 'attachment; filename="shoplens-export.json"');
    return c.json({ success: true, data });
  } catch (err) {
    logger.error({ err, userId }, 'Failed to export user data');
    return c.json({ success: false, error: 'Failed to export user data' }, 500);
  }
});

userRoute.delete('/data', async (c) => {
  const userId = c.get('userId');

  try {
    const [events, carts, alerts, budgets] = await prisma.$transaction([
      prisma.userEvent.deleteMany({ where: { userId } }),
      prisma.userCart.deleteMany({ where: { userId } }),
      prisma.userAlert.deleteMany({ where: { userId } }),
      prisma.userBudget.deleteMany({ where: { userId } }),
    ]);

    return c.json({
      success: true,
      deleted: {
        events: events.count,
        carts: carts.count,
        alerts: alerts.count,
        budgets: budgets.count,
      },
    });
  } catch (err) {
    logger.error({ err, userId }, 'Failed to delete user data');
    return c.json({ success: false, error: 'Failed to delete user data' }, 500);
  }
});

userRoute.delete('/account', async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json();

  const parsed = deleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({
      success: false,
      error: 'Must include { confirm: "DELETE" } in request body',
    }, 400);
  }

  try {
    // Delete all data and the user in a transaction
    // Cascade delete handles related records, but we explicitly delete
    // refresh tokens to invalidate all sessions
    await prisma.$transaction([
      prisma.refreshToken.deleteMany({ where: { userId } }),
      prisma.userEvent.deleteMany({ where: { userId } }),
      prisma.userCart.deleteMany({ where: { userId } }),
      prisma.userAlert.deleteMany({ where: { userId } }),
      prisma.userBudget.deleteMany({ where: { userId } }),
      prisma.user.delete({ where: { id: userId } }),
    ]);

    return c.json({ success: true });
  } catch (err) {
    logger.error({ err, userId }, 'Failed to delete user account');
    return c.json({ success: false, error: 'Failed to delete user account' }, 500);
  }
});
