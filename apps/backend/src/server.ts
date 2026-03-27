import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { serve } from '@hono/node-server';
import { env } from './lib/env';
import { logger } from './lib/logger';
import { prisma } from './lib/db';
import { authMiddleware } from './middleware/auth';
import { rateLimitMiddleware } from './middleware/rate-limit';
import { eventsRoute } from './routes/events';
import { telemetryRoute } from './routes/telemetry';
import { authRoute } from './routes/auth';
import { dashboardRoute } from './routes/dashboard';
import { cartsRoute } from './routes/carts';
import { alertsRoute } from './routes/alerts';
import { budgetsRoute } from './routes/budgets';
import { userRoute } from './routes/user';
import { integrationRoute } from './routes/integration';
import { priceHistoryRoute } from './routes/price-history';
import { wishlistRoute } from './routes/wishlist';
import { couponsRoute } from './routes/coupons';
import { startWorkers, stopWorkers } from './workers/index';
import Redis from 'ioredis';

const app = new Hono();

// Global middleware
app.use('*', cors({
  origin: [
    'chrome-extension://*',
    'http://localhost:3000',
    'http://localhost:4002',
  ],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'X-Integration-Key'],
}));

app.use('*', rateLimitMiddleware);
app.use('*', authMiddleware);

// Global error handler
app.onError((err, c) => {
  logger.error({ err, path: c.req.path, method: c.req.method }, 'Unhandled error');
  return c.json({ success: false, error: 'Internal server error' }, 500);
});

// Health check
app.get('/health', async (c) => {
  let dbStatus: 'connected' | 'disconnected' = 'disconnected';
  let redisStatus: 'connected' | 'disconnected' = 'disconnected';

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch {
    dbStatus = 'disconnected';
  }

  try {
    const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: 1, lazyConnect: true });
    await redis.ping();
    await redis.quit();
    redisStatus = 'connected';
  } catch {
    redisStatus = 'disconnected';
  }

  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '0.1.0',
    uptime: process.uptime(),
    services: {
      database: dbStatus,
      redis: redisStatus,
    },
  });
});

// Routes
app.route('/api/v1/events', eventsRoute);
app.route('/api/v1/telemetry', telemetryRoute);
app.route('/api/v1/auth', authRoute);
app.route('/api/v1/dashboard', dashboardRoute);
app.route('/api/v1/carts', cartsRoute);
app.route('/api/v1/alerts', alertsRoute);
app.route('/api/v1/budgets', budgetsRoute);
app.route('/api/v1/user', userRoute);
app.route('/api/v1/integration', integrationRoute);
app.route('/api/v1/price-history', priceHistoryRoute);
app.route('/api/v1/wishlist', wishlistRoute);
app.route('/api/v1/coupons', couponsRoute);

// Start server
const port = env.PORT;

const server = serve({ fetch: app.fetch, port }, () => {
  logger.info({ port }, `ShopLens API running on port ${port}`);
  startWorkers();
});

// Graceful shutdown
function gracefulShutdown(signal: string): void {
  logger.info({ signal }, 'Received shutdown signal');
  void stopWorkers().then(() => {
    server.close(() => {
      logger.info('Server closed');
      process.exit(0);
    });
  });
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export { app };
