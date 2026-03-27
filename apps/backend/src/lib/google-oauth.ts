import { env } from './env';
import { logger } from './logger';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';

function getClientId(): string {
  const id = env.GOOGLE_CLIENT_ID;
  if (!id) {
    throw new Error('GOOGLE_CLIENT_ID environment variable is required');
  }
  return id;
}

function getClientSecret(): string {
  const secret = env.GOOGLE_CLIENT_SECRET;
  if (!secret) {
    throw new Error('GOOGLE_CLIENT_SECRET environment variable is required');
  }
  return secret;
}

export function getGoogleAuthUrl(redirectUri: string): string {
  const params = new URLSearchParams({
    client_id: getClientId(),
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'consent',
  });

  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

interface GoogleTokenResponse {
  access_token: string;
  id_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
}

interface GoogleUserInfo {
  sub: string;
  email: string;
  name?: string;
  picture?: string;
  email_verified?: boolean;
}

export async function exchangeGoogleCode(
  code: string,
  redirectUri: string,
): Promise<{ email: string; googleId: string; name?: string }> {
  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: getClientId(),
      client_secret: getClientSecret(),
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });

  if (!tokenRes.ok) {
    const text = await tokenRes.text();
    logger.error({ status: tokenRes.status, body: text }, 'Google token exchange failed');
    throw new Error(`Google token exchange failed: ${tokenRes.status}`);
  }

  const tokenData = (await tokenRes.json()) as GoogleTokenResponse;

  // Fetch user info using access token
  const userRes = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });

  if (!userRes.ok) {
    const text = await userRes.text();
    logger.error({ status: userRes.status, body: text }, 'Google userinfo fetch failed');
    throw new Error(`Google userinfo failed: ${userRes.status}`);
  }

  const userInfo = (await userRes.json()) as GoogleUserInfo;

  return {
    email: userInfo.email,
    googleId: userInfo.sub,
    name: userInfo.name,
  };
}
