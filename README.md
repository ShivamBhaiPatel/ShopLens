# ShopLens

**A browser extension that unifies your shopping experience across Indian e-commerce platforms.**

## What is ShopLens?

ShopLens is a privacy-first Chrome/Edge extension that tracks your shopping activity across Amazon India, Flipkart, Myntra, and other Indian stores -- with your explicit consent. It aggregates carts, tracks price drops, analyzes spending patterns, and shows cross-platform price comparisons, all from a single dashboard.

## Features

- **Unified Cart View** -- See all your cart items across every platform in one place
- **Price Drop Alerts** -- Get notified when prices drop on products you have viewed
- **Spending Analytics** -- Track monthly spending by platform and category with budget alerts
- **Cross-Platform Price Badge** -- See "cheaper on Flipkart" while browsing Amazon
- **Activity Feed** -- Chronological view of your shopping across all platforms
- **Privacy Controls** -- Per-platform toggles, full data export, and one-click deletion
- **DealDekho Integration** -- Anonymized price signals feed real-time data to DealDekho

## Architecture

ShopLens is a Turborepo monorepo with four packages:

| Package | Description |
|---|---|
| `apps/extension` | WXT-based Chrome/Edge Manifest V3 browser extension |
| `apps/backend` | Hono REST API with BullMQ workers for event processing |
| `apps/dashboard` | Next.js 15 web dashboard for analytics and settings |
| `packages/shared` | Shared TypeScript types, Zod schemas, URL normalizer, constants |

Data flows from the extension (DOM extraction via JSON-LD or CSS selectors) through the backend API into PostgreSQL, with Redis-backed BullMQ for async event processing. The dashboard reads from the same database to render analytics.

## Tech Stack

| Layer | Technology |
|---|---|
| Extension | TypeScript, React 19, WXT (Manifest V3) |
| Content Scripts | Vanilla TypeScript (minimal DOM footprint) |
| Backend API | Hono, Node.js |
| Database | PostgreSQL (standalone `shoplens_db`) |
| Queue | Redis + BullMQ |
| ORM | Prisma |
| Auth | Magic link (Resend) + Google OAuth (jose JWTs) |
| Dashboard | Next.js 15 (App Router), Recharts |
| Validation | Zod at every boundary |
| Monorepo | Turborepo + pnpm workspaces |

## Getting Started

### Prerequisites

- Node.js 22+
- pnpm 9+
- PostgreSQL (running locally or remote)
- Redis (running locally or remote)

### Setup

```bash
# Clone the repository
git clone https://github.com/your-org/ShopLens.git
cd ShopLens

# Install dependencies
pnpm install

# Set up environment variables
cp apps/backend/.env.example apps/backend/.env
# Edit .env with your DATABASE_URL, REDIS_URL, JWT_SECRET

# Run database migrations
pnpm --filter @shoplens/backend exec prisma migrate deploy

# Generate Prisma client
pnpm --filter @shoplens/backend exec prisma generate

# Build shared package
pnpm --filter @shoplens/shared build

# Start all services in development
pnpm dev
```

### Load Extension in Chrome

1. Go to `chrome://extensions`
2. Enable **Developer Mode** (top right)
3. Click **Load unpacked**
4. Select `apps/extension/.output/chrome-mv3-dev`

## Project Structure

```
ShopLens/
├── apps/
│   ├── backend/              Hono API + BullMQ workers
│   │   ├── src/
│   │   │   ├── lib/          Core utilities (db, jwt, queue, email)
│   │   │   ├── middleware/   Auth, rate-limit, integration auth
│   │   │   ├── prisma/       Schema and migrations
│   │   │   ├── routes/       REST API route handlers
│   │   │   ├── workers/      BullMQ event processors
│   │   │   └── server.ts     Entry point
│   │   └── package.json
│   ├── dashboard/            Next.js 15 web dashboard
│   │   └── package.json
│   └── extension/            WXT Chrome/Edge extension
│       ├── entrypoints/      Background, content, popup, sidepanel
│       └── package.json
├── packages/
│   └── shared/               Types, Zod schemas, constants
│       └── package.json
├── turbo.json                Turborepo pipeline config
├── tsconfig.base.json        Shared TypeScript config
├── vitest.workspace.ts       Vitest workspace config
├── eslint.config.js          ESLint 9 flat config
├── .prettierrc               Prettier config
└── package.json              Root workspace config
```

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start all services in development mode |
| `pnpm build` | Build all packages |
| `pnpm test` | Run all tests via Vitest |
| `pnpm lint` | Lint all packages |
| `pnpm typecheck` | Type-check all packages |
| `pnpm --filter @shoplens/backend dev` | Start backend only |
| `pnpm --filter @shoplens/extension dev` | Start extension dev server |
| `pnpm --filter @shoplens/dashboard dev` | Start dashboard on port 3001 |
| `pnpm --filter @shoplens/shared build` | Build shared package |

## Contributing

1. Create a feature branch from `development`
2. Follow conventions: TypeScript strict, no `any`, Zod at every boundary
3. Use kebab-case for filenames, PascalCase for types, camelCase for functions
4. Place tests alongside source files as `foo.test.ts`
5. Use conventional commits (e.g., `feat:`, `fix:`, `chore:`)

## License

MIT
