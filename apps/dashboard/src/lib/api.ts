import type { ApiResponse, CartItem, PriceAlert, PriceHistorySummary, DealScore, WishlistItem, Coupon } from '@shoplens/shared';
import { getToken, clearTokens, getRefreshToken, setTokens } from './auth';

export interface DashboardData {
  totalSpent: number;
  totalSaved: number;
  eventsToday: number;
  activeAlerts: number;
  recentActivity: ActivityEvent[];
}

export interface ActivityEvent {
  id: string;
  type: 'product_view' | 'cart_add' | 'cart_remove' | 'price_change' | 'purchase';
  platform: string;
  productName: string;
  price: number;
  originalPrice?: number;
  url: string;
  timestamp: string;
}

export interface AnalyticsData {
  monthlySpending: { month: string; amount: number }[];
  platformBreakdown: { platform: string; amount: number }[];
  categoryBreakdown: { category: string; amount: number }[];
  totalSpent: number;
  averagePerMonth: number;
  mostExpensive: { name: string; price: number };
  mostActivePlatform: string;
}

async function refreshAccessToken(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  try {
    const res = await fetch('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) {
      clearTokens();
      return false;
    }

    const json: ApiResponse<{ accessToken: string; refreshToken: string; expiresAt: number }> = await res.json();
    if (json.success && json.data) {
      setTokens(json.data.accessToken, json.data.refreshToken, json.data.expiresAt);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let res = await fetch(url, { ...options, headers });

  if (res.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      const newToken = getToken();
      if (newToken) headers['Authorization'] = `Bearer ${newToken}`;
      res = await fetch(url, { ...options, headers });
    } else {
      clearTokens();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
      throw new Error('Unauthorized');
    }
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }

  return res.json();
}

export async function fetchDashboard(): Promise<DashboardData> {
  const res = await apiFetch<ApiResponse<DashboardData>>('/api/v1/dashboard');
  return res.data!;
}

export async function fetchCarts(): Promise<CartItem[]> {
  const res = await apiFetch<ApiResponse<CartItem[]>>('/api/v1/carts');
  return res.data ?? [];
}

export async function fetchAlerts(): Promise<PriceAlert[]> {
  const res = await apiFetch<ApiResponse<PriceAlert[]>>('/api/v1/alerts');
  return res.data ?? [];
}

export async function createAlert(data: {
  productUrl: string;
  productName: string;
  platform: string;
  currentPrice: number;
  targetPrice: number;
}): Promise<PriceAlert> {
  const res = await apiFetch<ApiResponse<PriceAlert>>('/api/v1/alerts', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return res.data!;
}

export async function deleteAlert(id: string): Promise<void> {
  await apiFetch<ApiResponse<null>>(`/api/v1/alerts/${id}`, { method: 'DELETE' });
}

export async function fetchAnalytics(period: string): Promise<AnalyticsData> {
  const res = await apiFetch<ApiResponse<AnalyticsData>>(`/api/v1/dashboard/analytics?period=${period}`);
  return res.data!;
}

export async function exportData(format: 'json' | 'csv'): Promise<Blob> {
  const token = getToken();
  const res = await fetch(`/api/v1/dashboard/export?format=${format}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return res.blob();
}

export async function deleteAccount(): Promise<void> {
  await apiFetch<ApiResponse<null>>('/api/v1/auth/account', { method: 'DELETE' });
  clearTokens();
}

// --- Price History ---
export async function fetchPriceHistory(platform: string, productId: string, days = 30): Promise<PriceHistorySummary> {
  const res = await apiFetch<ApiResponse<PriceHistorySummary>>(`/api/v1/price-history/${platform}/${productId}?days=${days}`);
  return res.data!;
}

export async function fetchDealScore(platform: string, productId: string): Promise<DealScore> {
  const res = await apiFetch<ApiResponse<DealScore>>(`/api/v1/price-history/${platform}/${productId}/deal-score`);
  return res.data!;
}

// --- Wishlist ---
export async function fetchWishlist(tag?: string): Promise<WishlistItem[]> {
  const params = new URLSearchParams();
  if (tag) params.set('tag', tag);
  const qs = params.toString();
  const res = await apiFetch<ApiResponse<WishlistItem[]>>(`/api/v1/wishlist${qs ? `?${qs}` : ''}`);
  return res.data ?? [];
}

export async function addToWishlist(data: {
  platform: string;
  platformProductId: string;
  productName: string;
  productUrl: string;
  image?: string;
  priceWhenAdded: number;
  category?: string;
  tags?: string[];
}): Promise<WishlistItem> {
  const res = await apiFetch<ApiResponse<WishlistItem>>('/api/v1/wishlist', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return res.data!;
}

export async function removeFromWishlist(id: string): Promise<void> {
  await apiFetch<ApiResponse<null>>(`/api/v1/wishlist/${id}`, { method: 'DELETE' });
}

export async function updateWishlistTags(id: string, tags: string[]): Promise<void> {
  await apiFetch<ApiResponse<{ id: string; tags: string[] }>>(`/api/v1/wishlist/${id}/tags`, {
    method: 'PATCH',
    body: JSON.stringify({ tags }),
  });
}

// --- Coupons ---
export async function fetchCoupons(platform?: string, category?: string): Promise<Coupon[]> {
  const params = new URLSearchParams();
  if (platform) params.set('platform', platform);
  if (category) params.set('category', category);
  const qs = params.toString();
  const res = await apiFetch<ApiResponse<Coupon[]>>(`/api/v1/coupons${qs ? `?${qs}` : ''}`);
  return res.data ?? [];
}

export async function suggestCoupon(data: {
  platform: string;
  code: string;
  description: string;
  discount: string;
}): Promise<void> {
  await apiFetch<ApiResponse<{ id: string }>>('/api/v1/coupons/suggest', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function markCouponUsed(id: string): Promise<void> {
  await apiFetch<ApiResponse<null>>(`/api/v1/coupons/${id}/used`, { method: 'POST' });
}
