import type { Platform } from './types';
import { PLATFORM_DOMAINS } from './constants';

/**
 * Detect which platform a URL belongs to based on hostname.
 */
export function detectPlatform(url: string): Platform | null {
  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    return null;
  }

  for (const [platform, domains] of Object.entries(PLATFORM_DOMAINS)) {
    if (domains.includes(hostname)) {
      return platform as Platform;
    }
  }
  return null;
}

/**
 * Normalize a product URL by stripping tracking params and keeping only
 * the canonical product identifier path.
 */
export function normalizeUrl(url: string, platform: Platform): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }

  // Always strip query params and hash
  const origin = parsed.origin;
  const path = parsed.pathname;

  switch (platform) {
    case 'amazon':
      return normalizeAmazon(origin, path);
    case 'flipkart':
      return normalizeFlipkart(origin, path);
    case 'myntra':
      return normalizeMyntra(origin, path);
    case 'croma':
    case 'ajio':
    case 'nykaa':
    case 'tatacliq':
    case 'meesho':
      return origin + path;
  }
}

function normalizeAmazon(origin: string, path: string): string {
  // Match /dp/ASIN
  const dpMatch = path.match(/\/dp\/([A-Z0-9]{10})/);
  if (dpMatch) {
    return `${origin}/dp/${dpMatch[1]}`;
  }
  // Match /gp/product/ASIN
  const gpMatch = path.match(/\/gp\/product\/([A-Z0-9]{10})/);
  if (gpMatch) {
    return `${origin}/gp/product/${gpMatch[1]}`;
  }
  return origin + path;
}

function normalizeFlipkart(origin: string, path: string): string {
  // Extract /p/itmXXXX identifier
  const itmMatch = path.match(/(\/p\/itm[a-zA-Z0-9]+)/);
  if (itmMatch) {
    // Keep everything up to and including the /p/itmXXX part
    const idx = path.indexOf(itmMatch[1]);
    return origin + path.substring(0, idx + itmMatch[1].length);
  }
  return origin + path;
}

function normalizeMyntra(origin: string, path: string): string {
  // Myntra paths like /buy/product-name/12345/... — keep up to the numeric ID
  const buyMatch = path.match(/(\/buy\/[^/]+\/\d+)/);
  if (buyMatch) {
    return origin + buyMatch[1];
  }
  // Or /12345/buy pattern
  const altMatch = path.match(/(\/\d+\/buy)/);
  if (altMatch) {
    return origin + altMatch[1];
  }
  return origin + path;
}
