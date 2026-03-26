# ShopLens — Technical Architecture

## Data Flow

```
┌──────────────────────────────────────────────────────────┐
│  Browser Extension (Manifest V3)                          │
│                                                          │
│  Content Scripts (per-platform)                          │
│  ┌─────────┐ ┌──────────┐ ┌────────┐ ┌───────┐         │
│  │ Amazon  │ │ Flipkart │ │ Myntra │ │ Croma │  ...     │
│  └────┬────┘ └────┬─────┘ └───┬────┘ └───┬───┘         │
│       └───────────┴────────────┴──────────┘             │
│                        ↓                                 │
│  Service Worker (background)                             │
│  ├── Event batching (max 10 events or every 30s)        │
│  ├── Local cache (chrome.storage)                       │
│  ├── Badge updates ("3 cheaper" notification)           │
│  └── POST /api/v1/events → Backend                      │
│                                                          │
│  Popup / Sidepanel (React)                              │
│  ├── Cart aggregator view                               │
│  ├── Quick stats                                        │
│  └── Price alerts                                       │
└──────────────────────────────────────────────────────────┘
                         │
                         │ HTTPS (batched events)
                         ↓
┌──────────────────────────────────────────────────────────┐
│  Backend (Fastify + BullMQ)                              │
│                                                          │
│  API Gateway                                             │
│  ├── POST /api/v1/events     (event ingestion)          │
│  ├── GET  /api/v1/dashboard  (user analytics)           │
│  ├── GET  /api/v1/carts      (aggregated carts)         │
│  ├── POST /api/v1/alerts     (alert CRUD)               │
│  └── Auth (JWT magic link / Google OAuth)               │
│                                                          │
│  Event Queue (BullMQ + Redis)                           │
│  ├── price-signals    → Update DealDekho prices         │
│  ├── user-activity    → Activity feed / analytics       │
│  ├── alert-check      → Price drop notifications        │
│  └── cart-sync        → Cart state aggregation          │
│                                                          │
│  Database (PostgreSQL — platform_db, schema: shoplens)  │
│  ├── user_events      (partitioned by month)            │
│  ├── user_carts       (per-user, per-platform)          │
│  ├── user_alerts      (target price configs)            │
│  ├── user_budgets     (monthly limits)                  │
│  └── price_signals    (anonymized → DealDekho feed)     │
└──────────────────────────────────────────────────────────┘
                         │
                         │ price_signals table
                         ↓
┌──────────────────────────────────────────────────────────┐
│  DealDekho (existing)                                    │
│                                                          │
│  Reads price_signals from shoplens schema                │
│  ├── Updates PlatformListing (fresh price)              │
│  ├── Creates PriceSnapshot (history)                    │
│  └── Runs alert engine (if price dropped)               │
│                                                          │
│  Result: real-time geo-accurate prices without scraping  │
└──────────────────────────────────────────────────────────┘
```

## Extension Permissions (Manifest V3)

```json
{
  "permissions": [
    "storage",
    "activeTab",
    "alarms",
    "notifications",
    "sidePanel"
  ],
  "host_permissions": [
    "https://www.amazon.in/*",
    "https://www.flipkart.com/*",
    "https://www.myntra.com/*",
    "https://www.croma.com/*",
    "https://www.ajio.com/*",
    "https://meesho.com/*",
    "https://api.shoplens.in/*"
  ]
}
```

**Why these permissions:**
- `storage` — cache prices locally, store user preferences
- `activeTab` — read the current tab's DOM (only on e-commerce sites)
- `alarms` — periodic event batching
- `notifications` — price drop alerts
- `sidePanel` — full dashboard view
- `host_permissions` — explicitly limited to supported e-commerce sites + our API

**NOT requested:** `tabs`, `history`, `bookmarks`, `webRequest`, `webNavigation` — we don't need to see anything outside of supported e-commerce pages.

## Selector Update Strategy

Selectors are NOT hardcoded in the extension. They're fetched from a remote config:

```
Extension starts → GET https://api.shoplens.in/config/selectors.json
                → Cached in chrome.storage (24h TTL)
                → Used by content scripts for DOM extraction
```

When Amazon/Flipkart changes their DOM, we update `selectors.json` on the server — all extensions pick up the change within 24 hours without a Chrome Web Store update.

## Security

- All API communication over HTTPS
- JWT tokens with 7-day expiry, refresh via magic link
- Event payloads validated with Zod schemas
- Rate limiting: 100 events/minute per user
- Price data sanitized: must be within ₹1 - ₹10,00,000 range
- No PII in price_signals table (user_id stripped before DealDekho feed)
