import { Hono } from 'hono';
import { z } from 'zod';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';

type Env = { Variables: { userId: string } };
export const budgetsRoute = new Hono<Env>();

const createBudgetSchema = z.object({
  category: z.string().min(1).optional(),
  amount: z.number().int().min(1),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
});

budgetsRoute.get('/', async (c) => {
  const userId = c.get('userId');

  try {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const budgets = await prisma.userBudget.findMany({
      where: { userId, month: currentMonth, year: currentYear },
      orderBy: { createdAt: 'desc' },
    });

    // Calculate spent amounts from purchase events for the current month
    const monthStart = new Date(currentYear, currentMonth - 1, 1);
    const monthEnd = new Date(currentYear, currentMonth, 1);

    const spentByCategory = await prisma.userEvent.groupBy({
      by: ['category'],
      where: {
        userId,
        type: 'purchase',
        capturedAt: { gte: monthStart, lt: monthEnd },
      },
      _sum: { price: true },
    });

    const spentMap = new Map<string, number>();
    for (const row of spentByCategory) {
      const key = row.category ?? '';
      spentMap.set(key, row._sum.price ?? 0);
    }

    // Also get total spent (for budgets without category)
    const totalSpentResult = await prisma.userEvent.aggregate({
      where: {
        userId,
        type: 'purchase',
        capturedAt: { gte: monthStart, lt: monthEnd },
      },
      _sum: { price: true },
    });
    const totalSpent = totalSpentResult._sum.price ?? 0;

    const data = budgets.map((b: { id: string; category: string | null; amount: number; month: number; year: number }) => ({
      id: b.id,
      category: b.category,
      amount: b.amount,
      month: b.month,
      year: b.year,
      spent: b.category ? (spentMap.get(b.category) ?? 0) : totalSpent,
    }));

    return c.json({ success: true, data });
  } catch (err) {
    logger.error({ err, userId }, 'Failed to fetch budgets');
    return c.json({ success: false, error: 'Failed to fetch budgets' }, 500);
  }
});

budgetsRoute.post('/', async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json();

  const parsed = createBudgetSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ success: false, error: parsed.error.flatten() }, 400);
  }

  const { category, amount, month, year } = parsed.data;

  try {
    // Upsert: unique on userId + category + month + year
    // category can be null for an overall budget
    const budget = await prisma.userBudget.upsert({
      where: {
        userId_category_month_year: {
          userId,
          category: category ?? null,
          month,
          year,
        },
      },
      create: {
        userId,
        category: category ?? null,
        amount,
        month,
        year,
      },
      update: {
        amount,
      },
    });

    return c.json({
      success: true,
      data: {
        id: budget.id,
        category: budget.category,
        amount: budget.amount,
        month: budget.month,
        year: budget.year,
      },
    }, 201);
  } catch (err) {
    logger.error({ err, userId }, 'Failed to create/update budget');
    return c.json({ success: false, error: 'Failed to create/update budget' }, 500);
  }
});

budgetsRoute.delete('/:id', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');

  try {
    const budget = await prisma.userBudget.findUnique({ where: { id } });

    if (!budget) {
      return c.json({ success: false, error: 'Budget not found' }, 404);
    }

    if (budget.userId !== userId) {
      return c.json({ success: false, error: 'Forbidden' }, 403);
    }

    await prisma.userBudget.delete({ where: { id } });

    return c.json({ success: true });
  } catch (err) {
    logger.error({ err, userId, budgetId: id }, 'Failed to delete budget');
    return c.json({ success: false, error: 'Failed to delete budget' }, 500);
  }
});
