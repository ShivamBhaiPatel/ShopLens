import type { Context, Next } from 'hono';
import * as jose from 'jose';
import { verifyToken } from '../lib/jwt';

const PUBLIC_PATHS = ['/health', '/api/v1/auth', '/api/v1/integration', '/api/v1/coupons', '/api/v1/price-history'];

export async function authMiddleware(c: Context, next: Next): Promise<Response | void> {
  const path = c.req.path;

  if (PUBLIC_PATHS.some((p) => path === p || path.startsWith(p + '/'))) {
    return next();
  }

  const header = c.req.header('Authorization');
  if (!header?.startsWith('Bearer ')) {
    return c.json({ success: false, error: 'Missing or invalid Authorization header', errorCode: 'missing_token' }, 401);
  }

  const token = header.slice(7);
  const result = await verifyToken(token);

  if (!result) {
    // Check if it's specifically an expiration issue
    try {
      const secret = process.env.JWT_SECRET;
      if (secret) {
        const key = new TextEncoder().encode(secret);
        await jose.jwtVerify(token, key);
      }
    } catch (err) {
      if (err instanceof jose.errors.JWTExpired) {
        return c.json({ success: false, error: 'Token expired', errorCode: 'token_expired' }, 401);
      }
    }

    return c.json({ success: false, error: 'Invalid token', errorCode: 'invalid_token' }, 401);
  }

  c.set('userId', result.userId);
  return next();
}
