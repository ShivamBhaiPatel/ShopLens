import type { Platform } from './types';

export const PLATFORMS = ['amazon', 'flipkart', 'myntra', 'croma', 'ajio', 'meesho', 'nykaa', 'tatacliq'] as const;

export const PLATFORM_DOMAINS: Record<Platform, string[]> = {
  amazon: ['www.amazon.in', 'amazon.in'],
  flipkart: ['www.flipkart.com', 'flipkart.com'],
  myntra: ['www.myntra.com', 'myntra.com'],
  croma: ['www.croma.com', 'croma.com'],
  ajio: ['www.ajio.com', 'ajio.com'],
  meesho: ['www.meesho.com', 'meesho.com'],
  nykaa: ['www.nykaa.com', 'nykaa.com'],
  tatacliq: ['www.tatacliq.com', 'tatacliq.com'],
};

export const PRODUCT_URL_PATTERNS: Record<Platform, RegExp[]> = {
  amazon: [/\/dp\/[A-Z0-9]{10}/, /\/gp\/product\/[A-Z0-9]{10}/],
  flipkart: [/\/p\/itm[a-zA-Z0-9]+/, /\/product-[^/]+\/p\/itm/],
  myntra: [/\/buy\/.*\/\d+\//, /\/\d+\/buy/],
  croma: [/\/p\//],
  ajio: [/\/p\//],
  meesho: [/\/product\//],
  nykaa: [/\/p\//],
  tatacliq: [/\/p\//],
};

export const PRICE_BOUNDS = {
  MIN_PAISE: 100,
  MAX_PAISE: 10_000_000_00,
} as const;

export const EVENT_BATCH = {
  MAX_SIZE: 10,
  FLUSH_INTERVAL_MS: 30_000,
} as const;

export const API_BASE_URL = 'https://api.shoplens.in';
export const API_VERSION = 'v1';

export const JWT_CONFIG = {
  ACCESS_TOKEN_EXPIRY: '15m',
  REFRESH_TOKEN_EXPIRY: '7d',
} as const;

export const SELECTOR_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export const TELEMETRY_BATCH = {
  MAX_SIZE: 20,
  FLUSH_INTERVAL_MS: 60_000,
} as const;
