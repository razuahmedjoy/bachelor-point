'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { hasLocale, type Locale } from '@/i18n/config';
import { apiBase, parseResponse } from '@/lib/api/client';
import { ApiError, type AuthResponse } from '@/lib/api/types';
import { ACCESS_COOKIE, accessCookieOptions, REFRESH_COOKIE, refreshCookieOptions } from '@/lib/auth/cookies';

export interface AuthFormState {
  error?: 'invalid' | 'emailTaken' | 'generic' | 'validation';
  messages?: string[];
}

async function startSession(auth: AuthResponse) {
  const jar = await cookies();
  jar.set(ACCESS_COOKIE, auth.accessToken, accessCookieOptions(auth.expiresIn));
  jar.set(REFRESH_COOKIE, auth.refreshToken, refreshCookieOptions);
}

/**
 * Where to go after signing in: the `?next=` of the page the form was posted
 * from (its Referer). Only same-site paths: never redirect to another origin.
 */
async function nextPath(locale: Locale): Promise<string> {
  let next = '';
  try {
    const referer = (await headers()).get('referer');
    next = referer ? (new URL(referer).searchParams.get('next') ?? '') : '';
  } catch {
    next = '';
  }
  return next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : `/${locale}`;
}

function localeOf(formData: FormData): Locale {
  const value = String(formData.get('locale') ?? '');
  return hasLocale(value) ? value : 'bn';
}

async function post(path: string, body: unknown): Promise<AuthResponse> {
  const response = await fetch(`${apiBase()}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  return parseResponse<AuthResponse>(response);
}

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = localeOf(formData);
  try {
    const auth = await post('/auth/token', {
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
    });
    await startSession(auth);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 400)) return { error: 'invalid' };
    return { error: 'generic' };
  }
  redirect(await nextPath(locale));
}

export async function registerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = localeOf(formData);
  const phone = String(formData.get('phone') ?? '').trim();
  try {
    const auth = await post('/auth/register', {
      name: String(formData.get('name') ?? ''),
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
      ...(phone ? { phone } : {}),
      preferredLocale: locale,
    });
    await startSession(auth);
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) return { error: 'emailTaken' };
    if (error instanceof ApiError && error.status === 400) return { error: 'validation', messages: error.messages };
    return { error: 'generic' };
  }
  redirect(await nextPath(locale));
}

export async function logoutAction(locale: Locale): Promise<void> {
  const jar = await cookies();
  const refreshToken = jar.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    await fetch(`${apiBase()}/auth/token/revoke`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    }).catch(() => undefined);
  }
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
  redirect(`/${locale}`);
}
