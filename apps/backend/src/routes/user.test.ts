import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';

vi.mock('../lib/db', () => import('../lib/__mocks__/db'));

const { userRoute } = await import('./user');
const { prisma } = await import('../lib/db');

type AppEnv = { Variables: { userId: string } };
const app = new Hono<AppEnv>();

app.use('*', async (c, next) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader) {
    return c.json({ success: false, error: 'Unauthorized' }, 401);
  }
  c.set('userId', 'test-user-id');
  return next();
});

app.route('/api/v1/user', userRoute);

const AUTH_HEADERS = { Authorization: 'Bearer test-token' };

function req(
  path: string,
  init: RequestInit & { headers?: Record<string, string> } = {},
) {
  return app.request(path, {
    ...init,
    headers: { ...AUTH_HEADERS, ...init.headers },
  });
}

describe('User API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/v1/user/profile', () => {
    it('returns user profile with stats', async () => {
      vi.mocked(prisma.user.findUnique).mockResolvedValue({
        id: 'test-user-id',
        email: 'test@example.com',
        name: 'Test User',
        createdAt: new Date('2026-01-01T00:00:00Z'),
      } as never);
      vi.mocked(prisma.userEvent.count).mockResolvedValue(42);
      vi.mocked(prisma.userCart.count).mockResolvedValue(3);
      vi.mocked(prisma.userAlert.count).mockResolvedValue(5);
      vi.mocked(prisma.userBudget.count).mockResolvedValue(2);

      const res = await req('/api/v1/user/profile');
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.email).toBe('test@example.com');
      expect(body.data.name).toBe('Test User');
      expect(body.data.stats).toEqual({
        events: 42,
        carts: 3,
        alerts: 5,
        budgets: 2,
      });
    });

    it('returns 404 for missing user', async () => {
      vi.mocked(prisma.user.findUnique).mockResolvedValue(null);

      const res = await req('/api/v1/user/profile');
      expect(res.status).toBe(404);
    });
  });

  describe('GET /api/v1/user/export', () => {
    it('exports data as JSON', async () => {
      vi.mocked(prisma.userEvent.findMany).mockResolvedValue([
        {
          id: 'e1',
          type: 'product_view',
          platform: 'amazon',
          url: 'https://amazon.in/dp/123',
          productName: 'Phone',
          price: 50000,
          originalPrice: 60000,
          category: 'Electronics',
          image: null,
          capturedAt: new Date('2026-03-27T10:00:00Z'),
        },
      ] as never);
      vi.mocked(prisma.userCart.findMany).mockResolvedValue([] as never);
      vi.mocked(prisma.userAlert.findMany).mockResolvedValue([] as never);
      vi.mocked(prisma.userBudget.findMany).mockResolvedValue([] as never);

      const res = await req('/api/v1/user/export?format=json');
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.events).toHaveLength(1);
      expect(body.data.events[0].productName).toBe('Phone');
      expect(body.data.carts).toHaveLength(0);
      expect(body.data.alerts).toHaveLength(0);
      expect(body.data.budgets).toHaveLength(0);
      expect(res.headers.get('Content-Disposition')).toContain('shoplens-export.json');
    });

    it('exports data as CSV', async () => {
      vi.mocked(prisma.userEvent.findMany).mockResolvedValue([
        {
          id: 'e1',
          type: 'purchase',
          platform: 'flipkart',
          url: 'https://flipkart.com/item/456',
          productName: 'Laptop',
          price: 80000,
          originalPrice: null,
          category: 'Electronics',
          image: null,
          capturedAt: new Date('2026-03-27T10:00:00Z'),
        },
      ] as never);
      vi.mocked(prisma.userCart.findMany).mockResolvedValue([] as never);
      vi.mocked(prisma.userAlert.findMany).mockResolvedValue([] as never);
      vi.mocked(prisma.userBudget.findMany).mockResolvedValue([] as never);

      const res = await req('/api/v1/user/export?format=csv');
      expect(res.status).toBe(200);
      expect(res.headers.get('Content-Type')).toContain('text/csv');
      expect(res.headers.get('Content-Disposition')).toContain('shoplens-export.csv');

      const text = await res.text();
      expect(text).toContain('type,platform,productName');
      expect(text).toContain('purchase,flipkart');
    });
  });

  describe('DELETE /api/v1/user/data', () => {
    it('deletes all user data and returns counts', async () => {
      vi.mocked(prisma.$transaction).mockResolvedValue([
        { count: 10 },
        { count: 3 },
        { count: 5 },
        { count: 2 },
      ] as never);

      const res = await req('/api/v1/user/data', { method: 'DELETE' });
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.deleted).toEqual({
        events: 10,
        carts: 3,
        alerts: 5,
        budgets: 2,
      });
    });
  });

  describe('DELETE /api/v1/user/account', () => {
    it('deletes account with confirmation', async () => {
      vi.mocked(prisma.$transaction).mockResolvedValue([] as never);

      const res = await req('/api/v1/user/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'DELETE' }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
    });

    it('rejects without confirmation', async () => {
      const res = await req('/api/v1/user/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'nope' }),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.success).toBe(false);
    });

    it('rejects without body', async () => {
      const res = await req('/api/v1/user/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      expect(res.status).toBe(400);
    });
  });
});
