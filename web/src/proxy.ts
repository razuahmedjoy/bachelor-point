import { NextResponse, type NextRequest } from 'next/server';
import type { TokenPair } from './lib/api/types';
import { ACCESS_COOKIE, accessCookieOptions, REFRESH_COOKIE, refreshCookieOptions } from './lib/auth/cookies';
import { renewTokens } from './lib/auth/renew';
import { DEFAULT_LOCALE, hasLocale, LOCALE_COOKIE, negotiateLocale } from './i18n/config';

/** Pages that need a signed-in user (after the /{lang} prefix). Real checks happen on the API. */
const PROTECTED = [/^\/listings\/new$/, /^\/dashboard/, /^\/account/, /^\/admin/];

/**
 * Runs before every page request:
 * 1. Adds the locale prefix (/ -> /bn or /en, from cookie or Accept-Language).
 * 2. Renews the access token from the refresh token when it has expired, so
 *    Server Components always see a valid one.
 * 3. Sends signed-out visitors of protected pages to the login page.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const [, first, ...rest] = pathname.split('/');

  if (!hasLocale(first)) {
    const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
    const locale =
      cookieLocale && hasLocale(cookieLocale)
        ? cookieLocale
        : negotiateLocale(request.headers.get('accept-language')) ?? DEFAULT_LOCALE;
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname === '/' ? '' : pathname}`;
    return NextResponse.redirect(url);
  }

  const subPath = `/${rest.join('/')}`;
  let access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  let renewed: TokenPair | null = null;

  if (!access && refresh) {
    renewed = await renewTokens(refresh);
    if (renewed) {
      access = renewed.accessToken;
      // Make the new token visible to this request's Server Components too.
      request.cookies.set(ACCESS_COOKIE, renewed.accessToken);
      request.cookies.set(REFRESH_COOKIE, renewed.refreshToken);
    }
  }

  if (!access && PROTECTED.some((re) => re.test(subPath))) {
    const url = request.nextUrl.clone();
    url.pathname = `/${first}/login`;
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    const response = NextResponse.redirect(url);
    if (refresh && !renewed) response.cookies.delete(REFRESH_COOKIE);
    return response;
  }

  const response = NextResponse.next({ request });
  if (renewed) {
    response.cookies.set(ACCESS_COOKIE, renewed.accessToken, accessCookieOptions(renewed.expiresIn));
    response.cookies.set(REFRESH_COOKIE, renewed.refreshToken, refreshCookieOptions);
  } else if (refresh && !access) {
    // The refresh token was refused (expired, revoked, reused): end the session.
    response.cookies.delete(REFRESH_COOKIE);
  }
  return response;
}

export const config = {
  // Pages only: skip Next internals, API routes, metadata files and static assets.
  matcher: ['/((?!_next|api|favicon.ico|robots.txt|sitemap.xml|.*\\.[\\w]+$).*)'],
};
