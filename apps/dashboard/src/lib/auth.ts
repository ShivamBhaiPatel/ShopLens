const TOKEN_KEY = 'shoplens_access_token';
const REFRESH_KEY = 'shoplens_refresh_token';
const EXPIRES_KEY = 'shoplens_token_expires';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setTokens(access: string, refresh: string, expiresAt: number): void {
  localStorage.setItem(TOKEN_KEY, access);
  localStorage.setItem(REFRESH_KEY, refresh);
  localStorage.setItem(EXPIRES_KEY, String(expiresAt));
}

export function clearTokens(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(EXPIRES_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(REFRESH_KEY);
}

export function isAuthenticated(): boolean {
  const token = getToken();
  const expires = localStorage.getItem(EXPIRES_KEY);
  if (!token || !expires) return false;
  return Date.now() < Number(expires);
}
