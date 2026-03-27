import type { Context, Next } from 'hono';
import { env } from '../lib/env';

const INTEGRATION_KEY = env.DEALDEKHO_INTEGRATION_KEY;

export async function integrationAuthMiddleware(c: Context, next: Next): Promise<Response | void> {
  if (!INTEGRATION_KEY) {
    return c.json({ success: false, error: 'Integration not configured' }, 503);
  }

  const key = c.req.header('X-Integration-Key');

  if (!key || key !== INTEGRATION_KEY) {
    return c.json({ success: false, error: 'Invalid or missing integration key' }, 401);
  }

  return next();
}
