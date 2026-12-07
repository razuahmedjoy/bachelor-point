'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { apiAuthed } from '@/lib/api/server';
import { ApiError, type TokenPair } from '@/lib/api/types';
import { ACCESS_COOKIE, accessCookieOptions, REFRESH_COOKIE, refreshCookieOptions } from '@/lib/auth/cookies';

export interface AccountFormState {
  ok?: boolean;
  error?: string;
}

const message = (error: unknown) =>
  error instanceof ApiError ? error.messages.join(' · ') || `Error ${error.status}` : 'Network error';

export async function updateProfileAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const phone = String(formData.get('phone') ?? '').trim();
  try {
    await apiAuthed('/me', {
      method: 'PATCH',
      body: {
        name: String(formData.get('name') ?? '').trim(),
        phone: phone || null,
        preferredLocale: formData.get('preferredLocale') === 'en' ? 'en' : 'bn',
      },
    });
  } catch (error) {
    return { error: message(error) };
  }
  revalidatePath('/[lang]', 'layout'); // the header shows the name
  return { ok: true };
}

export async function changePasswordAction(_prev: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const newPassword = String(formData.get('newPassword') ?? '');
  if (newPassword !== String(formData.get('confirmPassword') ?? '')) return { error: 'mismatch' };
  try {
    // Other devices are signed out; this one gets a fresh pair.
    const tokens = await apiAuthed<TokenPair>('/me/password', {
      method: 'POST',
      body: { currentPassword: String(formData.get('currentPassword') ?? ''), newPassword },
    });
    const jar = await cookies();
    jar.set(ACCESS_COOKIE, tokens.accessToken, accessCookieOptions(tokens.expiresIn));
    jar.set(REFRESH_COOKIE, tokens.refreshToken, refreshCookieOptions);
  } catch (error) {
    return { error: message(error) };
  }
  return { ok: true };
}
