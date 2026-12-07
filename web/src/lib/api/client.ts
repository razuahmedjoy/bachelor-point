import { ApiError } from './types';

/**
 * Base URL of the API. The server can use a private address (API_URL, e.g.
 * inside Docker); the browser uses the public one.
 */
export function apiBase(): string {
  if (typeof window === 'undefined') {
    return process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/v1';
  }
  return process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/v1';
}

export type Query = Record<string, string | number | boolean | undefined | null | string[]>;

export function toQueryString(query: Query = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    params.set(key, Array.isArray(value) ? value.join(',') : String(value));
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

export async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = (body as { message?: string | string[] } | null)?.message;
    throw new ApiError(response.status, Array.isArray(message) ? message : message ? [message] : []);
  }
  return body as T;
}

/** Public (unauthenticated) GET, usable from server and browser. */
export async function apiGet<T>(path: string, query?: Query, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase()}${path}${toQueryString(query)}`, {
    ...init,
    headers: { Accept: 'application/json', ...init?.headers },
  });
  return parseResponse<T>(response);
}
