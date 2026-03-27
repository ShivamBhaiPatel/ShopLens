import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { MeeshoExtractor, parseIndianPrice, extractMeeshoProductId } from './meesho';

// Mock wxt/sandbox
vi.mock('wxt/sandbox', () => ({
  defineContentScript: vi.fn(),
}));

// Mock telemetry
vi.mock('../../lib/telemetry', () => ({
  reportExtractionFailure: vi.fn(),
}));

function createDocument(html: string): Document {
  const dom = new JSDOM(html, { url: 'https://www.meesho.com/product/p/abc123' });
  return dom.window.document;
}

describe('parseIndianPrice', () => {
  it('parses standard price format', () => {
    expect(parseIndianPrice('₹399')).toBe(39900);
  });

  it('parses price with commas', () => {
    expect(parseIndianPrice('₹1,299')).toBe(129900);
  });

  it('parses price with Rs prefix', () => {
    expect(parseIndianPrice('Rs. 599')).toBe(59900);
  });

  it('parses large Indian format price', () => {
    expect(parseIndianPrice('₹12,499')).toBe(1249900);
  });

  it('parses simple number', () => {
    expect(parseIndianPrice('249')).toBe(24900);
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
});

describe('extractMeeshoProductId', () => {
  it('extracts product ID from /p/ URL pattern', () => {
    expect(extractMeeshoProductId('https://www.meesho.com/product-name/p/abc123')).toBe('abc123');
  });

  it('extracts numeric product ID', () => {
    expect(extractMeeshoProductId('https://www.meesho.com/some-item/p/456789')).toBe('456789');
  });

  it('extracts product ID from productId query param', () => {
    expect(extractMeeshoProductId('https://www.meesho.com/product?productId=xyz789')).toBe('xyz789');
  });

  it('returns null for non-product URL', () => {
    expect(extractMeeshoProductId('https://www.meesho.com/category/clothing')).toBeNull();
  });

  it('returns null for empty URL', () => {
    expect(extractMeeshoProductId('')).toBeNull();
  });
});

describe('MeeshoExtractor', () => {
  let extractor: MeeshoExtractor;

  beforeEach(() => {
    extractor = new MeeshoExtractor();
  });

  describe('JSON-LD parsing', () => {
    it('extracts product data from JSON-LD', () => {
      const doc = createDocument(`
        <html><head>
          <script type="application/ld+json">
            {
              "@type": "Product",
              "name": "Meesho Women Kurti Set",
              "image": "https://images.meesho.com/images/product.jpg",
              "offers": {
                "price": "399",
                "availability": "https://schema.org/InStock"
              }
            }
          </script>
        </head><body></body></html>
      `);

      const result = extractor.extract(doc);
      expect(result.source).toBe('jsonld');
      expect(result.product).not.toBeNull();
      expect(result.product?.name).toBe('Meesho Women Kurti Set');
      expect(result.product?.price).toBe(39900);
      expect(result.product?.image).toBe('https://images.meesho.com/images/product.jpg');
      expect(result.product?.inStock).toBe(true);
    });

    it('handles JSON-LD with OutOfStock', () => {
      const doc = createDocument(`
        <html><head>
          <script type="application/ld+json">
            {
              "@type": "Product",
              "name": "Test Product",
              "offers": {
                "price": "299",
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

    it('handles JSON-LD in @graph array', () => {
      const doc = createDocument(`
        <html><head>
          <script type="application/ld+json">
            {
              "@graph": [
                { "@type": "BreadcrumbList" },
                {
                  "@type": "Product",
                  "name": "Graph Product",
                  "offers": { "price": "599" }
                }
              ]
            }
          </script>
        </head><body></body></html>
      `);

      const result = extractor.extract(doc);
      expect(result.source).toBe('jsonld');
      expect(result.product?.name).toBe('Graph Product');
    });
  });

  describe('CSS fallback extraction', () => {
    it('extracts product data from CSS selectors', () => {
      const doc = createDocument(`
        <html><body>
          <h1 class="ProductDescription__productTitle">Women Printed Kurti</h1>
          <h4 class="ProductPrice">₹399</h4>
          <span class="StrikedPrice-class">₹799</span>
          <div class="ProductImage">
            <img src="https://images.meesho.com/product.jpg" />
          </div>
          <div>
            <a class="Breadcrumb-link">Home</a>
            <a class="Breadcrumb-link">Women</a>
            <a class="Breadcrumb-link">Kurtis</a>
          </div>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).not.toBeNull();
      expect(result?.name).toBe('Women Printed Kurti');
      expect(result?.price).toBe(39900);
      expect(result?.originalPrice).toBe(79900);
      expect(result?.image).toBe('https://images.meesho.com/product.jpg');
      expect(result?.category).toBe('Kurtis');
      expect(result?.inStock).toBe(true);
    });

    it('returns null when title is missing', () => {
      const doc = createDocument(`
        <html><body>
          <h4 class="ProductPrice">₹399</h4>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).toBeNull();
    });

    it('returns null when price is missing', () => {
      const doc = createDocument(`
        <html><body>
          <h1 class="ProductDescription__productTitle">Test Product</h1>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).toBeNull();
    });

    it('detects out-of-stock via CSS class', () => {
      const doc = createDocument(`
        <html><body>
          <h1 class="ProductDescription__productTitle">Test Product</h1>
          <h4 class="ProductPrice">₹399</h4>
          <div class="OutOfStock">Out of Stock</div>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).not.toBeNull();
      expect(result?.inStock).toBe(false);
    });

    it('detects out-of-stock via text content', () => {
      const doc = createDocument(`
        <html><body>
          <h1 class="ProductDescription__productTitle">Test Product</h1>
          <h4 class="ProductPrice">₹399</h4>
          <p>This item is Out of Stock</p>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).not.toBeNull();
      expect(result?.inStock).toBe(false);
    });

    it('handles alternative price selectors', () => {
      const doc = createDocument(`
        <html><body>
          <span class="ProductTitle-span">Alt Title</span>
          <span class="DiscountedPrice-span">₹249</span>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).not.toBeNull();
      expect(result?.name).toBe('Alt Title');
      expect(result?.price).toBe(24900);
    });

    it('works without optional fields', () => {
      const doc = createDocument(`
        <html><body>
          <h1 class="ProductDescription__productTitle">Simple Product</h1>
          <h4 class="ProductPrice">₹199</h4>
        </body></html>
      `);

      const result = extractor.extractByCss(doc);
      expect(result).not.toBeNull();
      expect(result?.name).toBe('Simple Product');
      expect(result?.price).toBe(19900);
      expect(result?.originalPrice).toBeUndefined();
      expect(result?.image).toBeUndefined();
      expect(result?.category).toBeUndefined();
    });
  });
});
