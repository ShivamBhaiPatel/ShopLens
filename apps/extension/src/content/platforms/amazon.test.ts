import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { AmazonExtractor, parsePricePaise, extractAsin } from './amazon';

// Mock telemetry
vi.mock('../../lib/telemetry', () => ({
  reportExtractionFailure: vi.fn(),
}));

import { reportExtractionFailure } from '../../lib/telemetry';

function createDoc(html: string): Document {
  const dom = new JSDOM(html, { url: 'https://www.amazon.in/dp/B09V3KXJPB' });
  return dom.window.document;
}

describe('parsePricePaise', () => {
  it('parses "₹24,990" to 2499000', () => {
    expect(parsePricePaise('₹24,990')).toBe(2499000);
  });

  it('parses "24,990.00" to 2499000', () => {
    expect(parsePricePaise('24,990.00')).toBe(2499000);
  });

  it('parses "₹1,24,990" to 12499000', () => {
    expect(parsePricePaise('₹1,24,990')).toBe(12499000);
  });

  it('parses "499" to 49900', () => {
    expect(parsePricePaise('499')).toBe(49900);
  });

  it('returns null for empty string', () => {
    expect(parsePricePaise('')).toBeNull();
  });

  it('returns null for non-numeric', () => {
    expect(parsePricePaise('abc')).toBeNull();
  });

  it('returns null for zero', () => {
    expect(parsePricePaise('0')).toBeNull();
  });
});

describe('extractAsin', () => {
  it('extracts ASIN from /dp/ URL', () => {
    expect(extractAsin('https://www.amazon.in/dp/B09V3KXJPB')).toBe('B09V3KXJPB');
  });

  it('extracts ASIN from /gp/product/ URL', () => {
    expect(extractAsin('https://www.amazon.in/gp/product/B09V3KXJPB/ref=foo')).toBe('B09V3KXJPB');
  });

  it('returns null for non-product URL', () => {
    expect(extractAsin('https://www.amazon.in/s?k=phone')).toBeNull();
  });
});

describe('AmazonExtractor', () => {
  let extractor: AmazonExtractor;

  beforeEach(() => {
    extractor = new AmazonExtractor();
    vi.clearAllMocks();
  });

  describe('JSON-LD parsing', () => {
    it('extracts product from valid JSON-LD', () => {
      const doc = createDoc(`
        <html><head>
          <script type="application/ld+json">
            {
              "@type": "Product",
              "name": "Samsung Galaxy S24",
              "image": "https://img.amazon.in/s24.jpg",
              "offers": {
                "price": "79999",
                "availability": "https://schema.org/InStock"
              }
            }
          </script>
        </head><body></body></html>
      `);

      const result = extractor.extract(doc);
      expect(result.source).toBe('jsonld');
      expect(result.product).not.toBeNull();
      expect(result.product!.name).toBe('Samsung Galaxy S24');
      expect(result.product!.price).toBe(7999900);
      expect(result.product!.image).toBe('https://img.amazon.in/s24.jpg');
      expect(result.product!.inStock).toBe(true);
    });
  });

  describe('CSS fallback', () => {
    it('extracts product from DOM selectors', () => {
      const doc = createDoc(`
        <html><body>
          <span id="productTitle"> Samsung Galaxy S24 </span>
          <div class="priceToPay"><span class="a-price-whole">79,999</span></div>
          <div class="basisPrice"><span class="a-price"><span class="a-offscreen">₹99,999</span></span></div>
          <div id="imgTagWrapperId"><img src="https://img.amazon.in/s24.jpg" /></div>
          <div id="availability"><span> In stock. </span></div>
          <a class="a-link-normal a-color-tertiary">Electronics</a>
        </body></html>
      `);

      const result = extractor.extract(doc);
      expect(result.source).toBe('css');
      expect(result.product).not.toBeNull();
      expect(result.product!.name).toBe('Samsung Galaxy S24');
      expect(result.product!.price).toBe(7999900);
      expect(result.product!.originalPrice).toBe(9999900);
      expect(result.product!.image).toBe('https://img.amazon.in/s24.jpg');
      expect(result.product!.inStock).toBe(true);
      expect(result.product!.category).toBe('Electronics');
      expect(result.product!.platformProductId).toBe('B09V3KXJPB');
    });

    it('handles unavailable stock', () => {
      const doc = createDoc(`
        <html><body>
          <span id="productTitle">Test Product</span>
          <div class="priceToPay"><span class="a-price-whole">999</span></div>
          <div id="availability"><span>Currently unavailable.</span></div>
        </body></html>
      `);

      const product = extractor.extractByCss(doc);
      expect(product).not.toBeNull();
      expect(product!.inStock).toBe(false);
    });

    it('tries fallback price selectors', () => {
      const doc = createDoc(`
        <html><body>
          <span id="productTitle">Test Product</span>
          <span id="priceblock_ourprice">₹1,499</span>
        </body></html>
      `);

      const product = extractor.extractByCss(doc);
      expect(product).not.toBeNull();
      expect(product!.price).toBe(149900);
    });
  });

  describe('failure telemetry', () => {
    it('returns none when both methods fail', () => {
      const doc = createDoc('<html><body></body></html>');
      const result = extractor.extract(doc);

      expect(result.source).toBe('none');
      expect(result.product).toBeNull();
    });
  });
});
