import type { EventBatch, TelemetryBatch, ApiResponse, AuthTokens } from '@shoplens/shared';
import { API_BASE_URL, API_VERSION } from '@shoplens/shared';

const BASE = `${API_BASE_URL}/${API_VERSION}`;

export class NetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NetworkError';
  }
}

export class AuthError extends Error {
  readonly code: string;
  constructor(message: string, code = 'auth_error') {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}

export class ServerError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ServerError';
    this.status = status;
  }
}

export type ApiError = NetworkError | AuthError | ServerError;

async function request<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    accessToken?: string;
  } = {},
): Promise<ApiResponse<T>> {
  const { method = 'POST', body, accessToken } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    throw new NetworkError(message);
  }

  if (res.status === 401) {
    const data = await res.json().catch(() => ({})) as Record<string, unknown>;
    const code = typeof data['errorCode'] === 'string' ? data['errorCode'] : 'unauthorized';
    throw new AuthError(`Unauthorized: ${res.status}`, code);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => 'unknown');
    throw new ServerError(`HTTP ${res.status}: ${text}`, res.status);
  }

  const data = (await res.json()) as ApiResponse<T>;
  return data;
}

export async function postEvents(
  batch: EventBatch,
  accessToken?: string,
): Promise<ApiResponse<{ accepted: number; duplicates: number }>> {
  return request<{ accepted: number; duplicates: number }>('/events', { body: batch, accessToken });
}

export async function postTelemetry(batch: TelemetryBatch): Promise<ApiResponse<void>> {
  return request<void>('/telemetry', { body: batch });
}

export async function refreshToken(token: string): Promise<AuthTokens | null> {
  try {
    const result = await request<AuthTokens>('/auth/refresh', {
      body: { refreshToken: token },
    });
    return result.data ?? null;
  } catch (err) {
    if (err instanceof AuthError) {
      return null;
    }
    throw err;
  }
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  delays = [1000, 3000, 9000],
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (err instanceof AuthError || err instanceof ServerError) {
        throw err;
      }
      if (attempt < maxRetries) {
        const delay = delays[attempt] ?? delays[delays.length - 1] ?? 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  throw lastError;
}
