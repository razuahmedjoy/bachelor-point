import { Injectable } from '@nestjs/common';
import { load } from 'cheerio';
import { z } from 'zod';
import type { ScrapeSourceEntity } from '../scrape-source.entity.js';
import { clip, toNumber, type AdapterContext, type FetchPage, type RawListing, type SourceAdapter } from './source-adapter.js';

const BASE = 'https://www.toletbd.app';

const configSchema = z.object({
  maxAgeDays: z.number().int().min(1).max(365).optional(),
  maxListings: z.number().int().min(1).max(60).default(30),
  categories: z.array(z.enum(['bachelor', 'sublet', 'hostel'])).default(['bachelor', 'sublet']),
});

interface JsonLdNode {
  '@type'?: string;
  name?: string;
  description?: string;
  url?: string;
  datePosted?: string;
  offers?: { price?: string };
  itemListElement?: Array<{ url?: string; name?: string }>;
  '@graph'?: JsonLdNode[];
}

const BOILERPLATE = [
  /Rent for (?:Bachelor|Sublet|Family|Office|Shop|Hostel)/gi,
  /লোকেশন\s*:/g,
  /অন্যান্য তথ্য\s*:/g,
  /(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}/gi,
  /ভাড়া\s*:\s*[\d,০-৯]+\s*টাকা/g,
];

/**
 * A readable title from a toletbd.app description. The site fills empty
 * fields with its own text ("লোকেশন: X অন্যান্য তথ্য: Rent for Sublet লোকেশন: X …"),
 * so that boilerplate is removed first; with nothing meaningful left, a
 * plain "<type> — <place>" is used.
 */
export function toletBdTitle(description: string, location: string | null, category: string): string {
  const place = location
    ?.replace(/অন্যান্য তথ্য.*$/s, '')
    .split(/[,،]/)
    .slice(0, 2)
    .join(',')
    .trim();
  let headline = description.match(/অন্যান্য তথ্য\s*:\s*(.+)/s)?.[1] ?? '';
  for (const re of BOILERPLATE) headline = headline.replace(re, ' ');
  headline = headline
    .split(/[।\n(]|কে থাকতে|শর্তাবলী|…|\.\.\./)[0]
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Only the place again (or nearly nothing): not a headline.
  if (headline.length < 6 || (place && headline.replace(/\s/g, '').startsWith(place.replace(/\s/g, '').slice(0, 6)))) {
    headline = category === 'sublet' ? 'সাবলেট ভাড়া' : 'ব্যাচেলর রুম/সিট ভাড়া';
  }
  return [headline.slice(0, 80), place].filter(Boolean).join(' — ').slice(0, 200);
}

function jsonLd(html: string): JsonLdNode[] {
  const $ = load(html);
  return $('script[type="application/ld+json"]')
    .toArray()
    .flatMap((el) => {
      try {
        const data = JSON.parse($(el).text()) as JsonLdNode;
        return data['@graph'] ?? [data];
      } catch {
        return [];
      }
    });
}

/**
 * toletbd.app: the category lists carry schema.org data (ItemList, newest
 * first) and each listing page a RealEstateListing with rent and posting
 * date. Contact numbers sit behind the site's login and are never requested.
 * Dhaka-only is enforced by area matching at ingest.
 */
@Injectable()
export class ToletBdAdapter implements SourceAdapter {
  readonly key = 'toletbd';

  validateConfig(config: Record<string, unknown>): void {
    const result = configSchema.safeParse(config);
    if (!result.success) throw new Error(`Invalid toletbd config: ${result.error.message}`);
  }

  async *fetchListings(source: ScrapeSourceEntity, fetchPage: FetchPage, context: AdapterContext): AsyncIterable<RawListing> {
    const config = configSchema.parse(source.config);
    let emitted = 0;

    for (const category of config.categories) {
      const list = jsonLd(await fetchPage(`${BASE}/properties?category=${category}`)).find((n) => n['@type'] === 'ItemList');
      for (const entry of list?.itemListElement ?? []) {
        if (emitted >= config.maxListings) return;
        if (!entry.url?.startsWith(`${BASE}/property/`)) continue;
        const externalId = `toletbd:${entry.url.split('/').pop()}`;
        if (context.isKnown(externalId)) continue;
        // "Looking for a room" posts: requests, not offers. Skip without fetching.
        if (/খুঁজছি|খুজছি|looking for/i.test(entry.name ?? '')) continue;

        const listing = jsonLd(await fetchPage(entry.url)).find((n) => n['@type'] === 'RealEstateListing');
        if (!listing) continue;
        const description = listing.description ?? '';
        // Owners write "লোকেশন: <place> অন্যান্য তথ্য: ..."
        const location = description.match(/লোকেশন\s*:\s*(.+?)(?:অন্যান্য তথ্য|কে থাকতে|শর্তাবলী|$)/)?.[1]?.trim() ?? null;

        const title = toletBdTitle(description, location, category);

        emitted++;
        yield {
          externalId,
          url: entry.url,
          title: title.slice(0, 200),
          text: clip(description),
          priceText: listing.offers?.price ?? null,
          locationText: location,
          postedAt: listing.datePosted ? new Date(listing.datePosted) : null,
          images: [],
          rent: toNumber(listing.offers?.price),
          type: category === 'sublet' ? 'sublet' : null,
        };
      }
    }
  }
}
