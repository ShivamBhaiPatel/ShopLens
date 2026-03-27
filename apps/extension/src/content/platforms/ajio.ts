import { defineContentScript } from 'wxt/sandbox';
import type { ProductData, ProductEvent } from '@shoplens/shared';
import { PRICE_BOUNDS, PRODUCT_URL_PATTERNS } from '@shoplens/shared';
import { BaseExtractor } from './base';
import { reportExtractionFailure } from '../../lib/telemetry';

const PREFIX = '[ShopLens]';

const AJIO_ID_REGEX = /\/p\/(\d+)/;

function isAjioProductPage(url: string): boolean {
  return PRODUCT_URL_PATTERNS.ajio.some((pattern) => pattern.test(url));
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

export function extractAjioProductId(url: string): string | null {
  const match = AJIO_ID_REGEX.exec(url);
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

export class AjioExtractor extends BaseExtractor {
  extractByCss(doc: Document): ProductData | null {
    const title = textOf(doc, [
      'h1.prod-name',
      'h1[class*="product-title"]',
      '.prod-container h1',
    ]);
    if (!title) {
      console.debug(PREFIX, 'AJIO CSS: title not found');
      return null;
    }

    const brand = textOf(doc, ['.brand-name', 'h2.prod-brand']);

    const priceRaw = textOf(doc, [
      '.prod-sp',
      '.prod-price-section .prod-sp',
      'span[class*="sale-price"]',
    ]);
    if (!priceRaw) {
      console.debug(PREFIX, 'AJIO CSS: price not found');
      return null;
    }

    const price = parseIndianPrice(priceRaw);
    if (!price) {
      console.debug(PREFIX, 'AJIO CSS: price parse failed:', priceRaw);
      return null;
    }

    const mrpRaw = textOf(doc, [
      '.prod-cp',
      '.prod-price-section .prod-cp',
      'span[class*="cross-price"]',
    ]);
    const originalPrice = mrpRaw ? parseIndianPrice(mrpRaw) : null;

    const imgEl = queryFirst(doc, [
      '.rilrtl-products-image__container img',
      '.zoom-wrap img',
      'img[class*="product-image"]',
    ]) as HTMLImageElement | null;
    const image = imgEl?.src || undefined;

    const breadcrumbEls = doc.querySelectorAll('.breadcrumb a, nav[class*="breadcrumb"] a');
    const category = breadcrumbEls.length > 0
      ? breadcrumbEls[breadcrumbEls.length - 1]?.textContent?.trim() || undefined
      : undefined;

    const outOfStockEl = doc.querySelector('.out-of-stock, .sold-out');
    const bodyText = doc.body?.textContent ?? '';
    const hasSoldOutText = /sold\s*out|out\s*of\s*stock/i.test(bodyText);
    const inStock = !outOfStockEl && !hasSoldOutText;

    const platformProductId = extractAjioProductId(doc.URL || window.location.href) ?? undefined;

    const fullName = brand && !title.startsWith(brand) ? `${brand} ${title}` : title;

    return {
      name: fullName,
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

  if (!isAjioProductPage(url)) {
    return;
  }

  console.debug(PREFIX, 'AJIO product page detected:', url);

  const extractor = new AjioExtractor();
  const result = extractor.extract(document);

  if (!result.product) {
    console.debug(PREFIX, 'AJIO extraction failed (both JSON-LD and CSS)');
    reportExtractionFailure('ajio', url, 'No product data extracted via jsonld or css');
    return;
  }

  console.debug(PREFIX, `Extracted via ${result.source}:`, result.product.name);

  if (!result.product.platformProductId) {
    const id = extractAjioProductId(url);
    if (id) {
      result.product.platformProductId = id;
    }
  }

  const event: ProductEvent = {
    clientEventId: generateEventId(),
    clientSessionId: getSessionId(),
    type: 'product_view',
    platform: 'ajio',
    url,
    product: result.product,
    timestamp: new Date().toISOString(),
  };

  chrome.runtime.sendMessage(event).catch((err: unknown) => {
    console.error(PREFIX, 'Failed to send product event:', err);
  });
}

export default defineContentScript({
  matches: ['*://*.ajio.com/*'],
  runAt: 'document_idle',

  main() {
    // AJIO is SPA-like -- watch for product content to load
    const targetSelectors = ['.prod-name', '.prod-sp', 'h1[class*="product-title"]'];

    // Try immediate extraction first
    const hasContent = targetSelectors.some((sel) => document.querySelector(sel));
    if (hasContent) {
      runExtraction();
      return;
    }

    console.debug(PREFIX, 'AJIO SPA: waiting for product content to load');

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
