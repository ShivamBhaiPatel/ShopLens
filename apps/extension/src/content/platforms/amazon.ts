import { defineContentScript } from 'wxt/sandbox';
import type { ProductData, ProductEvent } from '@shoplens/shared';
import { PRODUCT_URL_PATTERNS, PRICE_BOUNDS } from '@shoplens/shared';
import { BaseExtractor, type ExtractorResult } from './base';
import { reportExtractionFailure } from '../../lib/telemetry';

const ASIN_REGEX = /\/(?:dp|gp\/product)\/([A-Z0-9]{10})/;

/**
 * Parse an Indian-format price string to paise.
 * Handles: "₹24,990", "24,990.00", "₹1,24,990", "24990"
 */
export function parsePricePaise(raw: string): number | null {
  const cleaned = raw.replace(/[₹\s,]/g, '');
  if (!cleaned) return null;

  const value = parseFloat(cleaned);
  if (isNaN(value) || value <= 0) return null;

  const paise = Math.round(value * 100);
  if (paise < PRICE_BOUNDS.MIN_PAISE || paise > PRICE_BOUNDS.MAX_PAISE) return null;

  return paise;
}

export function extractAsin(url: string): string | null {
  const match = ASIN_REGEX.exec(url);
  return match ? match[1] : null;
}

function textOf(doc: Document, selector: string): string | null {
  const el = doc.querySelector(selector);
  return el?.textContent?.trim() || null;
}

function trySelectors(doc: Document, selectors: string[]): string | null {
  for (const sel of selectors) {
    const text = textOf(doc, sel);
    if (text) return text;
  }
  return null;
}

export class AmazonExtractor extends BaseExtractor {
  extractByCss(doc: Document): ProductData | null {
    const title = textOf(doc, '#productTitle');
    if (!title) {
      console.debug('[ShopLens] Amazon CSS: title not found');
      return null;
    }

    const priceRaw = trySelectors(doc, [
      '.priceToPay .a-price-whole',
      '#priceblock_ourprice',
      '.a-price .a-offscreen',
    ]);
    if (!priceRaw) {
      console.debug('[ShopLens] Amazon CSS: price not found');
      return null;
    }

    const price = parsePricePaise(priceRaw);
    if (!price) {
      console.debug('[ShopLens] Amazon CSS: price parse failed:', priceRaw);
      return null;
    }

    const mrpRaw = trySelectors(doc, [
      '.basisPrice .a-price .a-offscreen',
      '.priceBlockStrikePriceString',
    ]);
    const originalPrice = mrpRaw ? parsePricePaise(mrpRaw) : null;

    const imgEl = doc.querySelector('#imgTagWrapperId img') ?? doc.querySelector('#landingImage');
    const image = imgEl?.getAttribute('src') || undefined;

    const stockText = textOf(doc, '#availability span');
    const inStock = stockText ? !stockText.toLowerCase().includes('unavailable') : undefined;

    const breadcrumbEl = doc.querySelector('.a-link-normal.a-color-tertiary');
    const category = breadcrumbEl?.textContent?.trim() || undefined;

    const asin = extractAsin(doc.URL || window.location.href);

    const product: ProductData = {
      name: title,
      price,
      originalPrice: originalPrice ?? undefined,
      image,
      inStock,
      category,
      platformProductId: asin ?? undefined,
    };

    return product;
  }
}

function isAmazonProductPage(url: string): boolean {
  return PRODUCT_URL_PATTERNS.amazon.some((pattern) => pattern.test(url));
}

function generateId(): string {
  return crypto.randomUUID();
}

async function run(): Promise<void> {
  const url = window.location.href;

  if (!isAmazonProductPage(url)) {
    console.debug('[ShopLens] Not an Amazon product page, skipping');
    return;
  }

  console.debug('[ShopLens] Amazon extractor running on:', url);

  const extractor = new AmazonExtractor();
  const result: ExtractorResult = extractor.extract(document);

  if (!result.product) {
    console.debug('[ShopLens] Amazon extraction failed (both JSON-LD and CSS)');
    reportExtractionFailure('amazon', url, 'Both JSON-LD and CSS extraction failed');
    return;
  }

  console.debug('[ShopLens] Amazon extracted via', result.source, ':', result.product.name);

  // Ensure ASIN is set
  if (!result.product.platformProductId) {
    const asin = extractAsin(url);
    if (asin) {
      result.product.platformProductId = asin;
    }
  }

  const event: ProductEvent = {
    clientEventId: generateId(),
    clientSessionId: generateId(),
    type: 'product_view',
    platform: 'amazon',
    url,
    product: result.product,
    timestamp: new Date().toISOString(),
  };

  try {
    await chrome.runtime.sendMessage(event);
    console.debug('[ShopLens] ProductEvent sent to service worker');
  } catch (err) {
    console.debug('[ShopLens] Failed to send ProductEvent:', err);
  }
}

export default defineContentScript({
  matches: ['*://*.amazon.in/*'],
  runAt: 'document_idle',
  main: () => {
    void run();
  },
});
