import { defineContentScript } from 'wxt/sandbox';
import type { Platform, ProductData } from '@shoplens/shared';

const PREFIX = '[ShopLens]';

export interface PriceHistoryData {
  history: { price: number; capturedAt: string }[];
  lowest: number;
  highest: number;
  average: number;
  current: number;
  lowestDate: string;
  highestDate: string;
}

export interface DealScoreData {
  score: number;
  label: 'great' | 'good' | 'average' | 'overpriced' | 'unknown';
  reasons: string[];
  currentPrice: number;
  averagePrice: number;
  lowestPrice: number;
  highestPrice: number;
  percentBelowAverage: number;
  percentAboveLowest: number;
}

export interface CouponData {
  id: string;
  code: string;
  description: string;
  discount: string;
  validUntil?: string;
}

export interface PriceBadgeData {
  currentPlatform: Platform;
  currentProduct: ProductData;
  currentUrl: string;
  comparisons: PlatformComparison[];
  lowestIn30Days: boolean;
  priceDropped: boolean;
}

export interface PlatformComparison {
  platform: Platform;
  price: number;
  url?: string;
  lastSeen: string;
}

interface SitePreferences {
  disabledSites: string[];
}

const SITE_PREFS_KEY = 'shoplens_site_prefs';

function formatPrice(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(rupees);
}

function platformLabel(p: Platform): string {
  const labels: Record<Platform, string> = {
    amazon: 'Amazon',
    flipkart: 'Flipkart',
    myntra: 'Myntra',
    croma: 'Croma',
    ajio: 'Ajio',
    meesho: 'Meesho',
    nykaa: 'Nykaa',
    tatacliq: 'TataCliq',
  };
  return labels[p] ?? p;
}

async function isSiteDisabled(hostname: string): Promise<boolean> {
  try {
    const result = await chrome.storage.local.get(SITE_PREFS_KEY);
    const prefs = result[SITE_PREFS_KEY] as SitePreferences | undefined;
    return prefs?.disabledSites?.includes(hostname) ?? false;
  } catch {
    return false;
  }
}

async function disableSite(hostname: string): Promise<void> {
  try {
    const result = await chrome.storage.local.get(SITE_PREFS_KEY);
    const prefs = (result[SITE_PREFS_KEY] as SitePreferences | undefined) ?? { disabledSites: [] };
    if (!prefs.disabledSites.includes(hostname)) {
      prefs.disabledSites.push(hostname);
    }
    await chrome.storage.local.set({ [SITE_PREFS_KEY]: prefs });
  } catch (err) {
    console.error(PREFIX, 'Failed to save site preference:', err);
  }
}

function createBadgeStyles(): string {
  return `
    :host {
      all: initial;
      font-family: system-ui, -apple-system, sans-serif;
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 2147483647;
      line-height: 1.4;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    .sl-badge {
      background: #1e293b;
      color: #e2e8f0;
      border-radius: 24px;
      padding: 8px 16px;
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
      transition: transform 0.2s ease, opacity 0.2s ease;
      animation: sl-slide-in 0.4s ease-out;
      font-size: 14px;
      white-space: nowrap;
      user-select: none;
    }

    .sl-badge:hover {
      transform: scale(1.03);
    }

    .sl-badge-icon {
      width: 20px;
      height: 20px;
      background: #10b981;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
      color: #fff;
      flex-shrink: 0;
    }

    .sl-badge-text {
      font-weight: 500;
    }

    .sl-badge-text .sl-highlight {
      color: #10b981;
      font-weight: 700;
    }

    .sl-card {
      background: #1e293b;
      color: #e2e8f0;
      border-radius: 16px;
      width: 320px;
      max-height: 480px;
      overflow-y: auto;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
      animation: sl-slide-in 0.3s ease-out;
      font-size: 13px;
    }

    .sl-card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding: 16px 16px 12px;
      border-bottom: 1px solid #334155;
    }

    .sl-card-title {
      font-size: 14px;
      font-weight: 600;
      color: #f1f5f9;
      line-height: 1.3;
      flex: 1;
      margin-right: 8px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .sl-close-btn {
      background: none;
      border: none;
      color: #94a3b8;
      cursor: pointer;
      font-size: 18px;
      padding: 0 0 0 4px;
      line-height: 1;
      flex-shrink: 0;
    }

    .sl-close-btn:hover {
      color: #f1f5f9;
    }

    .sl-card-body {
      padding: 12px 16px;
    }

    .sl-current-price {
      font-size: 22px;
      font-weight: 700;
      color: #10b981;
      margin-bottom: 4px;
    }

    .sl-current-platform {
      font-size: 12px;
      color: #94a3b8;
      margin-bottom: 12px;
    }

    .sl-badges-row {
      display: flex;
      gap: 6px;
      margin-bottom: 12px;
      flex-wrap: wrap;
    }

    .sl-tag {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 10px;
      font-size: 11px;
      font-weight: 600;
    }

    .sl-tag-green {
      background: rgba(16, 185, 129, 0.15);
      color: #10b981;
    }

    .sl-tag-blue {
      background: rgba(59, 130, 246, 0.15);
      color: #60a5fa;
    }

    .sl-comparison-list {
      list-style: none;
      margin-bottom: 12px;
    }

    .sl-comparison-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 0;
      border-bottom: 1px solid #334155;
    }

    .sl-comparison-item:last-child {
      border-bottom: none;
    }

    .sl-comparison-platform {
      font-weight: 500;
    }

    .sl-comparison-price {
      font-weight: 700;
    }

    .sl-comparison-cheaper {
      color: #10b981;
    }

    .sl-comparison-expensive {
      color: #94a3b8;
    }

    .sl-card-actions {
      padding: 12px 16px;
      border-top: 1px solid #334155;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .sl-btn {
      display: block;
      width: 100%;
      padding: 10px 0;
      border: none;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      text-align: center;
      text-decoration: none;
    }

    .sl-btn-primary {
      background: #10b981;
      color: #fff;
    }

    .sl-btn-primary:hover {
      background: #059669;
    }

    .sl-btn-secondary {
      background: #334155;
      color: #e2e8f0;
    }

    .sl-btn-secondary:hover {
      background: #475569;
    }

    .sl-card-footer {
      padding: 8px 16px 12px;
      text-align: center;
    }

    .sl-link-muted {
      color: #64748b;
      font-size: 11px;
      cursor: pointer;
      background: none;
      border: none;
      text-decoration: underline;
      font-family: inherit;
    }

    .sl-link-muted:hover {
      color: #94a3b8;
    }

    .sl-hidden {
      display: none !important;
    }

    .sl-sparkline-section {
      margin-bottom: 12px;
      padding: 10px;
      background: rgba(15, 23, 42, 0.5);
      border-radius: 8px;
    }

    .sl-sparkline-label {
      font-size: 11px;
      color: #94a3b8;
      margin-bottom: 6px;
    }

    .sl-sparkline-svg {
      display: block;
      width: 100%;
      height: 40px;
    }

    .sl-sparkline-stats {
      display: flex;
      justify-content: space-between;
      margin-top: 6px;
      font-size: 11px;
      color: #94a3b8;
    }

    .sl-sparkline-stats strong {
      color: #10b981;
    }

    .sl-wishlist-btn {
      background: none;
      border: none;
      cursor: pointer;
      padding: 4px;
      font-size: 18px;
      line-height: 1;
      transition: transform 0.15s ease;
      flex-shrink: 0;
    }

    .sl-wishlist-btn:hover {
      transform: scale(1.2);
    }

    .sl-wishlist-btn.active {
      color: #ef4444;
    }

    .sl-coupons-section {
      margin-bottom: 12px;
    }

    .sl-coupons-header {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
      color: #f59e0b;
      margin-bottom: 8px;
    }

    .sl-coupon-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 10px;
      background: rgba(15, 23, 42, 0.5);
      border-radius: 6px;
      margin-bottom: 4px;
    }

    .sl-coupon-code {
      font-family: monospace;
      font-size: 13px;
      font-weight: 700;
      color: #f59e0b;
      letter-spacing: 0.5px;
    }

    .sl-coupon-desc {
      font-size: 11px;
      color: #94a3b8;
      margin-top: 2px;
    }

    .sl-copy-btn {
      background: #334155;
      border: none;
      color: #e2e8f0;
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      font-family: inherit;
    }

    .sl-copy-btn:hover {
      background: #475569;
    }

    .sl-deal-score-section {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
      padding: 10px;
      background: rgba(15, 23, 42, 0.5);
      border-radius: 8px;
    }

    .sl-deal-score-circle {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      font-weight: 700;
      color: #fff;
      flex-shrink: 0;
    }

    .sl-deal-score-circle.great { background: #10b981; }
    .sl-deal-score-circle.good { background: #22c55e; }
    .sl-deal-score-circle.average { background: #eab308; }
    .sl-deal-score-circle.overpriced { background: #ef4444; }
    .sl-deal-score-circle.unknown { background: #6b7280; }

    .sl-deal-score-info {
      flex: 1;
      min-width: 0;
    }

    .sl-deal-score-label {
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 2px;
    }

    .sl-deal-score-label.great { color: #10b981; }
    .sl-deal-score-label.good { color: #22c55e; }
    .sl-deal-score-label.average { color: #eab308; }
    .sl-deal-score-label.overpriced { color: #ef4444; }
    .sl-deal-score-label.unknown { color: #6b7280; }

    .sl-deal-score-reason {
      font-size: 11px;
      color: #94a3b8;
      line-height: 1.4;
    }

    .sl-badge-wishlist {
      font-size: 14px;
      cursor: pointer;
      line-height: 1;
    }

    .sl-coupon-badge-text {
      font-size: 12px;
      color: #f59e0b;
      font-weight: 600;
      margin-left: 4px;
    }

    @keyframes sl-slide-in {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `;
}

export interface BadgeExtras {
  priceHistory?: PriceHistoryData;
  dealScore?: DealScoreData;
  coupons?: CouponData[];
  inWishlist?: boolean;
  wishlistId?: string;
}

export function createBadgeElement(data: PriceBadgeData, extras: BadgeExtras = {}): HTMLElement {
  const host = document.createElement('div');
  host.id = 'shoplens-price-badge';

  const shadow = host.attachShadow({ mode: 'closed' });

  const style = document.createElement('style');
  style.textContent = createBadgeStyles();
  shadow.appendChild(style);

  const wrapper = document.createElement('div');
  shadow.appendChild(wrapper);

  let expanded = false;
  let isInWishlist = extras.inWishlist ?? false;
  let currentWishlistId = extras.wishlistId;

  // Find cheapest comparison
  const cheapest = data.comparisons
    .filter((c) => c.platform !== data.currentPlatform)
    .sort((a, b) => a.price - b.price)[0];

  const savings = cheapest && cheapest.price < data.currentProduct.price
    ? data.currentProduct.price - cheapest.price
    : null;

  function renderCollapsed(): void {
    const badge = document.createElement('div');
    badge.className = 'sl-badge';
    badge.setAttribute('role', 'button');
    badge.setAttribute('aria-label', 'ShopLens price comparison badge. Click to expand.');
    badge.tabIndex = 0;

    const icon = document.createElement('span');
    icon.className = 'sl-badge-icon';
    icon.textContent = 'S';
    badge.appendChild(icon);

    const text = document.createElement('span');
    text.className = 'sl-badge-text';

    if (savings && cheapest) {
      text.innerHTML = `<span class="sl-highlight">${formatPrice(savings)} cheaper</span> on ${platformLabel(cheapest.platform)}`;
    } else if (data.priceDropped) {
      text.innerHTML = '<span class="sl-highlight">Price dropped!</span>';
    } else {
      text.textContent = 'Price comparison available';
    }

    badge.appendChild(text);

    // Wishlist heart on collapsed badge
    const heartBtn = document.createElement('span');
    heartBtn.className = 'sl-badge-wishlist';
    heartBtn.textContent = isInWishlist ? '\u2764\uFE0F' : '\u{1F90D}';
    heartBtn.setAttribute('aria-label', isInWishlist ? 'Remove from wishlist' : 'Add to wishlist');
    heartBtn.addEventListener('click', (e: Event) => {
      e.stopPropagation();
      void toggleWishlist(heartBtn);
    });
    badge.appendChild(heartBtn);

    // Coupon count indicator
    if (extras.coupons && extras.coupons.length > 0) {
      const couponText = document.createElement('span');
      couponText.className = 'sl-coupon-badge-text';
      couponText.textContent = `\uD83C\uDFF7\uFE0F${extras.coupons.length}`;
      badge.appendChild(couponText);
    }

    badge.addEventListener('click', () => {
      expanded = true;
      render();
    });
    badge.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        expanded = true;
        render();
      }
    });

    wrapper.innerHTML = '';
    wrapper.appendChild(badge);
  }

  async function toggleWishlist(el: HTMLElement): Promise<void> {
    if (isInWishlist && currentWishlistId) {
      try {
        await chrome.runtime.sendMessage({
          type: 'REMOVE_FROM_WISHLIST',
          payload: { id: currentWishlistId },
        });
        isInWishlist = false;
        currentWishlistId = undefined;
        el.textContent = '\u{1F90D}';
        console.debug(PREFIX, 'Removed from wishlist');
      } catch (err) {
        console.error(PREFIX, 'Failed to remove from wishlist:', err);
      }
    } else {
      try {
        const resp = await chrome.runtime.sendMessage({
          type: 'ADD_TO_WISHLIST',
          payload: {
            platform: data.currentPlatform,
            platformProductId: data.currentProduct.platformProductId ?? '',
            productName: data.currentProduct.name,
            productUrl: data.currentUrl,
            image: data.currentProduct.image,
            priceWhenAdded: data.currentProduct.price,
            category: data.currentProduct.category,
          },
        }) as { ok: boolean; wishlistId?: string };
        if (resp.ok) {
          isInWishlist = true;
          currentWishlistId = resp.wishlistId;
          el.textContent = '\u2764\uFE0F';
          console.debug(PREFIX, 'Added to wishlist');
        }
      } catch (err) {
        console.error(PREFIX, 'Failed to add to wishlist:', err);
      }
    }
  }

  function renderExpanded(): void {
    const card = document.createElement('div');
    card.className = 'sl-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'ShopLens price comparison');

    // Header
    const header = document.createElement('div');
    header.className = 'sl-card-header';

    const title = document.createElement('div');
    title.className = 'sl-card-title';
    title.textContent = data.currentProduct.name;
    header.appendChild(title);

    const headerActions = document.createElement('div');
    headerActions.style.display = 'flex';
    headerActions.style.alignItems = 'center';
    headerActions.style.gap = '4px';

    const wishlistBtn = document.createElement('button');
    wishlistBtn.className = `sl-wishlist-btn${isInWishlist ? ' active' : ''}`;
    wishlistBtn.textContent = isInWishlist ? '\u2764\uFE0F' : '\u{1F90D}';
    wishlistBtn.setAttribute('aria-label', isInWishlist ? 'Remove from wishlist' : 'Add to wishlist');
    wishlistBtn.addEventListener('click', () => {
      void toggleWishlist(wishlistBtn).then(() => render());
    });
    headerActions.appendChild(wishlistBtn);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'sl-close-btn';
    closeBtn.textContent = '\u00d7';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', () => {
      expanded = false;
      render();
    });
    headerActions.appendChild(closeBtn);

    header.appendChild(headerActions);
    card.appendChild(header);

    // Body
    const body = document.createElement('div');
    body.className = 'sl-card-body';

    const currentPrice = document.createElement('div');
    currentPrice.className = 'sl-current-price';
    currentPrice.textContent = formatPrice(data.currentProduct.price);
    body.appendChild(currentPrice);

    const currentPlatform = document.createElement('div');
    currentPlatform.className = 'sl-current-platform';
    currentPlatform.textContent = `on ${platformLabel(data.currentPlatform)}`;
    body.appendChild(currentPlatform);

    // Tags
    if (data.lowestIn30Days || data.priceDropped) {
      const tagsRow = document.createElement('div');
      tagsRow.className = 'sl-badges-row';

      if (data.lowestIn30Days) {
        const tag = document.createElement('span');
        tag.className = 'sl-tag sl-tag-green';
        tag.textContent = 'Lowest in 30 days';
        tagsRow.appendChild(tag);
      }
      if (data.priceDropped) {
        const tag = document.createElement('span');
        tag.className = 'sl-tag sl-tag-blue';
        tag.textContent = 'Price dropped';
        tagsRow.appendChild(tag);
      }
      body.appendChild(tagsRow);
    }

    // Price History Sparkline
    if (extras.priceHistory && extras.priceHistory.history.length > 1) {
      const ph = extras.priceHistory;
      const sparkSection = document.createElement('div');
      sparkSection.className = 'sl-sparkline-section';

      const sparkLabel = document.createElement('div');
      sparkLabel.className = 'sl-sparkline-label';
      sparkLabel.textContent = '30-day price trend';
      sparkSection.appendChild(sparkLabel);

      // Build SVG sparkline
      const svgNS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('class', 'sl-sparkline-svg');
      svg.setAttribute('viewBox', '0 0 280 40');
      svg.setAttribute('preserveAspectRatio', 'none');

      const prices = ph.history.map((p) => p.price);
      const minP = Math.min(...prices);
      const maxP = Math.max(...prices);
      const range = maxP - minP || 1;
      const step = 280 / (prices.length - 1);

      const points = prices.map((p, i) => {
        const x = i * step;
        const y = 38 - ((p - minP) / range) * 36;
        return `${x},${y}`;
      });

      const polyline = document.createElementNS(svgNS, 'polyline');
      polyline.setAttribute('fill', 'none');
      polyline.setAttribute('stroke', '#10b981');
      polyline.setAttribute('stroke-width', '1.5');
      polyline.setAttribute('points', points.join(' '));
      svg.appendChild(polyline);

      // Fill area
      const areaPoints = `0,38 ${points.join(' ')} 280,38`;
      const polygon = document.createElementNS(svgNS, 'polygon');
      polygon.setAttribute('fill', 'rgba(16, 185, 129, 0.1)');
      polygon.setAttribute('points', areaPoints);
      svg.appendChild(polygon);

      sparkSection.appendChild(svg);

      const stats = document.createElement('div');
      stats.className = 'sl-sparkline-stats';
      stats.innerHTML = `<span>Low: <strong>${formatPrice(ph.lowest)}</strong></span><span>High: ${formatPrice(ph.highest)}</span><span>Avg: ${formatPrice(ph.average)}</span>`;
      sparkSection.appendChild(stats);

      body.appendChild(sparkSection);
    }

    // Deal Score section
    if (extras.dealScore && extras.dealScore.label !== 'unknown') {
      const ds = extras.dealScore;
      const dealSection = document.createElement('div');
      dealSection.className = 'sl-deal-score-section';

      const circle = document.createElement('div');
      circle.className = `sl-deal-score-circle ${ds.label}`;
      circle.textContent = String(ds.score);
      dealSection.appendChild(circle);

      const info = document.createElement('div');
      info.className = 'sl-deal-score-info';

      const labelMap: Record<string, string> = {
        great: 'Great Deal',
        good: 'Good Deal',
        average: 'Average',
        overpriced: 'Overpriced',
        unknown: 'Unknown',
      };

      const labelEl = document.createElement('div');
      labelEl.className = `sl-deal-score-label ${ds.label}`;
      labelEl.textContent = labelMap[ds.label] ?? ds.label;
      info.appendChild(labelEl);

      // Show top 2 reasons
      const topReasons = ds.reasons.slice(0, 2);
      for (const reason of topReasons) {
        const reasonEl = document.createElement('div');
        reasonEl.className = 'sl-deal-score-reason';
        reasonEl.textContent = reason;
        info.appendChild(reasonEl);
      }

      dealSection.appendChild(info);
      body.appendChild(dealSection);
    }

    // Coupons section
    if (extras.coupons && extras.coupons.length > 0) {
      const couponsSection = document.createElement('div');
      couponsSection.className = 'sl-coupons-section';

      const couponsHeader = document.createElement('div');
      couponsHeader.className = 'sl-coupons-header';
      couponsHeader.textContent = `\uD83C\uDFF7\uFE0F ${extras.coupons.length} coupon${extras.coupons.length > 1 ? 's' : ''} available`;
      couponsSection.appendChild(couponsHeader);

      for (const coupon of extras.coupons.slice(0, 3)) {
        const item = document.createElement('div');
        item.className = 'sl-coupon-item';

        const info = document.createElement('div');
        const codeLine = document.createElement('div');
        codeLine.className = 'sl-coupon-code';
        codeLine.textContent = coupon.code;
        info.appendChild(codeLine);
        const desc = document.createElement('div');
        desc.className = 'sl-coupon-desc';
        desc.textContent = coupon.description;
        info.appendChild(desc);
        item.appendChild(info);

        const copyBtn = document.createElement('button');
        copyBtn.className = 'sl-copy-btn';
        copyBtn.textContent = 'Copy';
        copyBtn.addEventListener('click', () => {
          void navigator.clipboard.writeText(coupon.code).then(() => {
            copyBtn.textContent = 'Copied!';
            setTimeout(() => { copyBtn.textContent = 'Copy'; }, 2000);
          });
          // Track usage
          chrome.runtime.sendMessage({
            type: 'TRACK_COUPON_USED',
            payload: { id: coupon.id },
          }).catch(() => { /* best effort */ });
        });
        item.appendChild(copyBtn);

        couponsSection.appendChild(item);
      }

      body.appendChild(couponsSection);
    }

    // Comparisons
    if (data.comparisons.length > 0) {
      const list = document.createElement('ul');
      list.className = 'sl-comparison-list';

      for (const comp of data.comparisons) {
        if (comp.platform === data.currentPlatform) continue;

        const item = document.createElement('li');
        item.className = 'sl-comparison-item';

        const platSpan = document.createElement('span');
        platSpan.className = 'sl-comparison-platform';
        platSpan.textContent = platformLabel(comp.platform);
        item.appendChild(platSpan);

        const priceSpan = document.createElement('span');
        priceSpan.className = comp.price < data.currentProduct.price
          ? 'sl-comparison-price sl-comparison-cheaper'
          : 'sl-comparison-price sl-comparison-expensive';
        priceSpan.textContent = formatPrice(comp.price);
        item.appendChild(priceSpan);

        list.appendChild(item);
      }

      body.appendChild(list);
    }

    card.appendChild(body);

    // Actions
    const actions = document.createElement('div');
    actions.className = 'sl-card-actions';

    const trackBtn = document.createElement('button');
    trackBtn.className = 'sl-btn sl-btn-primary';
    trackBtn.textContent = 'Track this price';
    trackBtn.addEventListener('click', () => {
      chrome.runtime.sendMessage({
        type: 'CREATE_PRICE_ALERT',
        payload: {
          platform: data.currentPlatform,
          productUrl: data.currentUrl,
          productName: data.currentProduct.name,
          currentPrice: data.currentProduct.price,
        },
      }).catch((err: unknown) => {
        console.error(PREFIX, 'Failed to create price alert:', err);
      });
      trackBtn.textContent = 'Tracking!';
      trackBtn.style.background = '#059669';
      trackBtn.disabled = true;
    });
    actions.appendChild(trackBtn);

    const dashLink = document.createElement('a');
    dashLink.className = 'sl-btn sl-btn-secondary';
    dashLink.textContent = 'View on ShopLens';
    dashLink.href = 'https://app.shoplens.in/dashboard';
    dashLink.target = '_blank';
    dashLink.rel = 'noopener noreferrer';
    actions.appendChild(dashLink);

    card.appendChild(actions);

    // Footer
    const footer = document.createElement('div');
    footer.className = 'sl-card-footer';

    const dontShowBtn = document.createElement('button');
    dontShowBtn.className = 'sl-link-muted';
    dontShowBtn.textContent = "Don't show on this site";
    dontShowBtn.addEventListener('click', () => {
      const hostname = window.location.hostname;
      void disableSite(hostname);
      destroy();
    });
    footer.appendChild(dontShowBtn);

    card.appendChild(footer);

    wrapper.innerHTML = '';
    wrapper.appendChild(card);
  }

  function render(): void {
    if (expanded) {
      renderExpanded();
    } else {
      renderCollapsed();
    }
  }

  function destroy(): void {
    host.remove();
  }

  // Attach destroy to host for external use
  (host as unknown as Record<string, () => void>).destroy = destroy;

  render();
  return host;
}

let currentBadge: (HTMLElement & { destroy?: () => void }) | null = null;

function removeBadge(): void {
  if (currentBadge) {
    if (currentBadge.destroy) {
      currentBadge.destroy();
    } else {
      currentBadge.remove();
    }
    currentBadge = null;
  }
}

function showBadge(data: PriceBadgeData, extras?: BadgeExtras): void {
  removeBadge();
  const badge = createBadgeElement(data, extras);
  document.body.appendChild(badge);
  currentBadge = badge;
  console.debug(PREFIX, 'Price badge shown for:', data.currentProduct.name);
}

export default defineContentScript({
  matches: [
    '*://*.amazon.in/*',
    '*://*.flipkart.com/*',
    '*://*.myntra.com/*',
    '*://*.croma.com/*',
  ],
  runAt: 'document_idle',

  main() {
    // Check if site is disabled
    void isSiteDisabled(window.location.hostname).then((disabled) => {
      if (disabled) {
        console.debug(PREFIX, 'Price badge disabled for this site');
        return;
      }

      // Listen for badge data from background
      chrome.runtime.onMessage.addListener(
        (message: { type: string; payload?: PriceBadgeData; extras?: BadgeExtras }) => {
          if (message.type === 'SHOW_PRICE_BADGE' && message.payload) {
            showBadge(message.payload, message.extras);
          }
        },
      );

      console.debug(PREFIX, 'Price badge overlay ready');
    });
  },
});
