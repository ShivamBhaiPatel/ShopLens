# ShopLens

**Cross-platform shopping dashboard and activity tracker for Indian e-commerce.**

ShopLens is a browser extension that tracks your shopping activity across Amazon, Flipkart, Myntra, Croma, and other Indian stores — with your explicit consent. It gives you a unified view of your carts, spending, and price changes across every platform.

---

## What It Does

- **Cart Aggregator** — See all your cart items across every platform in one view
- **Price Tracking** — Get notified when prices drop on products you've viewed
- **Spending Analytics** — Track monthly spending by platform and category
- **Price Badge** — See "cheaper on Flipkart" while browsing Amazon
- **Budget Alerts** — Set monthly spending limits and get warnings
- **Activity Feed** — Chronological view of your shopping across all platforms

## How It Works

```
You browse Amazon/Flipkart/Myntra normally
    ↓
ShopLens reads product prices from the page you're already viewing
    ↓
Data is stored securely in your ShopLens account
    ↓
Dashboard shows unified view: carts, spending, price history, alerts
```

**No bot scraping.** ShopLens reads pages you already have open — it doesn't make additional requests to any e-commerce site.

## Supported Platforms

| Platform | Status |
|---|---|
| Amazon India | Phase 1 |
| Flipkart | Phase 1 |
| Myntra | Phase 1 |
| Croma | Phase 2 |
| AJIO | Phase 2 |
| Meesho | Phase 2 |
| Nykaa | Phase 2 |
| Tata CLiQ | Phase 3 |

## Privacy

ShopLens is built on explicit consent:

- **Per-platform toggles** — enable/disable tracking for each platform individually
- **See your data** — view exactly what was collected, when
- **Export anytime** — download all your data as JSON/CSV
- **Delete anytime** — full data deletion within 24 hours
- **No selling** — your data is never sold to third parties
- **Minimal collection** — only prices, product names, and cart items on supported e-commerce sites

ShopLens does **NOT** collect: passwords, payment info, personal messages, non-e-commerce browsing, keystrokes, or form inputs.

## Architecture

```
ShopLens/
├── extension/              Chrome/Edge extension (Manifest V3)
│   ├── background/         Service worker (event batching, API calls)
│   ├── content/            Platform-specific DOM extractors
│   │   ├── platforms/      Amazon, Flipkart, Myntra extractors
│   │   └── overlay.ts      Price badge injection
│   ├── popup/              Extension popup (React)
│   ├── sidepanel/          Full dashboard (React)
│   └── options/            Privacy settings (React)
│
├── backend/                API + event processing
│   ├── api/                Fastify REST API
│   ├── workers/            BullMQ event processors
│   ├── prisma/             Database schema
│   └── integrations/       DealDekho price feed
│
├── dashboard/              Web dashboard (Next.js) — optional standalone
│
├── docs/
│   ├── PRD.md              Product Requirements Document
│   ├── PRIVACY.md          Privacy policy
│   └── ARCHITECTURE.md     Technical deep-dive
│
└── config/
    └── selectors.json      Remote selector config (hot-updatable)
```

## Tech Stack

| Component | Technology |
|---|---|
| Extension | TypeScript, React, Manifest V3 |
| Content scripts | Vanilla TypeScript (minimal footprint) |
| Backend | Node.js, Fastify, BullMQ |
| Database | PostgreSQL (shared platform_db, shoplens schema) |
| Queue | Redis + BullMQ |
| Auth | Magic link + Google OAuth |
| Dashboard | Next.js (or integrated into DealDekho) |

## Development Roadmap

| Sprint | Timeline | Deliverables |
|---|---|---|
| **1** | Week 1-2 | Extension skeleton, Amazon + Flipkart extractors, popup UI |
| **2** | Week 3-4 | Backend API, event pipeline, DB schema, auth |
| **3** | Week 5-6 | Dashboard, price badge, alerts, Myntra + Croma, Chrome Web Store submission |
| **4** | Week 7-8 | Launch, Edge Add-ons, bug fixes, AJIO + Meesho |

## Relationship to DealDekho

ShopLens feeds anonymized price data into DealDekho's price comparison engine:
- Every product price a ShopLens user sees becomes a real-time price signal for DealDekho
- At 10,000 users, this generates ~50,000 price data points/day
- Eliminates the need for fragile web scraping for covered products
- Prices are geo-accurate (reflects user's actual city/pincode)

ShopLens works as a standalone product and does not require a DealDekho account.

## Revenue Model

| Stream | Mechanism |
|---|---|
| Affiliate links | "Cheaper on Flipkart" → affiliate redirect |
| Premium tier (Phase 2) | Advanced analytics, unlimited history — ₹99-199/month |
| DealDekho synergy | Eliminates scraping costs, improves data freshness |

## Local Development

```bash
# Prerequisites: Node.js 20+, pnpm

# Install dependencies
pnpm install

# Build extension
pnpm run build:extension

# Load in Chrome
# 1. Go to chrome://extensions
# 2. Enable Developer Mode
# 3. Click "Load unpacked"
# 4. Select extension/dist/

# Run backend
pnpm run dev:backend

# Run dashboard
pnpm run dev:dashboard
```

## Contributing

This is currently a private project under the DealDekho umbrella. See [PRD.md](docs/PRD.md) for the full product specification.

## License

Proprietary — DealDekho Team
