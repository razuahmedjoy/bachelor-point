import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { apiGet } from './client';
import type { AreaSummary, ListingCard, ListingDetail, Page } from './types';
import type { ListingFilters } from '../search-params';

/** Areas change rarely: cached for minutes and shared by every page. */
export async function getAreas(): Promise<AreaSummary[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag('areas');
  try {
    return await apiGet<AreaSummary[]>('/areas');
  } catch {
    return [];
  }
}

/** Listings are fresh on every request (uncached): ages and status must be current. */
export function searchListings(filters: ListingFilters): Promise<Page<ListingCard>> {
  return apiGet<Page<ListingCard>>('/listings', { ...filters });
}

export async function getListing(id: string): Promise<ListingDetail | null> {
  try {
    return await apiGet<ListingDetail>(`/listings/${encodeURIComponent(id)}`);
  } catch {
    return null;
  }
}

/** For <title>/description only: can be a few minutes stale, so it can be prerendered and cached. */
export async function getListingMeta(id: string): Promise<ListingDetail | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag(`listing-${id}`);
  return getListing(id);
}
