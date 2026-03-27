import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';

vi.mock('../lib/db', () => import('../lib/__mocks__/db'));

const { alertsRoute } = await import('./alerts');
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

app.route('/api/v1/alerts', alertsRoute);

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

describe('Alerts API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/v1/alerts', () => {
    it('returns active and triggered alerts', async () => {
      const mockActive = [
        {
          id: 'a1',
          platform: 'amazon',
          productUrl: 'https://amazon.in/dp/123',
          productName: 'Phone',
          currentPrice: 50000,
          targetPrice: 40000,
          triggered: false,
          createdAt: new Date('2026-03-25T10:00:00Z'),
        },
      ];
      const mockTriggered = [
        {
          id: 'a2',
          platform: 'flipkart',
          productUrl: 'https://flipkart.com/item/456',
          productName: 'Laptop',
          currentPrice: 80000,
          targetPrice: 70000,
          triggered: true,
          createdAt: new Date('2026-03-20T10:00:00Z'),
        },
      ];

      vi.mocked(prisma.userAlert.findMany)
        .mockResolvedValueOnce(mockActive as never)
        .mockResolvedValueOnce(mockTriggered as never);

      const res = await req('/api/v1/alerts');
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.active).toHaveLength(1);
      expect(body.data.triggered).toHaveLength(1);
      expect(body.data.active[0].id).toBe('a1');
      expect(body.data.triggered[0].id).toBe('a2');
    });
  });

  describe('POST /api/v1/alerts', () => {
    it('creates an alert successfully', async () => {
      const input = {
        productUrl: 'https://amazon.in/dp/123',
        productName: 'Phone',
        platform: 'amazon',
        currentPrice: 50000,
        targetPrice: 40000,
      };

      vi.mocked(prisma.userAlert.create).mockResolvedValue({
        id: 'new-alert-id',
        userId: 'test-user-id',
        ...input,
        triggered: false,
        createdAt: new Date('2026-03-27T10:00:00Z'),
      } as never);

      const res = await req('/api/v1/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });

      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.id).toBe('new-alert-id');
    });

    it('rejects when targetPrice >= currentPrice', async () => {
      const input = {
        productUrl: 'https://amazon.in/dp/123',
        productName: 'Phone',
        platform: 'amazon',
        currentPrice: 40000,
        targetPrice: 50000,
      };

      const res = await req('/api/v1/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.success).toBe(false);
    });

    it('rejects when targetPrice equals currentPrice', async () => {
      const input = {
        productUrl: 'https://amazon.in/dp/123',
        productName: 'Phone',
        platform: 'amazon',
        currentPrice: 40000,
        targetPrice: 40000,
      };

      const res = await req('/api/v1/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });

      expect(res.status).toBe(400);
    });

    it('rejects invalid platform', async () => {
      const input = {
        productUrl: 'https://ebay.com/item/123',
        productName: 'Phone',
        platform: 'ebay',
        currentPrice: 50000,
        targetPrice: 40000,
      };

      const res = await req('/api/v1/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });

      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /api/v1/alerts/:id', () => {
    it('deletes own alert', async () => {
      vi.mocked(prisma.userAlert.findUnique).mockResolvedValue({
        id: 'a1',
        userId: 'test-user-id',
        platform: 'amazon',
        productUrl: 'https://amazon.in/dp/123',
        productName: 'Phone',
        currentPrice: 50000,
        targetPrice: 40000,
        triggered: false,
        createdAt: new Date(),
      } as never);
      vi.mocked(prisma.userAlert.delete).mockResolvedValue({} as never);

      const res = await req('/api/v1/alerts/a1', { method: 'DELETE' });
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
    });

    it('returns 404 for non-existent alert', async () => {
      vi.mocked(prisma.userAlert.findUnique).mockResolvedValue(null);

      const res = await req('/api/v1/alerts/nonexistent', { method: 'DELETE' });
      expect(res.status).toBe(404);
    });

    it('returns 403 for alert owned by another user', async () => {
      vi.mocked(prisma.userAlert.findUnique).mockResolvedValue({
        id: 'a1',
        userId: 'other-user-id',
        platform: 'amazon',
        productUrl: 'https://amazon.in/dp/123',
        productName: 'Phone',
        currentPrice: 50000,
        targetPrice: 40000,
        triggered: false,
        createdAt: new Date(),
      } as never);

      const res = await req('/api/v1/alerts/a1', { method: 'DELETE' });
      expect(res.status).toBe(403);
    });
  });
});
