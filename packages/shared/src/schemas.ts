import { z } from 'zod';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PINCODE_REGEX = /^\d{6}$/;

export const platformSchema = z.enum([
  'amazon', 'flipkart', 'myntra', 'croma', 'ajio', 'meesho', 'nykaa', 'tatacliq',
]);

export const eventTypeSchema = z.enum([
  'product_view', 'cart_add', 'cart_remove', 'price_change', 'purchase',
]);

export const telemetryTypeSchema = z.enum([
  'extraction_failure', 'selector_miss', 'jsonld_parse_error', 'network_error',
]);

export const productDataSchema = z.object({
  name: z.string().min(1),
  price: z.number().int().min(100).max(10_000_000_00),
  originalPrice: z.number().int().min(100).max(10_000_000_00).optional(),
  category: z.string().optional(),
  image: z.string().url().optional(),
  inStock: z.boolean().optional(),
  deliveryEstimate: z.string().optional(),
  bankOffers: z.array(z.string()).optional(),
  platformProductId: z.string().optional(),
});

export const geoDataSchema = z.object({
  pincode: z.string().regex(PINCODE_REGEX, 'Must be a 6-digit pincode').optional(),
  city: z.string().optional(),
});

export const productEventSchema = z.object({
  clientEventId: z.string().regex(UUID_REGEX, 'Must be a valid UUIDv4'),
  clientSessionId: z.string().regex(UUID_REGEX, 'Must be a valid UUIDv4'),
  type: eventTypeSchema,
  platform: platformSchema,
  url: z.string().startsWith('https://'),
  product: productDataSchema,
  geo: geoDataSchema.optional(),
  timestamp: z.string().datetime(),
});

export const eventBatchSchema = z.object({
  events: z.array(productEventSchema).min(1).max(10),
});

export const cartItemSchema = z.object({
  platform: platformSchema,
  productUrl: z.string().startsWith('https://'),
  product: productDataSchema,
  addedAt: z.string().datetime(),
  quantity: z.number().int().min(1),
});

export const priceAlertSchema = z.object({
  id: z.string().min(1),
  platform: platformSchema,
  productUrl: z.string().startsWith('https://'),
  productName: z.string().min(1),
  currentPrice: z.number().int().min(100).max(10_000_000_00),
  targetPrice: z.number().int().min(100).max(10_000_000_00),
  createdAt: z.string().datetime(),
  triggered: z.boolean(),
});

export const telemetryEventSchema = z.object({
  type: telemetryTypeSchema,
  platform: platformSchema,
  url: z.string().startsWith('https://'),
  details: z.string(),
  timestamp: z.string().datetime(),
  extensionVersion: z.string().min(1),
});

export const telemetryBatchSchema = z.object({
  events: z.array(telemetryEventSchema).min(1).max(20),
});

export const priceSignalSchema = z.object({
  platform: platformSchema,
  platformProductId: z.string().min(1),
  productName: z.string().min(1),
  price: z.number().int().min(100).max(10_000_000_00),
  originalPrice: z.number().int().min(100).max(10_000_000_00).optional(),
  inStock: z.boolean().optional(),
  pincode: z.string().regex(PINCODE_REGEX).optional(),
  capturedAt: z.string().datetime(),
});

export const authTokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresAt: z.number().int().positive(),
});

export const consentPreferencesSchema = z.object({
  enabledPlatforms: z.array(platformSchema).min(1),
  dataCollectionEnabled: z.boolean(),
  anonymizedSharingEnabled: z.boolean(),
  updatedAt: z.string().datetime(),
});

export const priceHistoryPointSchema = z.object({
  price: z.number().int().min(100).max(10_000_000_00),
  capturedAt: z.string().datetime(),
});

export const priceHistorySummarySchema = z.object({
  history: z.array(priceHistoryPointSchema),
  lowest: z.number().int().min(0),
  highest: z.number().int().min(0),
  average: z.number().int().min(0),
  current: z.number().int().min(0),
  lowestDate: z.string().datetime(),
  highestDate: z.string().datetime(),
});

export const dealScoreLabelSchema = z.enum(['great', 'good', 'average', 'overpriced', 'unknown']);

export const dealScoreSchema = z.object({
  score: z.number().int().min(0).max(100),
  label: dealScoreLabelSchema,
  reasons: z.array(z.string()),
  currentPrice: z.number().int().min(0),
  averagePrice: z.number().int().min(0),
  lowestPrice: z.number().int().min(0),
  highestPrice: z.number().int().min(0),
  percentBelowAverage: z.number(),
  percentAboveLowest: z.number(),
});

export const wishlistItemSchema = z.object({
  id: z.string().min(1),
  platform: platformSchema,
  platformProductId: z.string().min(1),
  productName: z.string().min(1),
  productUrl: z.string().startsWith('https://'),
  image: z.string().url().optional(),
  priceWhenAdded: z.number().int().min(100).max(10_000_000_00),
  currentPrice: z.number().int().min(100).max(10_000_000_00).optional(),
  category: z.string().optional(),
  tags: z.array(z.string()).default([]),
  createdAt: z.string().datetime(),
});

export const createWishlistItemSchema = z.object({
  platform: platformSchema,
  platformProductId: z.string().min(1),
  productName: z.string().min(1),
  productUrl: z.string().startsWith('https://'),
  image: z.string().url().optional(),
  priceWhenAdded: z.number().int().min(100).max(10_000_000_00),
  category: z.string().optional(),
  tags: z.array(z.string()).default([]),
});

export const updateWishlistTagsSchema = z.object({
  tags: z.array(z.string().min(1).max(50)).max(20),
});

export const suggestCouponSchema = z.object({
  platform: platformSchema,
  code: z.string().min(1).max(50),
  description: z.string().min(1).max(200),
  discount: z.string().min(1).max(100),
});

export const couponSchema = z.object({
  id: z.string().min(1),
  platform: platformSchema,
  code: z.string().min(1),
  description: z.string().min(1),
  discount: z.string().min(1),
  minOrder: z.number().int().min(0).optional(),
  maxDiscount: z.number().int().min(0).optional(),
  category: z.string().optional(),
  validUntil: z.string().datetime().optional(),
  verified: z.boolean(),
  usageCount: z.number().int().min(0),
});

// Inferred types — consumers can use these instead of manual types
export type PlatformInferred = z.infer<typeof platformSchema>;
export type EventTypeInferred = z.infer<typeof eventTypeSchema>;
export type ProductDataInferred = z.infer<typeof productDataSchema>;
export type GeoDataInferred = z.infer<typeof geoDataSchema>;
export type ProductEventInferred = z.infer<typeof productEventSchema>;
export type EventBatchInferred = z.infer<typeof eventBatchSchema>;
export type CartItemInferred = z.infer<typeof cartItemSchema>;
export type PriceAlertInferred = z.infer<typeof priceAlertSchema>;
export type TelemetryEventInferred = z.infer<typeof telemetryEventSchema>;
export type TelemetryBatchInferred = z.infer<typeof telemetryBatchSchema>;
export type PriceSignalInferred = z.infer<typeof priceSignalSchema>;
export type AuthTokensInferred = z.infer<typeof authTokensSchema>;
export type ConsentPreferencesInferred = z.infer<typeof consentPreferencesSchema>;
export type PriceHistoryPointInferred = z.infer<typeof priceHistoryPointSchema>;
export type PriceHistorySummaryInferred = z.infer<typeof priceHistorySummarySchema>;
export type DealScoreLabelInferred = z.infer<typeof dealScoreLabelSchema>;
export type DealScoreInferred = z.infer<typeof dealScoreSchema>;
export type WishlistItemInferred = z.infer<typeof wishlistItemSchema>;
export type CreateWishlistItemInferred = z.infer<typeof createWishlistItemSchema>;
export type UpdateWishlistTagsInferred = z.infer<typeof updateWishlistTagsSchema>;
export type SuggestCouponInferred = z.infer<typeof suggestCouponSchema>;
export type CouponInferred = z.infer<typeof couponSchema>;
