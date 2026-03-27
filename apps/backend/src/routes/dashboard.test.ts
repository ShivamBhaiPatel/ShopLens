import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';

vi.mock('../lib/db', () => import('../lib/__mocks__/db'));

const { dashboardRoute } = await import('./dashboard');
const { prisma } = await import('../lib/db');

type AppEnv = { Variables: { userId: string } };
const app = new Hono<AppEnv>();

// Simulate auth middleware setting userId
app.use('*', async (c, next) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader) {
    return c.json({ success: false, error: 'Unauthorized' }, 401);
  }
  c.set('userId', 'test-user-id');
  return next();
});

app.route('/api/v1/dashboard', dashboardRoute);

const AUTH_HEADERS = { Authorization: 'Bearer test-token' };

function req(path: string, headers: Record<string, string> = {}) {
  return app.request(path, { headers });
}

describe('Dashboard API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/v1/dashboard', () => {
    it('returns 401 without auth', async () => {
      const res = await req('/api/v1/dashboard');
      expect(res.status).toBe(401);
    });

    it('returns correct stats shape', async () => {
      vi.mocked(prisma.userEvent.count)
        .mockResolvedValueOnce(5)   // totalEventsToday
        .mockResolvedValueOnce(20); // totalEventsWeek
      vi.mocked(prisma.userEvent.groupBy).mockResolvedValue([
        { platform: 'amazon' },
        { platform: 'flipkart' },
      ] as never);
      vi.mocked(prisma.userAlert.count).mockResolvedValue(3);
      vi.mocked(prisma.userCart.count).mockResolvedValue(7);
      vi.mocked(prisma.userEvent.findMany).mockResolvedValue([
        {
          id: 'evt1',
          type: 'product_view',
          platform: 'amazon',
          productName: 'Test Product',
          price: 129900,
          image: 'https://example.com/img.jpg',
          capturedAt: new Date('2026-03-27T10:00:00Z'),
        },
      ] as never);

      const res = await req('/api/v1/dashboard', AUTH_HEADERS);
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.stats).toEqual({
        totalEventsToday: 5,
        totalEventsWeek: 20,
        platformsActive: ['amazon', 'flipkart'],
        alertsActive: 3,
        cartItemsTotal: 7,
      });
      expect(body.data.recentActivity).toHaveLength(1);
      expect(body.data.recentActivity[0]).toEqual({
        id: 'evt1',
        type: 'product_view',
        platform: 'amazon',
        productName: 'Test Product',
        price: 129900,
        image: 'https://example.com/img.jpg',
        timestamp: '2026-03-27T10:00:00.000Z',
      });
    });
  });

  describe('GET /api/v1/dashboard/analytics', () => {
    it('returns analytics with default period', async () => {
      vi.mocked(prisma.userEvent.findMany)
        .mockResolvedValueOnce([
          { price: 50000, capturedAt: new Date('2026-03-15T10:00:00Z') },
          { price: 30000, capturedAt: new Date('2026-03-20T10:00:00Z') },
        ] as never) // purchaseEvents
        .mockResolvedValueOnce([] as never); // allEvents
      vi.mocked(prisma.userEvent.groupBy)
        .mockResolvedValueOnce([
          { platform: 'amazon', _sum: { price: 80000 } },
        ] as never) // spendingByPlatform
        .mockResolvedValueOnce([
          { category: 'Electronics', _sum: { price: 80000 } },
        ] as never) // spendingByCategory
        .mockResolvedValueOnce([
          { productName: 'Phone', platform: 'amazon', _count: { id: 5 }, _max: { price: 50000 } },
        ] as never); // topProducts

      const res = await req('/api/v1/dashboard/analytics', AUTH_HEADERS);
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.totalSpent).toBe(80000);
      expect(body.data.spendingByPlatform).toEqual([{ platform: 'amazon', total: 80000 }]);
      expect(body.data.spendingByCategory).toEqual([{ category: 'Electronics', total: 80000 }]);
      expect(body.data.spendingTrend).toEqual([{ month: '2026-03', total: 80000 }]);
      expect(body.data.topProducts).toEqual([{ name: 'Phone', price: 50000, platform: 'amazon' }]);
    });

    it('accepts period=year', async () => {
      vi.mocked(prisma.userEvent.findMany).mockResolvedValue([] as never);
      vi.mocked(prisma.userEvent.groupBy).mockResolvedValue([] as never);

      const res = await req('/api/v1/dashboard/analytics?period=year', AUTH_HEADERS);
      expect(res.status).toBe(200);
    });

    it('rejects invalid period', async () => {
      const res = await req('/api/v1/dashboard/analytics?period=decade', AUTH_HEADERS);
      expect(res.status).toBe(400);
    });
  });
});
