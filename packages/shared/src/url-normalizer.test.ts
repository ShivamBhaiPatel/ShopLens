import { describe, it, expect } from 'vitest';
import { normalizeUrl, detectPlatform } from './url-normalizer';

describe('detectPlatform', () => {
  it('detects amazon.in', () => {
    expect(detectPlatform('https://www.amazon.in/dp/B09XYZ1234')).toBe('amazon');
    expect(detectPlatform('https://amazon.in/dp/B09XYZ1234')).toBe('amazon');
  });

  it('detects flipkart.com', () => {
    expect(detectPlatform('https://www.flipkart.com/some-product/p/itm123abc')).toBe('flipkart');
  });

  it('detects myntra.com', () => {
    expect(detectPlatform('https://www.myntra.com/buy/tshirt/12345/')).toBe('myntra');
  });

  it('detects croma.com', () => {
    expect(detectPlatform('https://www.croma.com/p/something')).toBe('croma');
  });

  it('returns null for unknown domains', () => {
    expect(detectPlatform('https://www.unknown.com/product')).toBeNull();
  });

  it('returns null for invalid URLs', () => {
    expect(detectPlatform('not-a-url')).toBeNull();
  });
});

describe('normalizeUrl', () => {
  describe('amazon', () => {
    it('strips query params from /dp/ URLs', () => {
      expect(normalizeUrl(
        'https://www.amazon.in/Some-Product/dp/B09XYZ1234/ref=sr_1_1?keywords=test&qid=123',
        'amazon',
      )).toBe('https://www.amazon.in/dp/B09XYZ1234');
    });

    it('strips query params from /gp/product/ URLs', () => {
      expect(normalizeUrl(
        'https://www.amazon.in/gp/product/B09XYZ1234?tag=affiliate',
        'amazon',
      )).toBe('https://www.amazon.in/gp/product/B09XYZ1234');
    });

    it('keeps full path when no ASIN pattern found', () => {
      expect(normalizeUrl(
        'https://www.amazon.in/deals?ref=nav',
        'amazon',
      )).toBe('https://www.amazon.in/deals');
    });
  });

  describe('flipkart', () => {
    it('keeps /p/itm identifier and strips the rest', () => {
      expect(normalizeUrl(
        'https://www.flipkart.com/apple-iphone/p/itm1234abcdef?pid=MOB123&lid=LSTMOB',
        'flipkart',
      )).toBe('https://www.flipkart.com/apple-iphone/p/itm1234abcdef');
    });
  });

  describe('myntra', () => {
    it('normalizes /buy/ pattern URLs', () => {
      expect(normalizeUrl(
        'https://www.myntra.com/buy/nike-tshirt/12345/extra-stuff',
        'myntra',
      )).toBe('https://www.myntra.com/buy/nike-tshirt/12345');
    });

    it('normalizes /id/buy pattern URLs', () => {
      expect(normalizeUrl(
        'https://www.myntra.com/67890/buy?size=M',
        'myntra',
      )).toBe('https://www.myntra.com/67890/buy');
    });
  });

  describe('generic platforms', () => {
    it('strips query params for croma', () => {
      expect(normalizeUrl(
        'https://www.croma.com/p/some-product?ref=home',
        'croma',
      )).toBe('https://www.croma.com/p/some-product');
    });

    it('strips query params for meesho', () => {
      expect(normalizeUrl(
        'https://www.meesho.com/product/abc?utm=campaign',
        'meesho',
      )).toBe('https://www.meesho.com/product/abc');
    });
  });

  it('returns original string for invalid URLs', () => {
    expect(normalizeUrl('not-a-url', 'amazon')).toBe('not-a-url');
  });
});
