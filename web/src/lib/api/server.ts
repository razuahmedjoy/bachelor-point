import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { ACCESS_COOKIE } from '../auth/cookies';
import { apiBase, parseResponse, toQueryString, type Query } from './client';
import { ApiError, type User } from './types';

/**
 * Authenticated call to the API from the server (Server Components, Server
 * Actions), with the access token from the session cookie. The proxy keeps
 * that cookie fresh, so there is no refresh logic here.
 */
export async function apiAuthed<T>(
  path: string,
  init: { method?: string; body?: unknown; query?: Query } = {},
): Promise<T> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) throw new ApiError(401, ['Not signed in']);
  const response = await fetch(`${apiBase()}${path}${toQueryString(init.query)}`, {
    method: init.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
  });
  return parseResponse<T>(response);
}

/** The signed-in user, or null. Deduplicated per request. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) return null;
  try {
    return await apiAuthed<User>('/me');
  } catch {
    return null;
  }
});
