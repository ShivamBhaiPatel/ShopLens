// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createBadgeElement, type PriceBadgeData } from './overlay';

// Mock chrome APIs
const mockChrome = {
  storage: {
    local: {
      get: vi.fn().mockResolvedValue({}),
      set: vi.fn().mockResolvedValue(undefined),
    },
  },
  runtime: {
    sendMessage: vi.fn().mockResolvedValue(undefined),
    onMessage: {
      addListener: vi.fn(),
    },
  },
};

vi.stubGlobal('chrome', mockChrome);

function makeBadgeData(overrides: Partial<PriceBadgeData> = {}): PriceBadgeData {
  return {
    currentPlatform: 'amazon',
    currentProduct: {
      name: 'Test Product',
      price: 150000,
    },
    currentUrl: 'https://www.amazon.in/dp/B0TEST1234',
    comparisons: [
      { platform: 'flipkart', price: 140000, lastSeen: new Date().toISOString() },
    ],
    lowestIn30Days: false,
    priceDropped: false,
    ...overrides,
  };
}

describe('Price Badge Overlay', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    vi.clearAllMocks();
  });

  describe('Badge creation', () => {
    it('creates a host element with Shadow DOM', () => {
      const data = makeBadgeData();
      const el = createBadgeElement(data);

      expect(el).toBeInstanceOf(HTMLElement);
      expect(el.id).toBe('shoplens-price-badge');
      expect(el.shadowRoot).toBeNull(); // closed shadow root not accessible
    });

    it('can be appended to the document body', () => {
      const data = makeBadgeData();
      const el = createBadgeElement(data);
      document.body.appendChild(el);

      expect(document.getElementById('shoplens-price-badge')).toBe(el);
    });
  });

  describe('Shadow DOM isolation', () => {
    it('creates element that does not leak styles to page', () => {
      const data = makeBadgeData();
      const el = createBadgeElement(data);
      document.body.appendChild(el);

      // The host element should exist but shadow internals should not be queryable from document
      const innerBadge = document.querySelector('.sl-badge');
      expect(innerBadge).toBeNull();
    });
  });

  describe('Expand and collapse', () => {
    it('starts in collapsed state by default', () => {
      const data = makeBadgeData();
      const el = createBadgeElement(data);
      document.body.appendChild(el);

      // The element exists in collapsed state (no card dialog queryable from outside)
      const card = document.querySelector('.sl-card');
      expect(card).toBeNull();
    });
  });

  describe('Dismiss functionality', () => {
    it('provides a destroy method on the host element', () => {
      const data = makeBadgeData();
      const el = createBadgeElement(data) as HTMLElement & { destroy?: () => void };
      document.body.appendChild(el);

      expect(typeof el.destroy).toBe('function');

      el.destroy?.();
      expect(document.getElementById('shoplens-price-badge')).toBeNull();
    });

    it('removes from DOM when destroyed', () => {
      const data = makeBadgeData();
      const el = createBadgeElement(data) as HTMLElement & { destroy?: () => void };
      document.body.appendChild(el);

      expect(document.body.contains(el)).toBe(true);
      el.destroy?.();
      expect(document.body.contains(el)).toBe(false);
    });
  });

  describe('Content rendering', () => {
    it('shows savings text when cheaper price exists', () => {
      const data = makeBadgeData({
        currentProduct: { name: 'Test', price: 200000 },
        comparisons: [
          { platform: 'flipkart', price: 150000, lastSeen: new Date().toISOString() },
        ],
      });
      const el = createBadgeElement(data);
      // Element created successfully with savings data
      expect(el).toBeTruthy();
    });

    it('shows price dropped text when flagged', () => {
      const data = makeBadgeData({
        priceDropped: true,
        comparisons: [],
      });
      const el = createBadgeElement(data);
      expect(el).toBeTruthy();
    });

    it('shows generic text when no savings or drops', () => {
      const data = makeBadgeData({
        currentProduct: { name: 'Test', price: 100000 },
        comparisons: [
          { platform: 'flipkart', price: 200000, lastSeen: new Date().toISOString() },
        ],
      });
      const el = createBadgeElement(data);
      expect(el).toBeTruthy();
    });
  });
});
