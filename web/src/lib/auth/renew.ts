import { apiBase } from '../api/client';
import type { TokenPair } from '../api/types';

/** Exchanges a refresh token for a new pair (rotation); null when the API refuses it. */
export async function renewTokens(refreshToken: string): Promise<TokenPair | null> {
  try {
    const response = await fetch(`${apiBase()}/auth/token/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    });
    return response.ok ? ((await response.json()) as TokenPair) : null;
  } catch {
    return null;
  }
}
