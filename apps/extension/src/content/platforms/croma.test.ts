import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { CromaExtractor, parseIndianPrice, extractCromaProductId } from './croma';

vi.mock('wxt/sandbox', () => ({
  defineContentScript: vi.fn(),
}));

vi.mock('../../lib/telemetry', () => ({
  reportExtractionFailure: vi.fn(),
}));

function createDoc(html: string): Document {
  const dom = new JSDOM(html, { url: 'https://www.croma.com/samsung-tv/p/123456' });
  return dom.window.document;
}

describe('parseIndianPrice', () => {
  it('parses ₹49,990', () => {
    expect(parseIndianPrice('₹49,990')).toBe(4999000);
  });

  it('parses plain number', () => {
    expect(parseIndianPrice('1999')).toBe(199900);
  });

  it('returns null for garbage', () => {
    expect(parseIndianPrice('abc')).toBeNull();
  });
});

describe('extractCromaProductId', () => {
  it('extracts from /p/123456', () => {
    expect(extractCromaProductId('https://www.croma.com/samsung-tv/p/123456')).toBe('123456');
  });

  it('returns null for non-product URL', () => {
    expect(extractCromaProductId('https://www.croma.com/televisions')).toBeNull();
  });
});

describe('CromaExtractor', () => {
  let extractor: CromaExtractor;

  beforeEach(() => {
    extractor = new CromaExtractor();
  });

  it('extracts from JSON-LD', () => {
    const doc = createDoc(`
      <html><head>
        <script type="application/ld+json">
          {
            "@type": "Product",
            "name": "Samsung 55 inch TV",
            "offers": { "price": "54990", "availability": "https://schema.org/InStock" },
            "image": "https://img.croma.com/tv.jpg"
          }
        </script>
      </head><body></body></html>
    `);

    const result = extractor.extract(doc);
    expect(result.source).toBe('jsonld');
    expect(result.product!.name).toBe('Samsung 55 inch TV');
    expect(result.product!.price).toBe(5499000);
  });

  it('falls back to CSS extraction', () => {
    const doc = createDoc(`
      <html><body>
        <h1 class="pd-title">LG Washing Machine</h1>
        <span class="new-price">₹32,990</span>
        <span class="old-price">₹39,990</span>
        <img class="product-img" src="https://img.croma.com/lg.jpg" />
        <ul class="breadcrumb"><li><a>Home</a></li><li><a>Appliances</a></li></ul>
      </body></html>
    `);

    const result = extractor.extract(doc);
    expect(result.source).toBe('css');
    expect(result.product!.name).toBe('LG Washing Machine');
    expect(result.product!.price).toBe(3299000);
    expect(result.product!.originalPrice).toBe(3999000);
    expect(result.product!.image).toBe('https://img.croma.com/lg.jpg');
    expect(result.product!.category).toBe('Appliances');
    expect(result.product!.inStock).toBe(true);
  });

  it('detects out of stock', () => {
    const doc = createDoc(`
      <html><body>
        <h1 class="pd-title">Sony Headphones</h1>
        <span class="new-price">₹2,999</span>
        <div class="out-of-stock">Out of Stock</div>
      </body></html>
    `);

    const result = extractor.extract(doc);
    expect(result.product!.inStock).toBe(false);
  });

  it('detects sold out via text', () => {
    const doc = createDoc(`
      <html><body>
        <h1 class="pd-title">Bose Speaker</h1>
        <span class="new-price">₹9,990</span>
        <div>Sold Out</div>
      </body></html>
    `);

    const result = extractor.extract(doc);
    expect(result.product!.inStock).toBe(false);
  });

  it('returns null when no data found', () => {
    const doc = createDoc('<html><body><p>Empty</p></body></html>');
    const result = extractor.extract(doc);
    expect(result.source).toBe('none');
    expect(result.product).toBeNull();
  });
});
