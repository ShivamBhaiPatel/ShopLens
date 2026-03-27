import { defineContentScript } from 'wxt/sandbox';
import type { ProductData, ProductEvent } from '@shoplens/shared';
import { PRICE_BOUNDS, PRODUCT_URL_PATTERNS } from '@shoplens/shared';
import { BaseExtractor } from './base';
import { reportExtractionFailure } from '../../lib/telemetry';

const PREFIX = '[ShopLens]';

const CROMA_ID_REGEX = /\/p\/(\d+)/;

function isCromaProductPage(url: string): boolean {
  return PRODUCT_URL_PATTERNS.croma.some((pattern) => pattern.test(url));
}

export function parseIndianPrice(raw: string): number | null {
  const cleaned = raw.replace(/[₹\s,Rs.]/g, '');
  if (!cleaned) return null;

  const value = parseFloat(cleaned);
  if (isNaN(value) || value <= 0) return null;

  const paise = Math.round(value * 100);
  if (paise < PRICE_BOUNDS.MIN_PAISE || paise > PRICE_BOUNDS.MAX_PAISE) return null;

  return paise;
}

export function extractCromaProductId(url: string): string | null {
  const match = CROMA_ID_REGEX.exec(url);
  return match ? match[1] : null;
}

function queryFirst(doc: Document, selectors: string[]): Element | null {
  for (const sel of selectors) {
    const el = doc.querySelector(sel);
    if (el) return el;
  }
  return null;
}

function textOf(doc: Document, selectors: string[]): string | null {
  const el = queryFirst(doc, selectors);
  return el?.textContent?.trim() || null;
}

export class CromaExtractor extends BaseExtractor {
  extractByCss(doc: Document): ProductData | null {
    const title = textOf(doc, ['h1.pd-title', 'h1[data-testid="product-title"]']);
    if (!title) {
      console.debug(PREFIX, 'Croma CSS: title not found');
      return null;
    }

    const priceRaw = textOf(doc, ['span.new-price', 'span.pdp-price', 'div.pd-price span']);
    if (!priceRaw) {
      console.debug(PREFIX, 'Croma CSS: price not found');
      return null;
    }

    const price = parseIndianPrice(priceRaw);
    if (!price) {
      console.debug(PREFIX, 'Croma CSS: price parse failed:', priceRaw);
      return null;
    }

    const mrpRaw = textOf(doc, ['span.old-price', 'span.list-price']);
    const originalPrice = mrpRaw ? parseIndianPrice(mrpRaw) : null;

    const imgEl = queryFirst(doc, [
      'img.product-img',
      'div.pd-image img',
    ]) as HTMLImageElement | null;
    const image = imgEl?.src || undefined;

    const breadcrumbEl = queryFirst(doc, ['ul.breadcrumb li:last-child a', 'nav.breadcrumb a:last-child']);
    const category = breadcrumbEl?.textContent?.trim() || undefined;

    const outOfStock = doc.querySelector('.out-of-stock');
    const soldOutText = doc.body.textContent?.includes('Sold Out') ?? false;
    const inStock = !outOfStock && !soldOutText;

    const platformProductId = extractCromaProductId(doc.URL || window.location.href) ?? undefined;

    return {
      name: title,
      price,
      originalPrice: originalPrice ?? undefined,
      image,
      inStock,
      category,
      platformProductId,
    };
  }
}

function generateEventId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getSessionId(): string {
  const key = 'shoplens_session_id';
  let sessionId = sessionStorage.getItem(key);
  if (!sessionId) {
    sessionId = `s-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem(key, sessionId);
  }
  return sessionId;
}

export default defineContentScript({
  matches: ['*://*.croma.com/*'],
  runAt: 'document_idle',

  main() {
    const url = window.location.href;

    if (!isCromaProductPage(url)) {
      return;
    }

    console.debug(PREFIX, 'Croma product page detected:', url);

    const extractor = new CromaExtractor();
    const result = extractor.extract(document);

    if (!result.product) {
      console.debug(PREFIX, 'Croma extraction failed (both JSON-LD and CSS)');
      reportExtractionFailure('croma', url, 'No product data extracted via jsonld or css');
      return;
    }

    console.debug(PREFIX, `Extracted via ${result.source}:`, result.product.name);

    if (!result.product.platformProductId) {
      const id = extractCromaProductId(url);
      if (id) {
        result.product.platformProductId = id;
      }
    }

    const event: ProductEvent = {
      clientEventId: generateEventId(),
      clientSessionId: getSessionId(),
      type: 'product_view',
      platform: 'croma',
      url,
      product: result.product,
      timestamp: new Date().toISOString(),
    };

    chrome.runtime.sendMessage(event).catch((err: unknown) => {
      console.error(PREFIX, 'Failed to send product event:', err);
    });
  },
});
