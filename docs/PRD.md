# ShopLens — Product Requirements Document

**Version:** 1.0
**Date:** 2026-03-26
**Author:** DealDekho Team
**Status:** Draft — Pre-Development

---

## 1. Executive Summary

ShopLens is a browser extension + dashboard that tracks users' e-commerce activity across Indian online stores with their explicit consent. It serves two purposes:

1. **For users:** A personal shopping dashboard — track expenses, compare prices across platforms, see cart items everywhere, get price drop alerts, and make better purchasing decisions.
2. **For DealDekho:** A consensual, distributed data network that generates real-time price data, availability signals, and demand intelligence from real user browsing sessions — eliminating the need for fragile web scraping.

### The Core Insight

Every user who installs ShopLens is a real browser on a real device with real cookies and a real IP address browsing real e-commerce pages. The price data we extract from their browsing session is:
- **Undetectable** — it's a real user, not a bot
- **Geo-accurate** — prices reflect their actual pincode/city
- **Real-time** — captured at the moment they browse
- **High-fidelity** — includes delivery estimates, bank offers, cart discounts, stock status

This is fundamentally better data than any scraper can produce.

---

## 2. Problem Statement

### User Problems
- Indian online shoppers browse 3-5 e-commerce apps/sites but have no unified view of their activity
- Price comparison requires manually opening multiple tabs
- No easy way to track total online spending across platforms
- Cart items are scattered — users forget what they added where
- Price drops happen silently — users miss buying opportunities

### DealDekho Problems
- Web scraping is fragile — e-commerce sites actively block bots
- Scraped prices may not match what a user in Mumbai vs Delhi sees
- Maintaining 6+ platform scrapers is expensive and unreliable
- No real-time data — scheduled scraping means prices can be 6 hours stale
- No user behavior data to understand what people actually want to buy

---

## 3. Target Users

### Primary Persona: "Smart Saver Sneha"
- Age: 22-35, urban India (Tier 1-2 cities)
- Shops online 4-8 times/month across Amazon, Flipkart, Myntra
- Compares prices before buying electronics/fashion
- Uses UPI, credit card cashback, bank offers actively
- Would install an extension if it saves her money

### Secondary Persona: "Deal Hunter Deepak"
- Age: 25-40, tech-savvy
- Already uses price comparison sites, Honey, or BuyHatke
- Wants deeper analytics — spending trends, price history, best time to buy
- Would install for the dashboard/analytics value

### Scale Target
- Phase 1: 1,000 extension installs (3 months)
- Phase 2: 10,000 installs (6 months)
- Phase 3: 50,000 installs (12 months)
- At 10,000 users browsing daily, we generate ~50,000 real price data points per day

---

## 4. Product Vision

### One-Line Pitch
"See everything you shop across every Indian store — in one dashboard."

### Core Value Propositions

| For Users | For DealDekho |
|---|---|
| Unified shopping dashboard across all platforms | Real-time, geo-accurate price data from real sessions |
| Cross-platform cart visibility | Demand signals (what are users looking at?) |
| Price drop notifications | Zero scraping cost for covered products |
| Spending analytics and budgets | User behavior data for product ranking |
| "Cheaper on X" alerts while browsing | Affiliate revenue from redirects |

---

## 5. Feature Specification

### 5.1 Browser Extension (Chrome, Edge, Firefox)

#### 5.1.1 Passive Data Collection (Always-On, Consent-Based)

When a user visits a supported e-commerce site, the extension silently reads:

| Data Point | Source | How Extracted |
|---|---|---|
| Product name | Page title / meta / JSON-LD | DOM parsing |
| Price (current) | Price element on page | CSS selector per platform |
| Price (original/MRP) | Strikethrough price element | CSS selector per platform |
| Platform | URL hostname | URL matching |
| Product URL | Current page URL | `location.href` |
| Product image | OG image / main product image | Meta tag / DOM |
| Category | Breadcrumb / URL path | DOM / URL parsing |
| Stock status | "In Stock" / "Out of Stock" text | DOM parsing |
| Delivery estimate | Delivery date element | DOM parsing (if visible) |
| Bank offers | Bank offer section | DOM parsing (if visible) |
| Cart items | Cart page detection | DOM parsing on cart pages |
| Pincode | Delivery pincode input | DOM parsing (if visible) |

**NOT collected:**
- Passwords, payment info, personal details
- Non-e-commerce browsing activity
- Keystrokes or form inputs (except search queries on e-commerce sites)
- Data from sites not in the supported list

#### 5.1.2 Supported Platforms (Phase 1)

| Platform | Domain | Priority |
|---|---|---|
| Amazon India | amazon.in | P0 |
| Flipkart | flipkart.com | P0 |
| Myntra | myntra.com | P1 |
| Croma | croma.com | P1 |
| AJIO | ajio.com | P1 |
| Meesho | meesho.com | P2 |
| Nykaa | nykaa.com | P2 |
| Tata CLiQ | tatacliq.com | P2 |

#### 5.1.3 Active Features (User-Facing)

**Price Badge Overlay**
When viewing a product on any supported platform, show a small floating badge:
- "Cheaper on Flipkart (₹2,000 less)" — with direct link
- "Lowest in 30 days" — historical context
- "Price dropped since last visit" — personal history

**Cart Aggregator Popup**
Click extension icon → see all cart items across all platforms:
```
Your Carts (7 items, ₹45,230 total)
├── Amazon (3 items) — ₹23,500
│   ├── Sony WH-1000XM5 — ₹24,990 → ₹23,500 (6% off)
│   └── ...
├── Flipkart (2 items) — ₹15,730
└── Myntra (2 items) — ₹6,000
```

**Price Alert Setup**
Right-click on any product → "Track this price with ShopLens"
- Sets a target price
- Notifies via extension notification + email when price drops

**Quick Compare**
Highlight a product name → right-click → "Compare on ShopLens"
- Opens a popup showing prices across all platforms for that product

#### 5.1.4 Extension UI

- **Popup** (click icon): Cart summary, recent activity, quick stats
- **Side panel** (Shift+Click or pin): Full dashboard with charts
- **Content scripts**: Price badge overlay on e-commerce pages
- **Options page**: Privacy controls, data management, consent toggles

### 5.2 Dashboard (Web App)

Accessible at `app.shoplens.in` (or within DealDekho as a section).

#### 5.2.1 Activity Feed
Chronological feed of browsing activity across platforms:
```
Today
  10:32 AM — Viewed Samsung Galaxy S24 on Amazon (₹79,999)
  10:28 AM — Added Nike Air Max to cart on Myntra (₹8,995)
  09:15 AM — Viewed MacBook Air M3 on Flipkart (₹1,14,990)
Yesterday
  ...
```

#### 5.2.2 Spending Analytics
- **Monthly spending** by platform (pie chart)
- **Category breakdown** (electronics, fashion, groceries)
- **Spending trend** over time (line chart)
- **Savings earned** through ShopLens alerts

#### 5.2.3 Price History (Personal)
- Products you've viewed — with price at each visit
- "You saw this at ₹24,990 on March 10, it's now ₹21,999"
- Combined with DealDekho's global price history

#### 5.2.4 Smart Recommendations
- "3 items in your Amazon cart are cheaper on Flipkart"
- "Best time to buy electronics is during Flipkart Big Billion Days (October)"
- "You spent ₹12,000 on fashion this month — 40% more than average"

#### 5.2.5 Budget Tracker
- Set monthly budget per category or total
- Get warnings when approaching limit
- "You've spent ₹8,000 of your ₹10,000 electronics budget"

### 5.3 Backend API

#### 5.3.1 Data Ingestion API
Receives data from the extension:

```
POST /api/v1/events
Authorization: Bearer <user-token>

{
  "events": [
    {
      "type": "product_view",
      "platform": "amazon",
      "url": "https://amazon.in/dp/B0XXXXX",
      "product": {
        "name": "Sony WH-1000XM5",
        "price": 2499900,          // paise
        "originalPrice": 2999900,
        "category": "headphones",
        "image": "https://...",
        "inStock": true
      },
      "geo": {
        "pincode": "400001",
        "city": "Mumbai"
      },
      "timestamp": "2026-03-26T10:32:00.000Z"
    }
  ]
}
```

**Event types:**
- `product_view` — user viewed a product page
- `cart_add` — user added item to cart
- `cart_remove` — user removed item from cart
- `price_change` — price changed since last view
- `purchase` — user completed checkout (if detectable)

#### 5.3.2 Data Pipeline
```
Extension → API Gateway → Event Queue (BullMQ)
                              ↓
                        Event Processor
                         ├── Update price in DealDekho DB
                         ├── Check price alerts
                         ├── Update user activity log
                         └── Aggregate for analytics
```

#### 5.3.3 DealDekho Integration
Prices collected by ShopLens feed directly into DealDekho's `PlatformListing` and `PriceSnapshot` tables:
- If ShopLens user views a product on Amazon at ₹24,990, that becomes the "last known price" for that product on Amazon
- With 10,000 users, most popular products get multiple price updates per hour — far better than 6-hour scrape cycles

---

## 6. Privacy and Consent Framework

### 6.1 Principles
1. **Explicit opt-in** — extension does nothing until user explicitly enables tracking per platform
2. **Transparency** — user can see exactly what data was collected, when, and how it's used
3. **User ownership** — user can export all their data as JSON/CSV at any time
4. **Delete on request** — full data deletion within 24 hours
5. **No selling** — user data is never sold to third parties
6. **Anonymized aggregation** — price data shared with DealDekho is stripped of user identity

### 6.2 Consent Flow
1. Install extension → Welcome page explains what data is collected
2. Per-platform toggle: "Allow ShopLens to read prices on Amazon?" (default: OFF)
3. Each toggle shows exactly what will be read
4. "Start Tracking" only activates after at least one platform is enabled
5. Settings page allows revoking consent per-platform at any time

### 6.3 Data Classification

| Data Type | Stored | Shared with DealDekho | User Can Delete |
|---|---|---|---|
| Product prices | Yes (encrypted) | Yes (anonymized) | Yes |
| Cart items | Yes (encrypted) | No | Yes |
| Browsing activity | Yes (user's account only) | No | Yes |
| Spending totals | Yes (aggregated) | No | Yes |
| Pincode/city | Yes (for geo pricing) | Yes (aggregated, not per-user) | Yes |
| Personal info | Minimal (email for account) | No | Yes |

### 6.4 Compliance
- **IT Act 2000 (India)** — consent-based data collection, reasonable security
- **GDPR-aligned** — right to access, right to delete, data portability
- **Chrome Web Store policies** — single-purpose extension, declared permissions, privacy policy

---

## 7. Technical Architecture

### 7.1 Extension Architecture
```
ShopLens Extension/
├── manifest.json          (Manifest V3)
├── background/
│   └── service-worker.ts  (event routing, API calls, badge updates)
├── content/
│   ├── injector.ts        (platform detection + script injection)
│   ├── platforms/
│   │   ├── amazon.ts      (Amazon price/cart extraction)
│   │   ├── flipkart.ts
│   │   ├── myntra.ts
│   │   └── ...
│   └── overlay.ts         (price badge UI injection)
├── popup/
│   └── App.tsx            (cart summary, quick stats)
├── sidepanel/
│   └── Dashboard.tsx      (full analytics dashboard)
├── options/
│   └── Settings.tsx       (privacy controls, consent toggles)
└── shared/
    ├── types.ts
    ├── api.ts             (backend communication)
    └── storage.ts         (chrome.storage wrapper)
```

### 7.2 Backend Architecture
```
ShopLens Backend/
├── API Gateway            (Node.js / Express or Fastify)
│   ├── POST /events       (batch event ingestion)
│   ├── GET  /dashboard    (user's analytics data)
│   ├── GET  /carts        (aggregated cart view)
│   ├── POST /alerts       (price alert management)
│   └── Auth               (JWT via email magic link or Google OAuth)
├── Event Processor        (BullMQ workers)
│   ├── Price updater      (→ DealDekho PlatformListing)
│   ├── Alert checker      (→ notification dispatch)
│   ├── Activity logger    (→ user activity table)
│   └── Analytics aggregator
├── Database               (PostgreSQL — shared platform_db, shoplens schema)
│   ├── user_events        (raw event log, partitioned by month)
│   ├── user_carts         (aggregated cart state per user)
│   ├── user_alerts        (price alert configs)
│   ├── user_budgets       (monthly budget settings)
│   └── price_signals      (anonymized price data → feeds DealDekho)
└── Shared infra           (Redis for queues, same as nexus-service)
```

### 7.3 Data Flow

```
User browses Amazon
    ↓
Content script reads price DOM → sends to service worker
    ↓
Service worker batches events (max 10 or every 30s)
    ↓
POST /api/v1/events (compressed, authenticated)
    ↓
API validates + enqueues to BullMQ
    ↓
Workers process:
  ├── price_signals table (anonymized) → DealDekho reads this
  ├── user_events table (personal) → dashboard reads this
  ├── alert check → notification if price dropped
  └── cart state update → popup reads this
```

### 7.4 Tech Stack

| Component | Technology | Reason |
|---|---|---|
| Extension | TypeScript + React (popup/sidepanel) | Type safety, component reuse |
| Content scripts | Vanilla TS (no framework) | Minimal footprint, fast injection |
| Backend API | Node.js + Fastify | Same ecosystem as nexus-service |
| Database | PostgreSQL (platform_db, shoplens schema) | Shared infra, schema isolation |
| Queue | BullMQ + Redis | Same as nexus-service |
| Auth | NextAuth or custom JWT | Magic link + Google OAuth |
| Dashboard (web) | Next.js (or section within DealDekho) | SSR, same stack |

---

## 8. Revenue Model

| Revenue Stream | Mechanism | Expected |
|---|---|---|
| **Affiliate redirects** | User sees "cheaper on Flipkart" → clicks → affiliate link | Primary revenue |
| **DealDekho data value** | Real-time price data eliminates scraping costs | Cost saving |
| **Premium tier** (Phase 2) | Advanced analytics, unlimited history, export | ₹99-199/month |
| **Anonymized insights** (Phase 3) | Aggregated shopping trends for brands/retailers | B2B revenue |

---

## 9. Metrics and Success Criteria

### Phase 1 (MVP — 3 months)
- Extension installs: 1,000
- Daily active users: 200
- Price data points/day: 5,000
- Platforms supported: 3 (Amazon, Flipkart, Myntra)
- Features: price badge, cart view, basic dashboard

### Phase 2 (Growth — 6 months)
- Extension installs: 10,000
- DAU: 2,000
- Price data points/day: 50,000
- Platforms: 6
- Features: spending analytics, budgets, alerts, full dashboard

### Phase 3 (Scale — 12 months)
- Extension installs: 50,000
- DAU: 10,000
- DealDekho price freshness: < 1 hour for popular products
- Scraper cost reduction: 80%

---

## 10. Risks and Mitigations

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| Chrome Web Store rejection | Blocks launch | Medium | Follow Manifest V3 policies strictly, minimal permissions, clear privacy policy |
| E-commerce sites block extension | Core feature breaks | Low | Extensions read the DOM the user already loaded — no extra requests to block |
| Low install rate | No data generated | Medium | Market as standalone "shopping dashboard", not tied to DealDekho |
| Privacy backlash | Reputation damage | Low | Transparent consent, per-platform toggles, easy data deletion |
| Platform DOM changes | Extraction breaks | High | Fallback to JSON-LD, maintain selector configs as remote JSON (update without extension release) |

---

## 11. Development Roadmap

### Sprint 1 (Week 1-2): Extension Skeleton
- [ ] Manifest V3 setup with TypeScript
- [ ] Platform detection (URL matching)
- [ ] Amazon content script (price extraction)
- [ ] Flipkart content script
- [ ] Service worker with event batching
- [ ] Basic popup UI (cart summary)

### Sprint 2 (Week 3-4): Backend + Data Pipeline
- [ ] Fastify API with event ingestion endpoint
- [ ] PostgreSQL schema (shoplens schema in platform_db)
- [ ] BullMQ event processing workers
- [ ] DealDekho price_signals integration
- [ ] User authentication (magic link)

### Sprint 3 (Week 5-6): Dashboard + Polish
- [ ] Web dashboard (spending analytics, activity feed)
- [ ] Price badge overlay on e-commerce pages
- [ ] Price alert system
- [ ] Myntra + Croma content scripts
- [ ] Privacy controls and consent flow
- [ ] Chrome Web Store submission

### Sprint 4 (Week 7-8): Launch + Iterate
- [ ] Chrome Web Store approval
- [ ] Landing page (shoplens.in)
- [ ] Edge Add-ons submission
- [ ] Bug fixes from beta testers
- [ ] AJIO + Meesho content scripts

---

## 12. Open Questions

1. Should ShopLens be branded separately or as "DealDekho ShopLens"?
2. Web dashboard: standalone app or integrated section within DealDekho?
3. Mobile: should we build a companion app, or is the extension + web dashboard enough?
4. Monetization: affiliate-only, or introduce premium early?
5. Data retention: how long do we keep user activity data? (30 days? 1 year?)

---

## Appendix A: Competitor Analysis

| Product | What they do | What's missing |
|---|---|---|
| **BuyHatke** | Price comparison extension, price history | No cross-platform cart view, no spending analytics |
| **Honey (PayPal)** | Coupon finder, price tracking (US focused) | Not India-optimized, no multi-platform dashboard |
| **CashKaro** | Cashback aggregator | No price tracking, no activity dashboard |
| **PriceDekho** | Price comparison website | No extension, no personalized tracking |
| **Google Shopping** | Price comparison | No personal dashboard, no cart aggregation |

**ShopLens differentiator:** Cross-platform activity dashboard + expense tracking. Nobody does this well for Indian e-commerce.

## Appendix B: Platform Selector Strategy

Selectors for price extraction will be maintained as a **remote JSON config** fetched by the extension on startup (cached locally). This allows updating selectors without releasing a new extension version.

```json
{
  "version": "2026.03.26",
  "platforms": {
    "amazon": {
      "priceSelectors": [".priceToPay .a-price-whole", "#priceblock_ourprice", ".a-price .a-offscreen"],
      "mrpSelectors": [".basisPrice .a-price .a-offscreen", ".priceBlockStrikePriceString"],
      "titleSelector": "#productTitle",
      "imageSelector": "#imgTagWrapperId img",
      "stockSelector": "#availability span",
      "cartSelectors": ["#sc-active-cart .sc-list-item"]
    },
    "flipkart": {
      "priceSelectors": ["._30jeq3._16Jk6d", "._30jeq3"],
      "mrpSelectors": ["._3I9_wc._2p6lqe"],
      "titleSelector": ".B_NuCI",
      "imageSelector": "._396cs4._2amPTt._3qGmMb",
      "stockSelector": "._16FRp0"
    }
  }
}
```
