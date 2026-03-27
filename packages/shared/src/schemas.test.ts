import { describe, it, expect } from 'vitest';
import {
  productDataSchema,
  productEventSchema,
  eventBatchSchema,
  telemetryEventSchema,
  telemetryBatchSchema,
  priceAlertSchema,
  cartItemSchema,
  consentPreferencesSchema,
  geoDataSchema,
  priceSignalSchema,
  authTokensSchema,
  platformSchema,
} from './schemas';

const validProduct = {
  name: 'Test Product',
  price: 2499000,
  originalPrice: 2999000,
  inStock: true,
};

const validEvent = {
  clientEventId: '550e8400-e29b-41d4-a716-446655440000',
  clientSessionId: '550e8400-e29b-41d4-a716-446655440001',
  type: 'product_view' as const,
  platform: 'amazon' as const,
  url: 'https://www.amazon.in/dp/B09XYZ1234',
  product: validProduct,
  timestamp: '2026-03-27T10:00:00Z',
};

describe('platformSchema', () => {
  it('accepts valid platforms', () => {
    expect(platformSchema.parse('amazon')).toBe('amazon');
    expect(platformSchema.parse('flipkart')).toBe('flipkart');
  });

  it('rejects invalid platforms', () => {
    expect(() => platformSchema.parse('ebay')).toThrow();
  });
});

describe('productDataSchema', () => {
  it('accepts valid product data', () => {
    expect(productDataSchema.parse(validProduct)).toEqual(validProduct);
  });

  it('rejects price below minimum', () => {
    expect(() => productDataSchema.parse({ ...validProduct, price: 50 })).toThrow();
  });

  it('rejects price above maximum', () => {
    expect(() => productDataSchema.parse({ ...validProduct, price: 10_000_000_01 })).toThrow();
  });

  it('rejects non-integer price', () => {
    expect(() => productDataSchema.parse({ ...validProduct, price: 99.5 })).toThrow();
  });

  it('rejects empty name', () => {
    expect(() => productDataSchema.parse({ ...validProduct, name: '' })).toThrow();
  });
});

describe('productEventSchema', () => {
  it('accepts valid event', () => {
    expect(productEventSchema.parse(validEvent)).toEqual(validEvent);
  });

  it('rejects invalid UUID for clientEventId', () => {
    expect(() => productEventSchema.parse({ ...validEvent, clientEventId: 'not-a-uuid' })).toThrow();
  });

  it('rejects non-https URL', () => {
    expect(() => productEventSchema.parse({ ...validEvent, url: 'http://amazon.in/dp/B123456789' })).toThrow();
  });

  it('rejects invalid timestamp', () => {
    expect(() => productEventSchema.parse({ ...validEvent, timestamp: 'not-a-date' })).toThrow();
  });
});

describe('eventBatchSchema', () => {
  it('accepts batch with 1-10 events', () => {
    expect(eventBatchSchema.parse({ events: [validEvent] })).toBeTruthy();
  });

  it('rejects empty batch', () => {
    expect(() => eventBatchSchema.parse({ events: [] })).toThrow();
  });

  it('rejects batch exceeding 10 events', () => {
    const events = Array.from({ length: 11 }, () => validEvent);
    expect(() => eventBatchSchema.parse({ events })).toThrow();
  });
});

describe('geoDataSchema', () => {
  it('accepts valid pincode', () => {
    expect(geoDataSchema.parse({ pincode: '400001' })).toEqual({ pincode: '400001' });
  });

  it('rejects invalid pincode', () => {
    expect(() => geoDataSchema.parse({ pincode: '12345' })).toThrow();
    expect(() => geoDataSchema.parse({ pincode: 'abcdef' })).toThrow();
  });
});

describe('telemetryEventSchema', () => {
  it('accepts valid telemetry event', () => {
    const event = {
      type: 'extraction_failure' as const,
      platform: 'flipkart' as const,
      url: 'https://www.flipkart.com/p/itm123',
      details: 'Selector not found',
      timestamp: '2026-03-27T10:00:00Z',
      extensionVersion: '1.0.0',
    };
    expect(telemetryEventSchema.parse(event)).toEqual(event);
  });
});

describe('telemetryBatchSchema', () => {
  it('rejects batch exceeding 20 events', () => {
    const event = {
      type: 'network_error' as const,
      platform: 'amazon' as const,
      url: 'https://www.amazon.in/dp/B123456789',
      details: 'timeout',
      timestamp: '2026-03-27T10:00:00Z',
      extensionVersion: '1.0.0',
    };
    const events = Array.from({ length: 21 }, () => event);
    expect(() => telemetryBatchSchema.parse({ events })).toThrow();
  });
});

describe('cartItemSchema', () => {
  it('accepts valid cart item', () => {
    const item = {
      platform: 'myntra' as const,
      productUrl: 'https://www.myntra.com/buy/tshirt/12345',
      product: validProduct,
      addedAt: '2026-03-27T10:00:00Z',
      quantity: 2,
    };
    expect(cartItemSchema.parse(item)).toEqual(item);
  });

  it('rejects zero quantity', () => {
    const item = {
      platform: 'myntra' as const,
      productUrl: 'https://www.myntra.com/buy/tshirt/12345',
      product: validProduct,
      addedAt: '2026-03-27T10:00:00Z',
      quantity: 0,
    };
    expect(() => cartItemSchema.parse(item)).toThrow();
  });
});

describe('priceAlertSchema', () => {
  it('accepts valid price alert', () => {
    const alert = {
      id: 'alert-1',
      platform: 'amazon' as const,
      productUrl: 'https://www.amazon.in/dp/B09XYZ1234',
      productName: 'Test Product',
      currentPrice: 2499000,
      targetPrice: 1999000,
      createdAt: '2026-03-27T10:00:00Z',
      triggered: false,
    };
    expect(priceAlertSchema.parse(alert)).toEqual(alert);
  });
});

describe('priceSignalSchema', () => {
  it('accepts valid price signal', () => {
    const signal = {
      platform: 'amazon' as const,
      platformProductId: 'B09XYZ1234',
      productName: 'Test Product',
      price: 2499000,
      capturedAt: '2026-03-27T10:00:00Z',
    };
    expect(priceSignalSchema.parse(signal)).toEqual(signal);
  });
});

describe('authTokensSchema', () => {
  it('accepts valid tokens', () => {
    const tokens = {
      accessToken: 'eyJhbGciOiJIUzI1NiJ9.test',
      refreshToken: 'refresh-token-value',
      expiresAt: 1711533600,
    };
    expect(authTokensSchema.parse(tokens)).toEqual(tokens);
  });

  it('rejects negative expiresAt', () => {
    expect(() => authTokensSchema.parse({
      accessToken: 'token',
      refreshToken: 'refresh',
      expiresAt: -1,
    })).toThrow();
  });
});

describe('consentPreferencesSchema', () => {
  it('accepts valid consent', () => {
    const consent = {
      enabledPlatforms: ['amazon' as const, 'flipkart' as const],
      dataCollectionEnabled: true,
      anonymizedSharingEnabled: false,
      updatedAt: '2026-03-27T10:00:00Z',
    };
    expect(consentPreferencesSchema.parse(consent)).toEqual(consent);
  });

  it('rejects empty enabledPlatforms', () => {
    expect(() => consentPreferencesSchema.parse({
      enabledPlatforms: [],
      dataCollectionEnabled: true,
      anonymizedSharingEnabled: false,
      updatedAt: '2026-03-27T10:00:00Z',
    })).toThrow();
  });
});
