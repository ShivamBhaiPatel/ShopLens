import { defineContentScript } from 'wxt/sandbox';
import type { ProductData, ProductEvent } from '@shoplens/shared';
import { PRICE_BOUNDS, PRODUCT_URL_PATTERNS } from '@shoplens/shared';
import { BaseExtractor } from './base';
import { reportExtractionFailure } from '../../lib/telemetry';

const PREFIX = '[ShopLens]';

const MYNTRA_ID_REGEX = /\/(\d+)\/buy/;
const MYNTRA_ALT_ID_REGEX = /\/buy\/[^/]+\/(\d+)/;

function isMyntraProductPage(url: string): boolean {
  return PRODUCT_URL_PATTERNS.myntra.some((pattern) => pattern.test(url));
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

export function extractMyntraProductId(url: string): string | null {
  const match = MYNTRA_ID_REGEX.exec(url) ?? MYNTRA_ALT_ID_REGEX.exec(url);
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

export class MyntraExtractor extends BaseExtractor {
  extractByCss(doc: Document): ProductData | null {
    const title = textOf(doc, ['h1.pdp-title', 'h1.pdp-name']);
    if (!title) {
      console.debug(PREFIX, 'Myntra CSS: title not found');
      return null;
    }

    const brand = textOf(doc, ['h1.pdp-title .pdp-name-brand']);

    const priceRaw = textOf(doc, [
      'span.pdp-price strong',
      'div.pdp-discount-container span.pdp-price',
      '.pdp-mrp-price span',
    ]);
    if (!priceRaw) {
      console.debug(PREFIX, 'Myntra CSS: price not found');
      return null;
    }

    const price = parseIndianPrice(priceRaw);
    if (!price) {
      console.debug(PREFIX, 'Myntra CSS: price parse failed:', priceRaw);
      return null;
    }

    const mrpRaw = textOf(doc, ['span.pdp-mrp s', '.pdp-discount-container .pdp-mrp']);
    const originalPrice = mrpRaw ? parseIndianPrice(mrpRaw) : null;

    const imgEl = queryFirst(doc, [
      'div.image-grid-image img',
      '.image-grid-imageContainer img',
    ]) as HTMLImageElement | null;
    const image = imgEl?.src || undefined;

    const breadcrumbEls = doc.querySelectorAll('.breadcrumbs-container a');
    const category = breadcrumbEls.length > 0
      ? breadcrumbEls[breadcrumbEls.length - 1]?.textContent?.trim() || undefined
      : undefined;

    const sizeButtons = doc.querySelector('.size-buttons-tipAnd498Container');
    const inStock = sizeButtons ? true : undefined;

    const platformProductId = extractMyntraProductId(doc.URL || window.location.href) ?? undefined;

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

  if (!isMyntraProductPage(url)) {
    return;
  }

  console.debug(PREFIX, 'Myntra product page detected:', url);

  const extractor = new MyntraExtractor();
  const result = extractor.extract(document);

  if (!result.product) {
    console.debug(PREFIX, 'Myntra extraction failed (both JSON-LD and CSS)');
    reportExtractionFailure('myntra', url, 'No product data extracted via jsonld or css');
    return;
  }

  console.debug(PREFIX, `Extracted via ${result.source}:`, result.product.name);

  if (!result.product.platformProductId) {
    const id = extractMyntraProductId(url);
    if (id) {
      result.product.platformProductId = id;
    }
  }

  const event: ProductEvent = {
    clientEventId: generateEventId(),
    clientSessionId: getSessionId(),
    type: 'product_view',
    platform: 'myntra',
    url,
    product: result.product,
    timestamp: new Date().toISOString(),
  };

  chrome.runtime.sendMessage(event).catch((err: unknown) => {
    console.error(PREFIX, 'Failed to send product event:', err);
  });
}

export default defineContentScript({
  matches: ['*://*.myntra.com/*'],
  runAt: 'document_idle',

  main() {
    // Myntra is an SPA -- watch for product content to load
    const targetSelectors = ['.pdp-price', 'h1.pdp-title', 'h1.pdp-name'];

    // Try immediate extraction first
    const hasContent = targetSelectors.some((sel) => document.querySelector(sel));
    if (hasContent) {
      runExtraction();
      return;
    }

    console.debug(PREFIX, 'Myntra SPA: waiting for product content to load');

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
