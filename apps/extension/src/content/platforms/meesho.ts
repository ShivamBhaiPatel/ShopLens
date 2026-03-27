import { defineContentScript } from 'wxt/sandbox';
import type { ProductData, ProductEvent } from '@shoplens/shared';
import { PRICE_BOUNDS, PRODUCT_URL_PATTERNS } from '@shoplens/shared';
import { BaseExtractor } from './base';
import { reportExtractionFailure } from '../../lib/telemetry';

const PREFIX = '[ShopLens]';

const MEESHO_ID_REGEX = /\/p\/([a-zA-Z0-9]+)/;
const MEESHO_ALT_ID_REGEX = /[?&]productId=([a-zA-Z0-9]+)/;

function isMeeshoProductPage(url: string): boolean {
  return PRODUCT_URL_PATTERNS.meesho.some((pattern) => pattern.test(url));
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

export function extractMeeshoProductId(url: string): string | null {
  const match = MEESHO_ID_REGEX.exec(url) ?? MEESHO_ALT_ID_REGEX.exec(url);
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

export class MeeshoExtractor extends BaseExtractor {
  extractByCss(doc: Document): ProductData | null {
    const title = textOf(doc, [
      'h1.ProductDescription__productTitle',
      'span[class*="ProductTitle"]',
      'h1[class*="product-title"]',
    ]);
    if (!title) {
      console.debug(PREFIX, 'Meesho CSS: title not found');
      return null;
    }

    const priceRaw = textOf(doc, [
      'h4.ProductPrice',
      'span[class*="DiscountedPrice"]',
      'h5[class*="price"]',
    ]);
    if (!priceRaw) {
      console.debug(PREFIX, 'Meesho CSS: price not found');
      return null;
    }

    const price = parseIndianPrice(priceRaw);
    if (!price) {
      console.debug(PREFIX, 'Meesho CSS: price parse failed:', priceRaw);
      return null;
    }

    const mrpRaw = textOf(doc, [
      'span[class*="StrikedPrice"]',
      'p[class*="OriginalPrice"]',
    ]);
    const originalPrice = mrpRaw ? parseIndianPrice(mrpRaw) : null;

    const imgEl = queryFirst(doc, [
      '.ProductImage img',
      'img[class*="product-image"]',
      '.ImageContainer img',
    ]) as HTMLImageElement | null;
    const image = imgEl?.src || undefined;

    const breadcrumbEls = doc.querySelectorAll('a[class*="Breadcrumb"], .Breadcrumb a');
    const category = breadcrumbEls.length > 0
      ? breadcrumbEls[breadcrumbEls.length - 1]?.textContent?.trim() || undefined
      : undefined;

    const outOfStockEl = doc.querySelector('.OutOfStock');
    const bodyText = doc.body?.textContent ?? '';
    const hasOutOfStockText = /out\s*of\s*stock/i.test(bodyText);
    const inStock = !outOfStockEl && !hasOutOfStockText;

    const platformProductId = extractMeeshoProductId(doc.URL || window.location.href) ?? undefined;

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

function runExtraction(): void {
  const url = window.location.href;

  if (!isMeeshoProductPage(url)) {
    return;
  }

  console.debug(PREFIX, 'Meesho product page detected:', url);

  const extractor = new MeeshoExtractor();
  const result = extractor.extract(document);

  if (!result.product) {
    console.debug(PREFIX, 'Meesho extraction failed (both JSON-LD and CSS)');
    reportExtractionFailure('meesho', url, 'No product data extracted via jsonld or css');
    return;
  }

  console.debug(PREFIX, `Extracted via ${result.source}:`, result.product.name);

  if (!result.product.platformProductId) {
    const id = extractMeeshoProductId(url);
    if (id) {
      result.product.platformProductId = id;
    }
  }

  const event: ProductEvent = {
    clientEventId: generateEventId(),
    clientSessionId: getSessionId(),
    type: 'product_view',
    platform: 'meesho',
    url,
    product: result.product,
    timestamp: new Date().toISOString(),
  };

  chrome.runtime.sendMessage(event).catch((err: unknown) => {
    console.error(PREFIX, 'Failed to send product event:', err);
  });
}

export default defineContentScript({
  matches: ['*://*.meesho.com/*'],
  runAt: 'document_idle',

  main() {
    // Meesho is a heavy React SPA -- MutationObserver essential
    const targetSelectors = [
      'h1.ProductDescription__productTitle',
      'span[class*="ProductTitle"]',
      'h4.ProductPrice',
      'span[class*="DiscountedPrice"]',
    ];

    // Try immediate extraction first
    const hasContent = targetSelectors.some((sel) => document.querySelector(sel));
    if (hasContent) {
      runExtraction();
      return;
    }

    console.debug(PREFIX, 'Meesho SPA: waiting for product content to load');

    const observer = new MutationObserver((_mutations) => {
      const loaded = targetSelectors.some((sel) => document.querySelector(sel));
      if (loaded) {
        observer.disconnect();
        runExtraction();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    // Timeout: stop observing after 15s
    setTimeout(() => {
      observer.disconnect();
    }, 15_000);
  },
});
