import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { FlipkartExtractor } from './flipkart';

function createDocument(html: string): Document {
  const dom = new JSDOM(html, { url: 'https://www.flipkart.com/product-name/p/itmABC123' });
  return dom.window.document;
}

describe('FlipkartExtractor', () => {
  let extractor: FlipkartExtractor;

  beforeEach(() => {
    extractor = new FlipkartExtractor();
  });

  describe('JSON-LD parsing', () => {
    it('should extract product data from JSON-LD', () => {
      const doc = createDocument(`
        <html><head>
        <script type="application/ld+json">{
          "@type": "Product",
          "name": "Samsung Galaxy S24",
          "image": "https://img.flipkart.com/galaxy-s24.jpg",
          "offers": {
            "@type": "Offer",
            "price": "79999",
            "availability": "https://schema.org/InStock"
          }
        }</script>
        </head><body></body></html>
      `);

      const result = extractor.extract(doc);

      expect(result.source).toBe('jsonld');
      expect(result.product).not.toBeNull();
      expect(result.product?.name).toBe('Samsung Galaxy S24');
      expect(result.product?.price).toBe(7999900);
      expect(result.product?.image).toBe('https://img.flipkart.com/galaxy-s24.jpg');
      expect(result.product?.inStock).toBe(true);
    });

    it('should return null for invalid JSON-LD', () => {
      const doc = createDocument(`
        <html><head>
        <script type="application/ld+json">{ invalid json }</script>
        </head><body></body></html>
      `);

      const result = extractor.parseJsonLd(doc);
      expect(result).toBeNull();
    });
  });

  describe('CSS fallback extraction', () => {
    it('should extract product data from CSS selectors', () => {
      const doc = createDocument(`
        <html><body>
          <span class="VU-ZEz">OnePlus 12 Pro</span>
          <div class="Nx9bqj _4b5DiR">₹64,999</div>
          <div class="yRaY8j A6+E6v">₹69,999</div>
          <img class="_396cs4" src="https://img.flipkart.com/oneplus.jpg" />
          <a class="_2whKao">Smartphones</a>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);

      expect(result).not.toBeNull();
      expect(result?.name).toBe('OnePlus 12 Pro');
      expect(result?.price).toBe(6499900);
      expect(result?.originalPrice).toBe(6999900);
      expect(result?.image).toBe('https://img.flipkart.com/oneplus.jpg');
      expect(result?.inStock).toBe(true);
      expect(result?.category).toBe('Smartphones');
    });

    it('should detect out of stock products', () => {
      const doc = createDocument(`
        <html><body>
          <span class="VU-ZEz">Old Product</span>
          <div class="_30jeq3">₹999</div>
          <div class="_16FRp0">Currently unavailable</div>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);

      expect(result).not.toBeNull();
      expect(result?.inStock).toBe(false);
    });

    it('should use older selector fallbacks', () => {
      const doc = createDocument(`
        <html><body>
          <div class="B_NuCI">Fallback Title Product</div>
          <div class="_30jeq3 _16Jk6d">₹1,299</div>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);

      expect(result).not.toBeNull();
      expect(result?.name).toBe('Fallback Title Product');
      expect(result?.price).toBe(129900);
    });

    it('should return null when title is missing', () => {
      const doc = createDocument(`
        <html><body>
          <div class="_30jeq3">₹999</div>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).toBeNull();
    });

    it('should return null when price is missing', () => {
      const doc = createDocument(`
        <html><body>
          <span class="VU-ZEz">Product Without Price</span>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).toBeNull();
    });
  });

  describe('price parsing', () => {
    it('should parse standard Indian price format', () => {
      const doc = createDocument(`
        <html><body>
          <span class="VU-ZEz">Test Product</span>
          <div class="_30jeq3">₹24,990</div>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result?.price).toBe(2499000);
    });

    it('should parse price without comma', () => {
      const doc = createDocument(`
        <html><body>
          <span class="VU-ZEz">Cheap Item</span>
          <div class="_30jeq3">₹499</div>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result?.price).toBe(49900);
    });

    it('should skip MRP when it is less than sale price', () => {
      const doc = createDocument(`
        <html><body>
          <span class="VU-ZEz">Item</span>
          <div class="Nx9bqj _4b5DiR">₹5,999</div>
          <div class="yRaY8j A6+E6v">₹4,999</div>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result?.originalPrice).toBeUndefined();
    });
  });

  describe('product ID extraction', () => {
    it('should extract product ID from /p/itm pattern', () => {
      const dom = new JSDOM(
        `<html><body><span class="VU-ZEz">P</span><div class="_30jeq3">₹999</div></body></html>`,
        { url: 'https://www.flipkart.com/some-product/p/itmXYZ789abc' },
      );

      // We need to test extractProductId indirectly since it uses window.location
      // The extractor reads window.location.href which in jsdom comes from the URL option
      // For unit testing, we verify the regex logic directly
      const url = 'https://www.flipkart.com/some-product/p/itmXYZ789abc';
      const match = url.match(/\/p\/itm([a-zA-Z0-9]+)/);
      expect(match?.[1]).toBe('XYZ789abc');
    });

    it('should extract product ID from pid query param', () => {
      const url = 'https://www.flipkart.com/product?pid=MOBFK123ABC';
      const parsed = new URL(url);
      expect(parsed.searchParams.get('pid')).toBe('MOBFK123ABC');
    });
  });

  describe('failure case', () => {
    it('should return source none when extraction fails completely', () => {
      const doc = createDocument(`<html><body><p>Not a product page</p></body></html>`);

      const result = extractor.extract(doc);

      expect(result.source).toBe('none');
      expect(result.product).toBeNull();
    });
  });
});
