import { defineContentScript } from 'wxt/sandbox';
import type { ProductData, ProductEvent } from '@shoplens/shared';
import { PRICE_BOUNDS, PRODUCT_URL_PATTERNS } from '@shoplens/shared';
import { BaseExtractor } from './base';
import { reportExtractionFailure } from '../../lib/telemetry';

const PREFIX = '[ShopLens]';

function isFlipkartProductPage(url: string): boolean {
  return PRODUCT_URL_PATTERNS.flipkart.some((pattern) => pattern.test(url));
}

function parseIndianPrice(raw: string): number | null {
  const cleaned = raw.replace(/[^\d.]/g, '');
  const parsed = parseFloat(cleaned);
  if (isNaN(parsed)) {
    return null;
  }
  const paise = Math.round(parsed * 100);
  if (paise < PRICE_BOUNDS.MIN_PAISE || paise > PRICE_BOUNDS.MAX_PAISE) {
    return null;
  }
  return paise;
}

function extractProductId(url: string): string | null {
  const itmMatch = url.match(/\/p\/itm([a-zA-Z0-9]+)/);
  if (itmMatch) {
    return itmMatch[1];
  }
  try {
    const parsed = new URL(url);
    const pid = parsed.searchParams.get('pid');
    if (pid) {
      return pid;
    }
  } catch {
    // invalid URL
  }
  return null;
}

function queryFirst(doc: Document, selectors: string[]): Element | null {
  for (const sel of selectors) {
    const el = doc.querySelector(sel);
    if (el) {
      return el;
    }
  }
  return null;
}

export class FlipkartExtractor extends BaseExtractor {
  extractByCss(doc: Document): ProductData | null {
    const titleEl = queryFirst(doc, [
      'span.VU-ZEz',
      '.B_NuCI',
      'h1.yhB1nd',
    ]);
    const name = titleEl?.textContent?.trim();
    if (!name) {
      return null;
    }

    const priceEl = queryFirst(doc, [
      'div.Nx9bqj._4b5DiR',
      'div._30jeq3._16Jk6d',
      'div._30jeq3',
    ]);
    const priceText = priceEl?.textContent?.trim();
    if (!priceText) {
      return null;
    }
    const price = parseIndianPrice(priceText);
    if (!price) {
      return null;
    }

    let originalPrice: number | undefined;
    const mrpEl = queryFirst(doc, [
      'div.yRaY8j.A6\\+E6v',
      'div._3I9_wc._2p6lqe',
    ]);
    if (mrpEl?.textContent) {
      const mrp = parseIndianPrice(mrpEl.textContent.trim());
      if (mrp && mrp > price) {
        originalPrice = mrp;
      }
    }

    let image: string | undefined;
    const imgEl = queryFirst(doc, [
      'img._396cs4',
      'img._2amPTt',
    ]) as HTMLImageElement | null;
    if (imgEl?.src) {
      image = imgEl.src;
    }

    const outOfStockEl = doc.querySelector('div._16FRp0');
    const inStock = !outOfStockEl;

    let category: string | undefined;
    const breadcrumbEl = queryFirst(doc, [
      'a._2whKao',
      'div._1MR4o5 a',
    ]);
    if (breadcrumbEl?.textContent) {
      category = breadcrumbEl.textContent.trim();
    }

    const platformProductId = extractProductId(window.location.href) ?? undefined;

    return {
      name,
      price,
      originalPrice,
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
  matches: ['*://*.flipkart.com/*'],
  runAt: 'document_idle',

  main() {
    const url = window.location.href;

    if (!isFlipkartProductPage(url)) {
      return;
    }

    console.debug(PREFIX, 'Flipkart product page detected:', url);

    const extractor = new FlipkartExtractor();
    const result = extractor.extract(document);

    if (!result.product) {
      console.warn(PREFIX, 'Failed to extract product data from Flipkart');
      reportExtractionFailure('flipkart', url, 'No product data extracted via jsonld or css');
      return;
    }

    console.debug(PREFIX, `Extracted via ${result.source}:`, result.product.name);

    const event: ProductEvent = {
      clientEventId: generateEventId(),
      clientSessionId: getSessionId(),
      type: 'product_view',
      platform: 'flipkart',
      url,
      product: result.product,
      timestamp: new Date().toISOString(),
    };

    chrome.runtime.sendMessage(event).catch((err: unknown) => {
      console.error(PREFIX, 'Failed to send product event:', err);
    });
  },
});
