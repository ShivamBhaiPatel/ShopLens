import { defineBackground } from 'wxt/sandbox';
import type { ProductEvent, EventBatch, AuthTokens, Platform, ConsentPreferences } from '@shoplens/shared';
import { EVENT_BATCH } from '@shoplens/shared';
import { postEvents, refreshToken, withRetry, NetworkError, AuthError } from '../lib/api';
import { storageGet, storageSet } from '../lib/storage';
import type { PriceBadgeData, PlatformComparison, BadgeExtras, PriceHistoryData, DealScoreData, CouponData } from '../content/overlay';

const ALARM_NAME = 'shoplens-flush';
const OFFLINE_QUEUE_KEY = 'offlineQueue';
const AUTH_TOKENS_KEY = 'authTokens';
const RECENT_PRICES_KEY = 'recentPrices';
const PRICE_HISTORY_CACHE_KEY = 'priceHistoryCache';
const COUPONS_CACHE_KEY = 'couponsCache';
const MAX_OFFLINE_BATCHES = 100;
const PRICE_HISTORY_TTL_MS = 60 * 60 * 1000; // 1 hour
const COUPONS_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

interface RecentPriceEntry {
  platform: Platform;
  productName: string;
  price: number;
  url: string;
  timestamp: string;
}

interface WishlistPayload {
  platform: Platform;
  platformProductId: string;
  productName: string;
  productUrl: string;
  image?: string;
  priceWhenAdded: number;
  category?: string;
}

interface CachedEntry<T> {
  data: T;
  cachedAt: number;
}

const DEAL_SCORE_CACHE_KEY = 'dealScoreCache';
const DEAL_SCORE_TTL_MS = 60 * 60 * 1000; // 1 hour

type ContentMessage =
  | { type: 'PRODUCT_EVENT'; payload: ProductEvent }
  | { type: 'GET_CONSENT'; platform: Platform }
  | { type: 'GET_QUEUE_STATUS' }
  | { type: 'FORCE_FLUSH' }
  | { type: 'CREATE_PRICE_ALERT'; payload: { platform: Platform; productUrl: string; productName: string; currentPrice: number } }
  | { type: 'EXPORT_DATA' }
  | { type: 'DELETE_DATA' }
  | { type: 'GET_PRICE_HISTORY'; platform: Platform; productId: string }
  | { type: 'GET_DEAL_SCORE'; platform: Platform; productId: string }
  | { type: 'ADD_TO_WISHLIST'; payload: WishlistPayload }
  | { type: 'REMOVE_FROM_WISHLIST'; payload: { id: string } }
  | { type: 'CHECK_WISHLIST'; platform: Platform; productId: string }
  | { type: 'GET_COUPONS'; platform: Platform }
  | { type: 'TRACK_COUPON_USED'; payload: { id: string } };

interface OfflineBatch {
  events: ProductEvent[];
  queuedAt: string;
}

export default defineBackground(() => {
  const eventQueue: ProductEvent[] = [];

  // --- Onboarding on install ---
  chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
      void chrome.tabs.create({
        url: chrome.runtime.getURL('/onboarding/index.html'),
      });
      console.debug('[ShopLens] Onboarding page opened for new install');
    }
  });

  // --- Price comparison helpers ---
  function normalizeForComparison(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 60);
  }

  async function getRecentPrices(): Promise<RecentPriceEntry[]> {
    return (await storageGet<RecentPriceEntry[]>(RECENT_PRICES_KEY)) ?? [];
  }

  async function saveRecentPrice(entry: RecentPriceEntry): Promise<void> {
    const prices = await getRecentPrices();
    // Deduplicate by platform + normalized name
    const norm = normalizeForComparison(entry.productName);
    const filtered = prices.filter(
      (p) => !(p.platform === entry.platform && normalizeForComparison(p.productName) === norm),
    );
    filtered.push(entry);
    // Keep only last 500 entries
    const trimmed = filtered.slice(-500);
    await storageSet(RECENT_PRICES_KEY, trimmed);
  }

  function findSimilarProducts(productName: string, excludePlatform: Platform, prices: RecentPriceEntry[]): RecentPriceEntry[] {
    const norm = normalizeForComparison(productName);
    if (norm.length < 10) return [];

    return prices.filter((p) => {
      if (p.platform === excludePlatform) return false;
      const otherNorm = normalizeForComparison(p.productName);
      // Check if a significant portion of words overlap
      const words = norm.match(/.{3,}/g) ?? [];
      const matchCount = words.filter((w) => otherNorm.includes(w)).length;
      return matchCount >= Math.max(2, words.length * 0.4);
    });
  }

  async function handleProductEventForBadge(event: ProductEvent, tabId: number): Promise<void> {
    // Check if onboarding is complete
    const onboardingComplete = await storageGet<boolean>('onboardingComplete');
    if (!onboardingComplete) return;

    // Check consent for this platform
    const consent = await storageGet<ConsentPreferences>('consent');
    if (!consent?.enabledPlatforms.includes(event.platform)) return;

    // Save this price
    await saveRecentPrice({
      platform: event.platform,
      productName: event.product.name,
      price: event.product.price,
      url: event.url,
      timestamp: event.timestamp,
    });

    // Find cross-platform comparisons
    const allPrices = await getRecentPrices();
    const similar = findSimilarProducts(event.product.name, event.platform, allPrices);

    const comparisons: PlatformComparison[] = similar.map((s) => ({
      platform: s.platform,
      price: s.price,
      url: s.url,
      lastSeen: s.timestamp,
    }));

    // Check for price drop (compare to last known price on same platform for same product)
    const norm = normalizeForComparison(event.product.name);
    const previousOnSamePlatform = allPrices.find(
      (p) =>
        p.platform === event.platform &&
        normalizeForComparison(p.productName) === norm &&
        p.price > event.product.price,
    );
    const priceDropped = !!previousOnSamePlatform;

    // Only show badge if there's useful info
    const hasCheaper = comparisons.some((c) => c.price < event.product.price);
    if (!hasCheaper && !priceDropped && comparisons.length === 0) return;

    const badgeData: PriceBadgeData = {
      currentPlatform: event.platform,
      currentProduct: event.product,
      currentUrl: event.url,
      comparisons,
      lowestIn30Days: false,
      priceDropped,
    };

    // Fetch extras in parallel: price history, coupons, wishlist status
    const extras: BadgeExtras = {};
    const productId = event.product.platformProductId;

    const extraPromises: Promise<void>[] = [];

    if (productId) {
      extraPromises.push(
        fetchPriceHistoryCached(event.platform, productId).then((ph) => {
          if (ph) {
            extras.priceHistory = ph;
            // Check if current price is lowest in 30 days
            if (ph.lowest > 0 && event.product.price <= ph.lowest) {
              badgeData.lowestIn30Days = true;
            }
          }
        }),
      );

      extraPromises.push(
        fetchDealScoreCached(event.platform, productId).then((ds) => {
          if (ds) {
            extras.dealScore = ds;
          }
        }),
      );

      extraPromises.push(
        checkWishlistStatus(event.platform, productId).then((ws) => {
          extras.inWishlist = ws.inWishlist;
          extras.wishlistId = ws.wishlistId;
        }),
      );
    }

    extraPromises.push(
      fetchCouponsCached(event.platform).then((coupons) => {
        if (coupons.length > 0) {
          extras.coupons = coupons;
        }
      }),
    );

    await Promise.allSettled(extraPromises);

    try {
      await chrome.tabs.sendMessage(tabId, {
        type: 'SHOW_PRICE_BADGE',
        payload: badgeData,
        extras,
      });
      console.debug('[ShopLens] Price badge data sent to tab', tabId);
    } catch (err) {
      console.debug('[ShopLens] Could not send badge to tab:', err);
    }
  }

  async function fetchPriceHistoryCached(platform: Platform, productId: string): Promise<PriceHistoryData | null> {
    const cacheKey = `${PRICE_HISTORY_CACHE_KEY}_${platform}_${productId}`;
    const cached = await storageGet<CachedEntry<PriceHistoryData>>(cacheKey);
    if (cached && Date.now() - cached.cachedAt < PRICE_HISTORY_TTL_MS) {
      return cached.data;
    }

    try {
      // Price history is a public endpoint, no auth needed
      const res = await fetch(`${API_BASE}/price-history/${platform}/${productId}?days=30`);
      if (!res.ok) return null;
      const json = await res.json() as { success: boolean; data?: PriceHistoryData };
      if (json.success && json.data) {
        await storageSet(cacheKey, { data: json.data, cachedAt: Date.now() });
        return json.data;
      }
      return null;
    } catch (err) {
      console.debug('[ShopLens] Failed to fetch price history:', err);
      return null;
    }
  }

  async function fetchDealScoreCached(platform: Platform, productId: string): Promise<DealScoreData | null> {
    const cacheKey = `${DEAL_SCORE_CACHE_KEY}_${platform}_${productId}`;
    const cached = await storageGet<CachedEntry<DealScoreData>>(cacheKey);
    if (cached && Date.now() - cached.cachedAt < DEAL_SCORE_TTL_MS) {
      return cached.data;
    }

    try {
      const res = await fetch(`${API_BASE}/price-history/${platform}/${productId}/deal-score`);
      if (!res.ok) return null;
      const json = await res.json() as { success: boolean; data?: DealScoreData };
      if (json.success && json.data) {
        await storageSet(cacheKey, { data: json.data, cachedAt: Date.now() });
        return json.data;
      }
      return null;
    } catch (err) {
      console.debug('[ShopLens] Failed to fetch deal score:', err);
      return null;
    }
  }

  async function fetchCouponsCached(platform: Platform): Promise<CouponData[]> {
    const cacheKey = `${COUPONS_CACHE_KEY}_${platform}`;
    const cached = await storageGet<CachedEntry<CouponData[]>>(cacheKey);
    if (cached && Date.now() - cached.cachedAt < COUPONS_TTL_MS) {
      return cached.data;
    }

    try {
      const res = await fetch(`${API_BASE}/coupons?platform=${platform}`);
      if (!res.ok) return [];
      const json = await res.json() as { success: boolean; data?: CouponData[] };
      if (json.success && json.data) {
        await storageSet(cacheKey, { data: json.data, cachedAt: Date.now() });
        return json.data;
      }
      return [];
    } catch (err) {
      console.debug('[ShopLens] Failed to fetch coupons:', err);
      return [];
    }
  }

  async function checkWishlistStatus(platform: Platform, productId: string): Promise<{ inWishlist: boolean; wishlistId?: string }> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) return { inWishlist: false };

    try {
      const res = await fetch(`${API_BASE}/wishlist/check?platform=${platform}&productId=${productId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) return { inWishlist: false };
      const json = await res.json() as { success: boolean; data?: { inWishlist: boolean; wishlistId: string | null } };
      if (json.success && json.data) {
        return { inWishlist: json.data.inWishlist, wishlistId: json.data.wishlistId ?? undefined };
      }
      return { inWishlist: false };
    } catch {
      return { inWishlist: false };
    }
  }

  const API_BASE = 'https://api.shoplens.in/v1';

  async function getValidAccessToken(): Promise<string | null> {
    const tokens = await storageGet<AuthTokens>(AUTH_TOKENS_KEY);
    if (!tokens) {
      return null;
    }

    if (Date.now() < tokens.expiresAt - 30_000) {
      return tokens.accessToken;
    }

    // Token expired or about to expire, refresh
    const newTokens = await refreshToken(tokens.refreshToken);
    if (!newTokens) {
      return null;
    }

    await storageSet(AUTH_TOKENS_KEY, newTokens);
    return newTokens.accessToken;
  }

  async function getOfflineQueue(): Promise<OfflineBatch[]> {
    return (await storageGet<OfflineBatch[]>(OFFLINE_QUEUE_KEY)) ?? [];
  }

  async function saveOfflineQueue(queue: OfflineBatch[]): Promise<void> {
    await storageSet(OFFLINE_QUEUE_KEY, queue);
  }

  async function addToOfflineQueue(events: ProductEvent[]): Promise<void> {
    const queue = await getOfflineQueue();
    queue.push({ events, queuedAt: new Date().toISOString() });

    // Drop oldest if exceeded
    while (queue.length > MAX_OFFLINE_BATCHES) {
      queue.shift();
    }

    await saveOfflineQueue(queue);
    await updateBadge();
  }

  async function updateBadge(): Promise<void> {
    try {
      const queue = await getOfflineQueue();
      const count = queue.length;
      if (count > 0) {
        await chrome.action.setBadgeText({ text: String(count) });
        await chrome.action.setBadgeBackgroundColor({ color: '#EF4444' });
      } else {
        await chrome.action.setBadgeText({ text: '' });
      }
    } catch {
      // Badge API may not be available in all contexts
    }
  }

  async function sendBatch(events: ProductEvent[]): Promise<boolean> {
    const accessToken = await getValidAccessToken();
    if (!accessToken) {
      console.warn('[ShopLens] No valid auth token, queuing offline');
      await addToOfflineQueue(events);
      return false;
    }

    try {
      await withRetry(
        () => {
          const batch: EventBatch = { events };
          return postEvents(batch, accessToken);
        },
        3,
        [1000, 3000, 9000],
      );
      return true;
    } catch (err) {
      if (err instanceof AuthError) {
        console.warn('[ShopLens] Auth failed during send, queuing offline');
      } else if (err instanceof NetworkError) {
        console.warn('[ShopLens] Network failed after retries, queuing offline');
      } else {
        console.error('[ShopLens] Unexpected send error:', err);
      }
      await addToOfflineQueue(events);
      return false;
    }
  }

  async function flushQueue(): Promise<void> {
    if (eventQueue.length === 0) {
      return;
    }

    const batch = eventQueue.splice(0, EVENT_BATCH.MAX_SIZE);
    console.debug('[ShopLens] Flushing batch:', batch.length, 'events');
    await sendBatch(batch);
  }

  async function drainOfflineQueue(): Promise<void> {
    const queue = await getOfflineQueue();
    if (queue.length === 0) {
      return;
    }

    const accessToken = await getValidAccessToken();
    if (!accessToken) {
      return;
    }

    const remaining: OfflineBatch[] = [];

    for (const entry of queue) {
      try {
        const batch: EventBatch = { events: entry.events };
        await postEvents(batch, accessToken);
      } catch {
        remaining.push(entry);
      }
    }

    await saveOfflineQueue(remaining);
    await updateBadge();
  }

  // Message handling
  chrome.runtime.onMessage.addListener(
    (message: ContentMessage, sender, sendResponse) => {
      try {
        switch (message.type) {
          case 'PRODUCT_EVENT':
            eventQueue.push(message.payload);
            console.debug('[ShopLens] Queued event:', message.payload.type);
            if (eventQueue.length >= EVENT_BATCH.MAX_SIZE) {
              void flushQueue();
            }
            // Trigger price badge overlay
            if (sender.tab?.id !== undefined) {
              void handleProductEventForBadge(message.payload, sender.tab.id);
            }
            sendResponse({ ok: true });
            break;

          case 'GET_QUEUE_STATUS':
            void (async () => {
              const offlineQueue = await getOfflineQueue();
              sendResponse({
                ok: true,
                pending: eventQueue.length,
                offline: offlineQueue.length,
              });
            })();
            return true;

          case 'FORCE_FLUSH':
            void flushQueue();
            sendResponse({ ok: true });
            break;

          case 'GET_CONSENT':
            console.debug('[ShopLens] Consent check for:', message.platform);
            void (async () => {
              const consent = await storageGet<ConsentPreferences>('consent');
              const enabled = consent?.enabledPlatforms.includes(message.platform) ?? false;
              sendResponse({ ok: true, enabled });
            })();
            return true;

          case 'CREATE_PRICE_ALERT':
            console.debug('[ShopLens] Creating price alert for:', message.payload.productName);
            void (async () => {
              const alerts = (await storageGet<unknown[]>('priceAlerts')) ?? [];
              alerts.push({
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
                platform: message.payload.platform,
                productUrl: message.payload.productUrl,
                productName: message.payload.productName,
                currentPrice: message.payload.currentPrice,
                targetPrice: Math.round(message.payload.currentPrice * 0.9),
                createdAt: new Date().toISOString(),
                triggered: false,
              });
              await storageSet('priceAlerts', alerts);
              sendResponse({ ok: true });
            })();
            return true;

          case 'EXPORT_DATA':
            void (async () => {
              const consent = await storageGet<ConsentPreferences>('consent');
              const prices = await getRecentPrices();
              const alerts = await storageGet<unknown[]>('priceAlerts');
              const offlineQueue = await getOfflineQueue();
              sendResponse({
                ok: true,
                data: { consent, recentPrices: prices, priceAlerts: alerts, offlineQueue },
              });
            })();
            return true;

          case 'DELETE_DATA':
            void (async () => {
              await chrome.storage.local.clear();
              sendResponse({ ok: true });
            })();
            return true;

          case 'GET_PRICE_HISTORY':
            void (async () => {
              const ph = await fetchPriceHistoryCached(message.platform, message.productId);
              sendResponse({ ok: true, data: ph });
            })();
            return true;

          case 'GET_DEAL_SCORE':
            void (async () => {
              const ds = await fetchDealScoreCached(message.platform, message.productId);
              sendResponse({ ok: true, data: ds });
            })();
            return true;

          case 'ADD_TO_WISHLIST':
            void (async () => {
              const accessToken = await getValidAccessToken();
              if (!accessToken) {
                sendResponse({ ok: false, error: 'Not authenticated' });
                return;
              }
              try {
                const res = await fetch(`${API_BASE}/wishlist`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
                  body: JSON.stringify(message.payload),
                });
                const json = await res.json() as { success: boolean; data?: { id: string } };
                if (json.success && json.data) {
                  sendResponse({ ok: true, wishlistId: json.data.id });
                } else {
                  sendResponse({ ok: false });
                }
              } catch (err) {
                console.error('[ShopLens] Failed to add to wishlist:', err);
                sendResponse({ ok: false });
              }
            })();
            return true;

          case 'REMOVE_FROM_WISHLIST':
            void (async () => {
              const accessToken = await getValidAccessToken();
              if (!accessToken) {
                sendResponse({ ok: false, error: 'Not authenticated' });
                return;
              }
              try {
                const res = await fetch(`${API_BASE}/wishlist/${message.payload.id}`, {
                  method: 'DELETE',
                  headers: { Authorization: `Bearer ${accessToken}` },
                });
                const json = await res.json() as { success: boolean };
                sendResponse({ ok: json.success });
              } catch (err) {
                console.error('[ShopLens] Failed to remove from wishlist:', err);
                sendResponse({ ok: false });
              }
            })();
            return true;

          case 'CHECK_WISHLIST':
            void (async () => {
              const result = await checkWishlistStatus(message.platform, message.productId);
              sendResponse({ ok: true, ...result });
            })();
            return true;

          case 'GET_COUPONS':
            void (async () => {
              const coupons = await fetchCouponsCached(message.platform);
              sendResponse({ ok: true, data: coupons });
            })();
            return true;

          case 'TRACK_COUPON_USED':
            void (async () => {
              try {
                await fetch(`${API_BASE}/coupons/${message.payload.id}/used`, { method: 'POST' });
                sendResponse({ ok: true });
              } catch {
                sendResponse({ ok: false });
              }
            })();
            return true;

          default:
            console.debug('[ShopLens] Unknown message type');
            sendResponse({ ok: false });
        }
      } catch (err) {
        console.error('[ShopLens] Message handler error:', err);
        sendResponse({ ok: false });
      }

      return true; // keep channel open for async response
    },
  );

  // Alarm for periodic flush + offline drain
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: 0.5 });

  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM_NAME) {
      console.debug('[ShopLens] Alarm-triggered flush');
      void (async () => {
        await drainOfflineQueue();
        await flushQueue();
      })();
    }
  });

  // Initialize badge on startup
  void updateBadge();

  console.debug('[ShopLens] Service worker initialized');
});
