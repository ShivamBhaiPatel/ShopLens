import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { MyntraExtractor, parseIndianPrice, extractMyntraProductId } from './myntra';

// Mock wxt/sandbox
vi.mock('wxt/sandbox', () => ({
  defineContentScript: vi.fn(),
}));

// Mock telemetry
vi.mock('../../lib/telemetry', () => ({
  reportExtractionFailure: vi.fn(),
}));

function createDoc(html: string): Document {
  const dom = new JSDOM(html, { url: 'https://www.myntra.com/buy/nike-shoes/12345/buy' });
  return dom.window.document;
}

describe('parseIndianPrice', () => {
  it('parses ₹1,299', () => {
    expect(parseIndianPrice('₹1,299')).toBe(129900);
  });

  it('parses Rs. 24,990', () => {
    expect(parseIndianPrice('Rs. 24,990')).toBe(2499000);
  });

  it('parses plain number', () => {
    expect(parseIndianPrice('999')).toBe(99900);
  });

  it('returns null for empty string', () => {
    expect(parseIndianPrice('')).toBeNull();
  });

  it('returns null for zero', () => {
    expect(parseIndianPrice('₹0')).toBeNull();
  });
});

describe('extractMyntraProductId', () => {
  it('extracts from /12345/buy pattern', () => {
    expect(extractMyntraProductId('https://www.myntra.com/12345/buy')).toBe('12345');
  });

  it('extracts from /buy/brand/12345/ pattern', () => {
    expect(extractMyntraProductId('https://www.myntra.com/buy/nike-shoes/12345/')).toBe('12345');
  });

  it('returns null for non-product URL', () => {
    expect(extractMyntraProductId('https://www.myntra.com/men-tshirts')).toBeNull();
  });
});

describe('MyntraExtractor', () => {
  let extractor: MyntraExtractor;

  beforeEach(() => {
    extractor = new MyntraExtractor();
  });

  it('extracts product data from JSON-LD', () => {
    const doc = createDoc(`
      <html><head>
        <script type="application/ld+json">
          {
            "@type": "Product",
            "name": "Nike Air Max",
            "offers": { "price": "4999", "availability": "https://schema.org/InStock" },
            "image": "https://img.myntra.com/shoe.jpg"
          }
        </script>
      </head><body></body></html>
    `);

    const result = extractor.extract(doc);
    expect(result.source).toBe('jsonld');
    expect(result.product).not.toBeNull();
    expect(result.product!.name).toBe('Nike Air Max');
    expect(result.product!.price).toBe(499900);
    expect(result.product!.inStock).toBe(true);
  });

  it('falls back to CSS extraction', () => {
    const doc = createDoc(`
      <html><body>
        <h1 class="pdp-title">Adidas Ultraboost</h1>
        <span class="pdp-price"><strong>₹12,999</strong></span>
        <span class="pdp-mrp"><s>₹17,999</s></span>
        <div class="image-grid-image"><img src="https://img.myntra.com/ultra.jpg" /></div>
        <div class="breadcrumbs-container"><a>Home</a><a>Shoes</a><a>Running</a></div>
        <div class="size-buttons-tipAnd498Container"></div>
      </body></html>
    `);

    const result = extractor.extract(doc);
    expect(result.source).toBe('css');
    expect(result.product).not.toBeNull();
    expect(result.product!.name).toBe('Adidas Ultraboost');
    expect(result.product!.price).toBe(1299900);
    expect(result.product!.originalPrice).toBe(1799900);
    expect(result.product!.image).toBe('https://img.myntra.com/ultra.jpg');
    expect(result.product!.category).toBe('Running');
    expect(result.product!.inStock).toBe(true);
  });

  it('returns null when no data found', () => {
    const doc = createDoc('<html><body><p>Empty page</p></body></html>');
    const result = extractor.extract(doc);
    expect(result.source).toBe('none');
    expect(result.product).toBeNull();
  });

  it('handles brand + title combination', () => {
    const doc = createDoc(`
      <html><body>
        <h1 class="pdp-title"><span class="pdp-name-brand">Nike</span> Air Max 90</h1>
        <span class="pdp-price"><strong>₹8,995</strong></span>
      </body></html>
    `);

    const result = extractor.extract(doc);
    expect(result.source).toBe('css');
    expect(result.product!.name).toContain('Nike');
  });
});
