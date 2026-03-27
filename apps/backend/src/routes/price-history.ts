import { Hono } from 'hono';
import { z } from 'zod';
import { platformSchema } from '@shoplens/shared';
import type { PriceHistorySummary, DealScore } from '@shoplens/shared';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';

type Env = { Variables: { userId: string } };
export const priceHistoryRoute = new Hono<Env>();

const querySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
});

function formatPricePaise(paise: number): string {
  const rupees = Math.round(paise / 100);
  return '\u20B9' + rupees.toLocaleString('en-IN');
}

function computeDealScore(
  currentPrice: number,
  history: { price: number; capturedAt: Date }[],
  originalPrice: number | null,
): DealScore {
  if (history.length === 0) {
    return {
      score: 50,
      label: 'unknown',
      reasons: ['Not enough price data to determine deal quality'],
      currentPrice,
      averagePrice: currentPrice,
      lowestPrice: currentPrice,
      highestPrice: currentPrice,
      percentBelowAverage: 0,
      percentAboveLowest: 0,
    };
  }

  const prices = history.map((h) => h.price);
  const lowestPrice = Math.min(...prices);
  const highestPrice = Math.max(...prices);
  const averagePrice = Math.round(prices.reduce((s, p) => s + p, 0) / prices.length);

  // --- 90-day average component (40% weight) ---
  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const recent90 = history.filter((h) => h.capturedAt >= ninetyDaysAgo);
  const avg90 = recent90.length > 0
    ? Math.round(recent90.reduce((s, h) => s + h.price, 0) / recent90.length)
    : averagePrice;

  const pctBelowAvg90 = avg90 > 0 ? ((avg90 - currentPrice) / avg90) * 100 : 0;
  const avgScore = Math.max(0, Math.min(100, 50 + (pctBelowAvg90 / 20) * 50));

  // --- All-time low component (30% weight) ---
  const pctAboveLowest = lowestPrice > 0 ? ((currentPrice - lowestPrice) / lowestPrice) * 100 : 0;
  const lowScore = Math.max(0, Math.min(100, 100 - (pctAboveLowest / 50) * 100));

  // --- MRP/original price component (20% weight) ---
  let mrpScore = 50;
  const reasons: string[] = [];

  if (originalPrice && originalPrice > 0) {
    const discountPct = ((originalPrice - currentPrice) / originalPrice) * 100;
    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    const recentHistory = history.filter((h) => h.capturedAt >= twoWeeksAgo);
    const olderHistory = history.filter((h) => h.capturedAt < twoWeeksAgo);

    if (olderHistory.length > 0 && recentHistory.length > 0) {
      const olderAvg = Math.round(olderHistory.reduce((s, h) => s + h.price, 0) / olderHistory.length);
      const recentAvg = Math.round(recentHistory.reduce((s, h) => s + h.price, 0) / recentHistory.length);

      if (recentAvg > olderAvg * 1.1 && currentPrice < recentAvg) {
        mrpScore = 20;
        reasons.push('Price was raised recently before this discount -- potentially inflated');
      } else if (discountPct > 5) {
        mrpScore = Math.min(100, 50 + discountPct);
      }
    } else if (discountPct > 5) {
      mrpScore = Math.min(100, 50 + discountPct);
    }
  }

  // --- Price stability component (10% weight) ---
  let stabilityScore = 50;
  if (prices.length >= 7) {
    const mean = averagePrice;
    const variance = prices.reduce((s, p) => s + Math.pow(p - mean, 2), 0) / prices.length;
    const stdDev = Math.sqrt(variance);
    const coeffOfVariation = mean > 0 ? (stdDev / mean) * 100 : 0;

    if (coeffOfVariation < 3) {
      stabilityScore = 90;
      reasons.push('Price has been stable -- reliable pricing');
    } else if (coeffOfVariation < 8) {
      stabilityScore = 60;
    } else {
      stabilityScore = 20;
      reasons.push('Price is volatile -- frequent fluctuations detected');
    }
  }

  const totalScore = Math.round(
    avgScore * 0.4 +
    lowScore * 0.3 +
    mrpScore * 0.2 +
    stabilityScore * 0.1,
  );

  const score = Math.max(0, Math.min(100, totalScore));

  const percentBelowAverage = avg90 > 0 ? Math.round(((avg90 - currentPrice) / avg90) * 100) : 0;
  const percentAboveLowestRounded = lowestPrice > 0 ? Math.round(((currentPrice - lowestPrice) / lowestPrice) * 100) : 0;

  if (percentBelowAverage > 0) {
    reasons.unshift(`${percentBelowAverage}% below 90-day average -- genuine discount`);
  } else if (percentBelowAverage < 0) {
    reasons.unshift(`${Math.abs(percentBelowAverage)}% above 90-day average`);
  }

  if (currentPrice === lowestPrice) {
    reasons.splice(1, 0, 'At all-time lowest price');
  } else {
    const diff = currentPrice - lowestPrice;
    reasons.splice(1, 0, `Only ${formatPricePaise(diff)} above all-time low`);
  }

  let label: DealScore['label'];
  if (score >= 80) label = 'great';
  else if (score >= 60) label = 'good';
  else if (score >= 40) label = 'average';
  else label = 'overpriced';

  return {
    score,
    label,
    reasons: reasons.slice(0, 4),
    currentPrice,
    averagePrice: avg90,
    lowestPrice,
    highestPrice,
    percentBelowAverage,
    percentAboveLowest: percentAboveLowestRounded,
  };
}

// GET /:platform/:productId -- price history summary
priceHistoryRoute.get('/:platform/:productId', async (c) => {
  const platform = c.req.param('platform');
  const productId = c.req.param('productId');

  const platformParsed = platformSchema.safeParse(platform);
  if (!platformParsed.success) {
    return c.json({ success: false, error: 'Invalid platform' }, 400);
  }

  if (!productId || productId.length === 0) {
    return c.json({ success: false, error: 'Missing productId' }, 400);
  }

  const queryParsed = querySchema.safeParse({ days: c.req.query('days') ?? 30 });
  const days = queryParsed.success ? queryParsed.data.days : 30;

  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  try {
    const records = await prisma.priceHistory.findMany({
      where: {
        platform: platformParsed.data,
        platformProductId: productId,
        capturedAt: { gte: since },
      },
      orderBy: { capturedAt: 'asc' },
      select: { price: true, capturedAt: true },
    });

    if (records.length === 0) {
      const empty: PriceHistorySummary = {
        history: [],
        lowest: 0,
        highest: 0,
        average: 0,
        current: 0,
        lowestDate: new Date().toISOString(),
        highestDate: new Date().toISOString(),
      };
      return c.json({ success: true, data: empty });
    }

    type PriceRecord = { price: number; capturedAt: Date };
    const prices = records.map((r: PriceRecord) => r.price);
    const lowest = Math.min(...prices);
    const highest = Math.max(...prices);
    const average = Math.round(prices.reduce((sum: number, p: number) => sum + p, 0) / prices.length);
    const current = prices[prices.length - 1];
    const lowestRecord = records.find((r: PriceRecord) => r.price === lowest);
    const highestRecord = records.find((r: PriceRecord) => r.price === highest);

    const summary: PriceHistorySummary = {
      history: records.map((r: PriceRecord) => ({
        price: r.price,
        capturedAt: r.capturedAt.toISOString(),
      })),
      lowest,
      highest,
      average,
      current,
      lowestDate: lowestRecord ? lowestRecord.capturedAt.toISOString() : records[0].capturedAt.toISOString(),
      highestDate: highestRecord ? highestRecord.capturedAt.toISOString() : records[0].capturedAt.toISOString(),
    };

    return c.json({ success: true, data: summary });
  } catch (err) {
    logger.error({ err, platform, productId }, 'Failed to fetch price history');
    return c.json({ success: false, error: 'Failed to fetch price history' }, 500);
  }
});

// GET /:platform/:productId/deal-score -- computed deal score
priceHistoryRoute.get('/:platform/:productId/deal-score', async (c) => {
  const platform = c.req.param('platform');
  const productId = c.req.param('productId');

  const platformParsed = platformSchema.safeParse(platform);
  if (!platformParsed.success) {
    return c.json({ success: false, error: 'Invalid platform' }, 400);
  }

  if (!productId || productId.length === 0) {
    return c.json({ success: false, error: 'Missing productId' }, 400);
  }

  try {
    // Fetch all history for deal score computation (up to 365 days)
    const since = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);

    const records = await prisma.priceHistory.findMany({
      where: {
        platform: platformParsed.data,
        platformProductId: productId,
        capturedAt: { gte: since },
      },
      orderBy: { capturedAt: 'asc' },
      select: { price: true, capturedAt: true },
    });

    // Get latest PriceSignal for originalPrice (MRP)
    const latestSignal = await prisma.priceSignal.findFirst({
      where: {
        platform: platformParsed.data,
        platformProductId: productId,
      },
      orderBy: { capturedAt: 'desc' },
      select: { price: true, originalPrice: true },
    });

    const currentPrice = latestSignal?.price ?? (records.length > 0 ? records[records.length - 1].price : 0);

    if (currentPrice === 0 && records.length === 0) {
      const unknown: DealScore = {
        score: 50,
        label: 'unknown',
        reasons: ['No price data available for this product'],
        currentPrice: 0,
        averagePrice: 0,
        lowestPrice: 0,
        highestPrice: 0,
        percentBelowAverage: 0,
        percentAboveLowest: 0,
      };
      return c.json({ success: true, data: unknown });
    }

    const dealScore = computeDealScore(
      currentPrice,
      records,
      latestSignal?.originalPrice ?? null,
    );

    return c.json({ success: true, data: dealScore });
  } catch (err) {
    logger.error({ err, platform, productId }, 'Failed to compute deal score');
    return c.json({ success: false, error: 'Failed to compute deal score' }, 500);
  }
});
