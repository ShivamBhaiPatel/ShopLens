import type { ProductData } from '@shoplens/shared';
import { PRICE_BOUNDS } from '@shoplens/shared';

export interface ExtractorResult {
  product: ProductData | null;
  source: 'jsonld' | 'css' | 'none';
}

export abstract class BaseExtractor {
  abstract extractByCss(doc: Document): ProductData | null;

  extract(doc: Document): ExtractorResult {
    const jsonLdResult = this.parseJsonLd(doc);
    if (jsonLdResult) {
      return { product: jsonLdResult, source: 'jsonld' };
    }

    const cssResult = this.extractByCss(doc);
    if (cssResult) {
      return { product: cssResult, source: 'css' };
    }

    return { product: null, source: 'none' };
  }

  parseJsonLd(doc: Document): ProductData | null {
    const scripts = doc.querySelectorAll('script[type="application/ld+json"]');

    for (const script of scripts) {
      try {
        const data: unknown = JSON.parse(script.textContent ?? '');
        const product = this.findProductInJsonLd(data);
        if (product) {
          return product;
        }
      } catch {
        console.debug('[ShopLens] Failed to parse JSON-LD block');
      }
    }

    return null;
  }

  private findProductInJsonLd(data: unknown): ProductData | null {
    if (!data || typeof data !== 'object') {
      return null;
    }

    const obj = data as Record<string, unknown>;

    // Handle @graph arrays
    if (Array.isArray(obj['@graph'])) {
      for (const item of obj['@graph'] as unknown[]) {
        const result = this.findProductInJsonLd(item);
        if (result) {
          return result;
        }
      }
      return null;
    }

    // Handle arrays at top level
    if (Array.isArray(data)) {
      for (const item of data) {
        const result = this.findProductInJsonLd(item);
        if (result) {
          return result;
        }
      }
      return null;
    }

    if (obj['@type'] !== 'Product') {
      return null;
    }

    const name = typeof obj['name'] === 'string' ? obj['name'] : null;
    if (!name) {
      return null;
    }

    const pricePaise = this.extractPricePaise(obj);
    if (!pricePaise) {
      return null;
    }

    const image = this.extractImage(obj);
    const inStock = this.extractAvailability(obj);

    return {
      name,
      price: pricePaise,
      image: image ?? undefined,
      inStock: inStock ?? undefined,
    };
  }

  private extractPricePaise(obj: Record<string, unknown>): number | null {
    let priceStr: string | null = null;

    const offers = obj['offers'];
    if (offers && typeof offers === 'object' && !Array.isArray(offers)) {
      const o = offers as Record<string, unknown>;
      if (typeof o['price'] === 'string') {
        priceStr = o['price'];
      } else if (typeof o['price'] === 'number') {
        priceStr = String(o['price']);
      }
    }

    if (!priceStr) {
      return null;
    }

    const parsed = parseFloat(priceStr);
    if (isNaN(parsed)) {
      return null;
    }

    // Convert rupees to paise
    const paise = Math.round(parsed * 100);
    if (paise < PRICE_BOUNDS.MIN_PAISE || paise > PRICE_BOUNDS.MAX_PAISE) {
      return null;
    }

    return paise;
  }

  private extractImage(obj: Record<string, unknown>): string | null {
    const image = obj['image'];
    if (typeof image === 'string') {
      return image;
    }
    if (Array.isArray(image) && typeof image[0] === 'string') {
      return image[0];
    }
    if (image && typeof image === 'object') {
      const imgObj = image as Record<string, unknown>;
      if (typeof imgObj['url'] === 'string') {
        return imgObj['url'];
      }
    }
    return null;
  }

  private extractAvailability(obj: Record<string, unknown>): boolean | null {
    const offers = obj['offers'];
    if (offers && typeof offers === 'object' && !Array.isArray(offers)) {
      const o = offers as Record<string, unknown>;
      const avail = o['availability'];
      if (typeof avail === 'string') {
        return avail.includes('InStock');
      }
    }
    return null;
  }
}
