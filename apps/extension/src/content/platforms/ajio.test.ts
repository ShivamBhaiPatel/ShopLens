import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { AjioExtractor, parseIndianPrice, extractAjioProductId } from './ajio';

// Mock wxt/sandbox
vi.mock('wxt/sandbox', () => ({
  defineContentScript: vi.fn(),
}));

// Mock telemetry
vi.mock('../../lib/telemetry', () => ({
  reportExtractionFailure: vi.fn(),
}));

function createDocument(html: string): Document {
  const dom = new JSDOM(html, { url: 'https://www.ajio.com/p/123456789' });
  return dom.window.document;
}

describe('parseIndianPrice', () => {
  it('parses standard price format', () => {
    expect(parseIndianPrice('₹1,299')).toBe(129900);
  });

  it('parses price without symbol', () => {
    expect(parseIndianPrice('1,299')).toBe(129900);
  });

  it('parses price with Rs prefix', () => {
    expect(parseIndianPrice('Rs. 24,990')).toBe(2499000);
  });

  it('parses large Indian format price', () => {
    expect(parseIndianPrice('₹1,24,990')).toBe(12499000);
  });

  it('parses simple number', () => {
    expect(parseIndianPrice('499')).toBe(49900);
  });

  it('returns null for empty string', () => {
    expect(parseIndianPrice('')).toBeNull();
  });

  it('returns null for non-numeric string', () => {
    expect(parseIndianPrice('abc')).toBeNull();
  });

  it('returns null for zero', () => {
    expect(parseIndianPrice('0')).toBeNull();
  });

  it('returns null for negative price', () => {
    expect(parseIndianPrice('-100')).toBeNull();
  });
});

describe('extractAjioProductId', () => {
  it('extracts product ID from /p/ URL pattern', () => {
    expect(extractAjioProductId('https://www.ajio.com/some-product/p/123456789')).toBe('123456789');
  });

  it('extracts product ID with query params', () => {
    expect(extractAjioProductId('https://www.ajio.com/brand-name/p/987654321?query=test')).toBe('987654321');
  });

  it('returns null for non-product URL', () => {
    expect(extractAjioProductId('https://www.ajio.com/category/shoes')).toBeNull();
  });

  it('returns null for empty URL', () => {
    expect(extractAjioProductId('')).toBeNull();
  });
});

describe('AjioExtractor', () => {
  let extractor: AjioExtractor;

  beforeEach(() => {
    extractor = new AjioExtractor();
  });

  describe('JSON-LD parsing', () => {
    it('extracts product data from JSON-LD', () => {
      const doc = createDocument(`
        <html><head>
          <script type="application/ld+json">
            {
              "@type": "Product",
              "name": "AJIO Brand Cotton T-Shirt",
              "image": "https://assets.ajio.com/image.jpg",
              "offers": {
                "price": "1299",
                "availability": "https://schema.org/InStock"
              }
            }
          </script>
        </head><body></body></html>
      `);

      const result = extractor.extract(doc);
      expect(result.source).toBe('jsonld');
      expect(result.product).not.toBeNull();
      expect(result.product?.name).toBe('AJIO Brand Cotton T-Shirt');
      expect(result.product?.price).toBe(129900);
      expect(result.product?.image).toBe('https://assets.ajio.com/image.jpg');
      expect(result.product?.inStock).toBe(true);
    });

    it('handles JSON-LD with OutOfStock availability', () => {
      const doc = createDocument(`
        <html><head>
          <script type="application/ld+json">
            {
              "@type": "Product",
              "name": "Test Product",
              "offers": {
                "price": "999",
                "availability": "https://schema.org/OutOfStock"
              }
            }
          </script>
        </head><body></body></html>
      `);

      const result = extractor.extract(doc);
      expect(result.source).toBe('jsonld');
      expect(result.product?.inStock).toBe(false);
    });
  });

  describe('CSS fallback extraction', () => {
    it('extracts product data from CSS selectors', () => {
      const doc = createDocument(`
        <html><body>
          <h1 class="prod-name">Relaxed Fit Cotton Shirt</h1>
          <div class="brand-name">AJIO</div>
          <div class="prod-price-section">
            <span class="prod-sp">₹1,299</span>
            <span class="prod-cp">₹2,499</span>
          </div>
          <div class="rilrtl-products-image__container">
            <img src="https://assets.ajio.com/product.jpg" />
          </div>
          <nav>
            <div class="breadcrumb">
              <a href="/men">Men</a>
              <a href="/men/shirts">Shirts</a>
            </div>
          </nav>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).not.toBeNull();
      expect(result?.name).toBe('AJIO Relaxed Fit Cotton Shirt');
      expect(result?.price).toBe(129900);
      expect(result?.originalPrice).toBe(249900);
      expect(result?.image).toBe('https://assets.ajio.com/product.jpg');
      expect(result?.category).toBe('Shirts');
      expect(result?.inStock).toBe(true);
    });

    it('extracts title without brand duplication', () => {
      const doc = createDocument(`
        <html><body>
          <h1 class="prod-name">AJIO Relaxed Fit Shirt</h1>
          <div class="brand-name">AJIO</div>
          <span class="prod-sp">₹999</span>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).not.toBeNull();
      expect(result?.name).toBe('AJIO Relaxed Fit Shirt');
    });

    it('returns null when title is missing', () => {
      const doc = createDocument(`
        <html><body>
          <span class="prod-sp">₹1,299</span>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).toBeNull();
    });

    it('returns null when price is missing', () => {
      const doc = createDocument(`
        <html><body>
          <h1 class="prod-name">Test Product</h1>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).toBeNull();
    });

    it('detects out-of-stock via CSS class', () => {
      const doc = createDocument(`
        <html><body>
          <h1 class="prod-name">Test Product</h1>
          <span class="prod-sp">₹999</span>
          <div class="out-of-stock">Out of Stock</div>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).not.toBeNull();
      expect(result?.inStock).toBe(false);
    });

    it('detects out-of-stock via sold-out class', () => {
      const doc = createDocument(`
        <html><body>
          <h1 class="prod-name">Test Product</h1>
          <span class="prod-sp">₹999</span>
          <div class="sold-out">Sold Out</div>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).not.toBeNull();
      expect(result?.inStock).toBe(false);
    });

    it('detects out-of-stock via text content', () => {
      const doc = createDocument(`
        <html><body>
          <h1 class="prod-name">Test Product</h1>
          <span class="prod-sp">₹999</span>
          <p>This item is currently Out of Stock</p>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).not.toBeNull();
      expect(result?.inStock).toBe(false);
    });

    it('uses alternative title selectors', () => {
      const doc = createDocument(`
        <html><body>
          <h1 class="product-title-class">Alt Title Product</h1>
          <span class="prod-sp">₹599</span>
        </body></html>
      `);

      // h1[class*="product-title"] should match
      const result = extractor.extractByCss(doc);
      expect(result).not.toBeNull();
      expect(result?.name).toBe('Alt Title Product');
    });
  });
});
