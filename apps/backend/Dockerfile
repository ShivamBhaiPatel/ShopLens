FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9 --activate

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/shared/package.json packages/shared/
COPY apps/backend/package.json apps/backend/
RUN pnpm install --frozen-lockfile --filter @shoplens/backend...

FROM base AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules
COPY --from=deps /app/apps/backend/node_modules ./apps/backend/node_modules
COPY packages/shared/ packages/shared/
COPY apps/backend/ apps/backend/
COPY tsconfig.base.json ./
RUN cd packages/shared && pnpm build
RUN cd apps/backend && npx prisma generate && pnpm build

FROM node:22-alpine AS runtime
WORKDIR /app
RUN addgroup -g 1001 -S shoplens && adduser -S shoplens -u 1001
COPY --from=build /app/apps/backend/dist ./dist
COPY --from=build /app/apps/backend/node_modules ./node_modules
COPY --from=build /app/apps/backend/src/prisma ./prisma
USER shoplens
EXPOSE 4002
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:4002/health || exit 1
CMD ["node", "dist/server.js"]
