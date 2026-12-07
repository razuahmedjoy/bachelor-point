/**
 * Session cookies. Both tokens live in httpOnly cookies: browser JavaScript
 * never sees them, so an XSS bug can't steal a session. Shared by the
 * proxy (refresh) and server actions (sign-in / sign-out).
 */
export const ACCESS_COOKIE = 'bd_at';
export const REFRESH_COOKIE = 'bd_rt';

const secure = process.env.NODE_ENV === 'production';

export function accessCookieOptions(expiresInSeconds: number) {
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/',
    // Expire a little early so the proxy refreshes before the API rejects it.
    maxAge: Math.max(30, expiresInSeconds - 30),
  };
}

export const refreshCookieOptions = {
  httpOnly: true,
  secure,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 60 * 60 * 24 * 30,
};
