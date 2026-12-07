import type { MetadataRoute } from 'next';
import { LOCALES } from '@/i18n/config';
import { apiGet } from '@/lib/api/client';
import type { AreaSummary, ListingCard, Page } from '@/lib/api/types';
import { siteUrl } from '@/lib/site';

/** Home, search, one search page per area, and the latest live listings, in both languages. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [areas, listings] = await Promise.all([
    apiGet<AreaSummary[]>('/areas').catch(() => []),
    apiGet<Page<ListingCard>>('/listings', { limit: 50 }).catch(() => ({ items: [], nextCursor: null })),
  ]);

  const entry = (path: string, priority: number, lastModified?: string): MetadataRoute.Sitemap[number] => ({
    url: `${base}/bn${path}`,
    lastModified,
    priority,
    alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `${base}/${l}${path}`])) },
  });

  return [
    entry('', 1),
    entry('/search', 0.9),
    ...areas.filter((a) => a.activeListings > 0).map((a) => entry(`/search?area=${a.slug}`, 0.8)),
    ...listings.items.map((l) => entry(`/listings/${l.id}`, 0.6, l.postedAt)),
  ];
}
