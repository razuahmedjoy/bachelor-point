import type { GenderPreference, ListingType } from '../../listings/listing.constants.js';
import type { ScrapeSourceEntity } from '../scrape-source.entity.js';

/** One ad as found on a source site, before normalisation. */
export interface RawListing {
  /** Stable id on the source (often the ad URL): deduplicates across runs. */
  externalId: string;
  url: string | null;
  title: string | null;
  text: string;
  priceText: string | null;
  locationText: string | null;
  postedAt: Date | null;
  /** Photo URLs. Site adapters leave this empty: photos belong to the landlords, we don't copy them. */
  images: string[];
  /** Structured values the site already provides; they win over guesses from the text. */
  rent?: number | null;
  type?: ListingType | null;
  bedrooms?: number | null;
  gender?: GenderPreference | null;
}

export interface FetchPage {
  /** Fetches a URL politely: robots.txt checked, rate-limited, identified User-Agent. */
  (url: string): Promise<string>;
}

export interface AdapterContext {
  /** True when this ad is already stored: adapters skip it before fetching its detail page. */
  isKnown(externalId: string): boolean;
}

/**
 * Reads listings from one kind of site. Add a class per site (or family of
 * sites) and register it in ADAPTERS (scraper.module.ts); configure instances
 * in the admin panel (scrape_sources rows).
 */
export interface SourceAdapter {
  readonly key: string;
  /** Throws with a readable message when `source.config` is unusable. */
  validateConfig(config: Record<string, unknown>): void;
  fetchListings(source: ScrapeSourceEntity, fetchPage: FetchPage, context: AdapterContext): AsyncIterable<RawListing>;
}

export const SOURCE_ADAPTERS = Symbol('SOURCE_ADAPTERS');

/** Shared helpers for site adapters. */
export function toNumber(value: string | number | null | undefined): number | null {
  const n = Number(String(value ?? '').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function clip(text: string, max = 1500): string {
  const clean = text.replace(/\s+\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}
