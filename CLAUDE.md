# CLAUDE.md — ShopLens

## Overview
ShopLens is a browser extension + backend service that tracks e-commerce activity across Indian online stores (with consent). Provides a personal shopping dashboard and feeds real-time price data to DealDekho.

## Project Structure
Turborepo monorepo with pnpm workspaces:
- `apps/extension` — WXT-based Chrome/Edge Manifest V3 extension
- `apps/backend` — Hono API + BullMQ workers (port 4002)
- `apps/dashboard` — Next.js 15 web app (port 3001)
- `packages/shared` — @shoplens/shared: types, Zod schemas, URL normalizer, constants

## Tech Stack
- Extension: WXT + TypeScript + React 19 (content scripts are vanilla TS)
- Backend: Hono + Prisma + BullMQ + Redis
- Dashboard: Next.js 15 (App Router)
- Database: PostgreSQL (`shoplens_db` — standalone, NOT shared with DealDekho)
- Auth: JWT (magic link via Resend + Google OAuth)
- Validation: Zod at every boundary

## Key Docs
- `docs/PRD.md` — Full product requirements
- `docs/ARCHITECTURE.md` — Data flow, permissions, security
- `.github/prompts/lead.md` — Project lead agent prompt

## Architectural Mandates
- JSON-LD extraction first, CSS selectors as fallback
- `clientEventId` for server-side idempotency
- URL normalization: strip all query params except product IDs
- Client-side telemetry for extraction failures
- Standalone DB with explicit DealDekho integration boundary

## Commands
```bash
pnpm install
pnpm turbo build
pnpm turbo test
pnpm --filter @shoplens/extension dev
pnpm --filter @shoplens/backend dev
pnpm --filter @shoplens/dashboard dev
```

## Docker
```bash
docker compose up -d          # Start Postgres + Redis + Backend
docker compose down           # Stop all
```

## Database
```bash
pnpm --filter @shoplens/backend exec prisma migrate dev    # Run migrations
pnpm --filter @shoplens/backend exec prisma studio         # DB browser
pnpm --filter @shoplens/backend exec prisma db seed        # Seed data
```

## Extension
```bash
pnpm --filter @shoplens/extension dev                      # Dev mode with HMR
pnpm --filter @shoplens/extension build                    # Production build
# Load unpacked from apps/extension/.output/chrome-mv3/
```

## Landing
```bash
pnpm --filter @shoplens/landing dev                        # Serve locally
```

## Conventions
- TypeScript strict, no `any`
- Zod at every boundary
- Files: kebab-case. Types: PascalCase. Functions: camelCase
- Tests: `foo.test.ts` alongside `foo.ts`
- Conventional commits, no co-author lines
- Shared types from `@shoplens/shared`, never duplicated

## Sprint Status
- Sprint 1 (Core Infrastructure): COMPLETE -- monorepo, Prisma schema, Hono API, shared package
- Sprint 2 (Extension + Dashboard): COMPLETE -- WXT extension, content scripts, side panel, Next.js dashboard
- Sprint 3 (Alerts, Budgets, Integration): COMPLETE -- price alerts, budget tracking, DealDekho integration API
- Sprint 4 (Launch Prep): COMPLETE -- CI/CD, Docker, Chrome/Edge store assets, privacy policy, seed data
