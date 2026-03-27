export type Platform = 'amazon' | 'flipkart' | 'myntra' | 'croma' | 'ajio' | 'meesho' | 'nykaa' | 'tatacliq';

export type EventType = 'product_view' | 'cart_add' | 'cart_remove' | 'price_change' | 'purchase';

export interface ProductData {
  name: string;
  price: number;
  originalPrice?: number;
  category?: string;
  image?: string;
  inStock?: boolean;
  deliveryEstimate?: string;
  bankOffers?: string[];
  platformProductId?: string;
}

export interface GeoData {
  pincode?: string;
  city?: string;
}

export interface ProductEvent {
  clientEventId: string;
  clientSessionId: string;
  type: EventType;
  platform: Platform;
  url: string;
  product: ProductData;
  geo?: GeoData;
  timestamp: string;
}

export interface EventBatch {
  events: ProductEvent[];
}

export interface CartItem {
  platform: Platform;
  productUrl: string;
  product: ProductData;
  addedAt: string;
  quantity: number;
}

export interface PriceAlert {
  id: string;
  platform: Platform;
  productUrl: string;
  productName: string;
  currentPrice: number;
  targetPrice: number;
  createdAt: string;
  triggered: boolean;
}

export interface TelemetryEvent {
  type: 'extraction_failure' | 'selector_miss' | 'jsonld_parse_error' | 'network_error';
  platform: Platform;
  url: string;
  details: string;
  timestamp: string;
  extensionVersion: string;
}

export interface TelemetryBatch {
  events: TelemetryEvent[];
}

export interface PriceSignal {
  platform: Platform;
  platformProductId: string;
  productName: string;
  price: number;
  originalPrice?: number;
  inStock?: boolean;
  pincode?: string;
  capturedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface ConsentPreferences {
  enabledPlatforms: Platform[];
  dataCollectionEnabled: boolean;
  anonymizedSharingEnabled: boolean;
  updatedAt: string;
}

export interface PriceHistoryPoint {
  price: number;
  capturedAt: string;
}

export interface PriceHistorySummary {
  history: PriceHistoryPoint[];
  lowest: number;
  highest: number;
  average: number;
  current: number;
  lowestDate: string;
  highestDate: string;
}

export interface DealScore {
  score: number; // 0-100
  label: 'great' | 'good' | 'average' | 'overpriced' | 'unknown';
  reasons: string[];
  currentPrice: number;
  averagePrice: number;
  lowestPrice: number;
  highestPrice: number;
  percentBelowAverage: number;
  percentAboveLowest: number;
}

export interface WishlistItem {
  id: string;
  platform: Platform;
  platformProductId: string;
  productName: string;
  productUrl: string;
  image?: string;
  priceWhenAdded: number;
  currentPrice?: number;
  category?: string;
  tags: string[];
  createdAt: string;
}

export interface Coupon {
  id: string;
  platform: Platform;
  code: string;
  description: string;
  discount: string;
  minOrder?: number;
  maxDiscount?: number;
  category?: string;
  validUntil?: string;
  verified: boolean;
  usageCount: number;
}
