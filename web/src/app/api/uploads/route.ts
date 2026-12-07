import { NextResponse, type NextRequest } from 'next/server';
import { apiBase } from '@/lib/api/client';
import type { TokenPair } from '@/lib/api/types';
import { ACCESS_COOKIE, accessCookieOptions, REFRESH_COOKIE, refreshCookieOptions } from '@/lib/auth/cookies';
import { renewTokens } from '@/lib/auth/renew';

const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Photo upload relay: the browser posts the file here, this adds the user's
 * access token (httpOnly cookie, never exposed to JavaScript) and forwards it
 * to the API, which re-encodes it and stores it on Cloudinary.
 */
export async function POST(request: NextRequest) {
  let access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  let renewed: TokenPair | null = null;
  if (!access && refresh) {
    renewed = await renewTokens(refresh);
    access = renewed?.accessToken;
  }
  if (!access) return NextResponse.json({ message: 'Not signed in' }, { status: 401 });

  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > MAX_BYTES + 64 * 1024) return NextResponse.json({ message: 'Photo is larger than 10 MB' }, { status: 413 });

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return NextResponse.json({ message: 'No photo attached' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ message: 'Photo is larger than 10 MB' }, { status: 413 });

  const upstream = new FormData();
  upstream.set('file', file, file.name || 'photo.jpg');
  const apiResponse = await fetch(`${apiBase()}/uploads/listing-photo`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${access}` },
    body: upstream,
    cache: 'no-store',
  }).catch(() => null);

  const body = apiResponse ? await apiResponse.json().catch(() => ({})) : { message: 'Upload service unavailable' };
  const response = NextResponse.json(body, { status: apiResponse?.status ?? 502 });
  if (renewed) {
    response.cookies.set(ACCESS_COOKIE, renewed.accessToken, accessCookieOptions(renewed.expiresIn));
    response.cookies.set(REFRESH_COOKIE, renewed.refreshToken, refreshCookieOptions);
  }
  return response;
}
