import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';

// Mock prisma before importing route
vi.mock('../lib/db', () => ({
  prisma: {
    priceSignal: {
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
    },
  },
}));

// Set integration key before importing middleware
process.env.DEALDEKHO_INTEGRATION_KEY = 'test-integration-key';

const VALID_KEY = 'test-integration-key';
const HEADERS = { 'X-Integration-Key': VALID_KEY };

// Dynamic import after mocks
const { integrationRoute } = await import('./integration');
const { prisma } = await import('../lib/db');

const app = new Hono();
app.route('/api/v1/integration', integrationRoute);

function req(path: string, headers: Record<string, string> = {}) {
  return app.request(path, { headers });
}

describe('Integration API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Authentication', () => {
    it('returns 401 without API key', async () => {
      const res = await req('/api/v1/integration/health');
      expect(res.status).toBe(401);
    });

    it('returns 401 with wrong API key', async () => {
      const res = await req('/api/v1/integration/health', { 'X-Integration-Key': 'wrong' });
      expect(res.status).toBe(401);
    });

    it('returns 200 with valid API key', async () => {
      vi.mocked(prisma.priceSignal.count).mockResolvedValue(0);
      vi.mocked(prisma.priceSignal.groupBy).mockResolvedValue([]);

      const res = await req('/api/v1/integration/health', HEADERS);
      expect(res.status).toBe(200);
    });
  });

  describe('GET /price-signals', () => {
    it('returns 400 without since parameter', async () => {
      const res = await req('/api/v1/integration/price-signals', HEADERS);
      expect(res.status).toBe(400);
    });

    it('returns signals filtered by since', async () => {
      const mockSignals = [
        {
          id: 'sig1',
          platform: 'amazon',
          platformProductId: 'B0TEST123',
          productName: 'Test Product',
          price: 129900,
          originalPrice: 149900,
          inStock: true,
          pincode: null,
          capturedAt: new Date('2026-03-27T10:00:00Z'),
        },
      ];

      vi.mocked(prisma.priceSignal.findMany).mockResolvedValue(mockSignals);

      const res = await req(
        '/api/v1/integration/price-signals?since=2026-03-27T00:00:00Z',
        HEADERS,
      );
      expect(res.status).toBe(200);

      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.signals).toHaveLength(1);
      expect(body.data.signals[0].platform).toBe('amazon');
      expect(body.data.nextCursor).toBeNull();
    });

    it('returns pagination cursor when more results exist', async () => {
      const mockSignals = Array.from({ length: 1001 }, (_, i) => ({
        id: `sig${i}`,
        platform: 'flipkart',
        platformProductId: `ITM${i}`,
        productName: `Product ${i}`,
        price: 100000 + i,
        originalPrice: null,
        inStock: true,
        pincode: null,
        capturedAt: new Date('2026-03-27T10:00:00Z'),
      }));

      vi.mocked(prisma.priceSignal.findMany).mockResolvedValue(mockSignals);

      const res = await req(
        '/api/v1/integration/price-signals?since=2026-03-27T00:00:00Z&limit=1000',
        HEADERS,
      );
      const body = await res.json();
      expect(body.data.signals).toHaveLength(1000);
      expect(body.data.nextCursor).toBe('sig999');
    });

    it('filters by platform', async () => {
      vi.mocked(prisma.priceSignal.findMany).mockResolvedValue([]);

      await req(
        '/api/v1/integration/price-signals?since=2026-03-27T00:00:00Z&platform=myntra',
        HEADERS,
      );

      expect(prisma.priceSignal.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ platform: 'myntra' }),
        }),
      );
    });

    it('rejects invalid platform', async () => {
      const res = await req(
        '/api/v1/integration/price-signals?since=2026-03-27T00:00:00Z&platform=ebay',
        HEADERS,
      );
      expect(res.status).toBe(400);
    });
  });

  describe('GET /health', () => {
    it('returns signal stats', async () => {
      vi.mocked(prisma.priceSignal.count).mockResolvedValue(42);
      vi.mocked(prisma.priceSignal.groupBy)
        .mockResolvedValueOnce([{ platformProductId: 'a' }, { platformProductId: 'b' }] as never)
        .mockResolvedValueOnce([{ platform: 'amazon' }, { platform: 'flipkart' }] as never);

      const res = await req('/api/v1/integration/health', HEADERS);
      const body = await res.json();

      expect(body.success).toBe(true);
      expect(body.data.signalsToday).toBe(42);
      expect(body.data.uniqueProducts).toBe(2);
      expect(body.data.activePlatforms).toEqual(['amazon', 'flipkart']);
    });
  });
});
