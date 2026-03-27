import { Hono } from 'hono';
import { z } from 'zod';
import * as jose from 'jose';
import { signAccessToken, signRefreshToken } from '../lib/jwt';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';
import { sendMagicLink } from '../lib/email';
import { getGoogleAuthUrl, exchangeGoogleCode } from '../lib/google-oauth';
import type { AuthTokens } from '@shoplens/shared';

export const authRoute = new Hono();

const magicLinkSchema = z.object({
  email: z.string().email(),
});

const verifySchema = z.object({
  email: z.string().email(),
  token: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

function getMagicTokenSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required');
  }
  return new TextEncoder().encode(secret + ':magic');
}

async function generateMagicToken(email: string): Promise<string> {
  const token = await new jose.SignJWT({ email, purpose: 'magic-link' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('10m')
    .sign(getMagicTokenSecret());

  return token;
}

async function verifyMagicToken(token: string): Promise<{ email: string } | null> {
  try {
    const { payload } = await jose.jwtVerify(token, getMagicTokenSecret());
    if (payload.purpose !== 'magic-link' || typeof payload.email !== 'string') {
      return null;
    }
    return { email: payload.email };
  } catch {
    return null;
  }
}

async function createTokenPair(userId: string): Promise<AuthTokens> {
  const accessToken = await signAccessToken(userId);
  const refreshTokenValue = await signRefreshToken(userId);
  const expiresAt = Date.now() + 15 * 60 * 1000;

  // Store refresh token in DB
  await prisma.refreshToken.create({
    data: {
      token: refreshTokenValue,
      userId,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return { accessToken, refreshToken: refreshTokenValue, expiresAt };
}

// POST /magic-link
authRoute.post('/magic-link', async (c) => {
  const body = await c.req.json();
  const parsed = magicLinkSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ success: false, error: parsed.error.flatten() }, 400);
  }

  const { email } = parsed.data;

  try {
    const token = await generateMagicToken(email);

    // Store token hash in DB
    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(token));
    const tokenHash = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    await prisma.magicToken.create({
      data: {
        email,
        tokenHash,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    await sendMagicLink(email, token);

    return c.json({ success: true, message: 'Check your email' });
  } catch (err) {
    logger.error({ err, email }, 'Failed to send magic link');
    return c.json({ success: false, error: 'Failed to send magic link' }, 500);
  }
});

// POST /verify
authRoute.post('/verify', async (c) => {
  const body = await c.req.json();
  const parsed = verifySchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ success: false, error: parsed.error.flatten() }, 400);
  }

  const { email, token } = parsed.data;

  // Verify the JWT magic token
  const magicResult = await verifyMagicToken(token);
  if (!magicResult || magicResult.email !== email) {
    return c.json({ success: false, error: 'Invalid or expired token' }, 401);
  }

  // Check DB record
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(token));
  const tokenHash = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const magicRecord = await prisma.magicToken.findUnique({ where: { tokenHash } });
  if (!magicRecord || magicRecord.used || magicRecord.expiresAt < new Date()) {
    return c.json({ success: false, error: 'Token already used or expired' }, 401);
  }

  // Mark token as used
  await prisma.magicToken.update({
    where: { id: magicRecord.id },
    data: { used: true },
  });

  // Upsert user
  const user = await prisma.user.upsert({
    where: { email },
    create: { email },
    update: {},
  });

  const tokens = await createTokenPair(user.id);

  return c.json({
    success: true,
    data: {
      ...tokens,
      user: { id: user.id, email: user.email },
    },
  });
});

// POST /refresh
authRoute.post('/refresh', async (c) => {
  const body = await c.req.json();
  const parsed = refreshSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ success: false, error: parsed.error.flatten() }, 400);
  }

  const { refreshToken: refreshTokenInput } = parsed.data;

  // Find and validate refresh token in DB
  const storedToken = await prisma.refreshToken.findUnique({
    where: { token: refreshTokenInput },
  });

  if (!storedToken || storedToken.expiresAt < new Date()) {
    if (storedToken) {
      // Clean up expired token
      await prisma.refreshToken.delete({ where: { id: storedToken.id } });
    }
    return c.json({ success: false, error: 'Invalid or expired refresh token', errorCode: 'token_expired' }, 401);
  }

  // Delete old refresh token (rotation)
  await prisma.refreshToken.delete({ where: { id: storedToken.id } });

  // Generate new pair
  const tokens = await createTokenPair(storedToken.userId);

  return c.json({ success: true, data: tokens });
});

// GET /google
authRoute.get('/google', (c) => {
  try {
    const apiUrl = process.env.API_URL ?? `http://localhost:${process.env.PORT ?? '4002'}`;
    const redirectUri = `${apiUrl}/api/v1/auth/google/callback`;
    const authUrl = getGoogleAuthUrl(redirectUri);
    return c.redirect(authUrl);
  } catch (err) {
    logger.error({ err }, 'Failed to generate Google auth URL');
    return c.json({ success: false, error: 'Google OAuth not configured' }, 500);
  }
});

// GET /google/callback
authRoute.get('/google/callback', async (c) => {
  const code = c.req.query('code');
  if (!code) {
    return c.json({ success: false, error: 'Missing authorization code' }, 400);
  }

  try {
    const apiUrl = process.env.API_URL ?? `http://localhost:${process.env.PORT ?? '4002'}`;
    const redirectUri = `${apiUrl}/api/v1/auth/google/callback`;

    const { email, googleId, name } = await exchangeGoogleCode(code, redirectUri);

    // Upsert user
    const user = await prisma.user.upsert({
      where: { email },
      create: { email, googleId, name },
      update: { googleId, name },
    });

    const tokens = await createTokenPair(user.id);

    // Redirect to dashboard with tokens in URL fragment
    const dashboardUrl = process.env.DASHBOARD_URL ?? 'https://app.shoplens.in';
    const fragment = new URLSearchParams({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: String(tokens.expiresAt),
    }).toString();

    return c.redirect(`${dashboardUrl}/auth/callback#${fragment}`);
  } catch (err) {
    logger.error({ err }, 'Google OAuth callback failed');
    return c.json({ success: false, error: 'Google authentication failed' }, 500);
  }
});
