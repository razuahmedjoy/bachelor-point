import { Injectable } from '@nestjs/common';
import { load } from 'cheerio';
import { z } from 'zod';
import type { ListingType } from '../../listings/listing.constants.js';
import type { ScrapeSourceEntity } from '../scrape-source.entity.js';
import { clip, toNumber, type AdapterContext, type FetchPage, type RawListing, type SourceAdapter } from './source-adapter.js';

/** WordPress taxonomy ids on basha-vara.com (Houzez theme). */
const DHAKA_STATE = 2234;
const TO_LET = 28;
const TYPES: Record<number, ListingType | null> = {
  2397: null, // bachelor-room: covers seats and rooms, the title decides
  2396: 'room', // room
  2398: 'seat', // shared-accommodation
  2399: 'sublet', // sublet
};

const configSchema = z.object({
  maxListings: z.number().int().min(1).max(100).default(40),
  maxAgeDays: z.number().int().min(1).max(365).optional(),
});

interface WpProperty {
  id: number;
  date_gmt: string;
  link: string;
  title: { rendered: string };
  content: { rendered: string };
  property_type: number[];
  property_meta: Record<string, string[] | undefined>;
}

/**
 * basha-vara.com through its public WordPress REST API: one request per run,
 * newest Dhaka to-let bachelor rooms, rooms, shared places and sublets.
 * The contact number in the API is not used (see IngestOptions.fromBot).
 */
@Injectable()
export class BashaVaraAdapter implements SourceAdapter {
  readonly key = 'bashavara';

  validateConfig(config: Record<string, unknown>): void {
    const result = configSchema.safeParse(config);
    if (!result.success) throw new Error(`Invalid bashavara config: ${result.error.message}`);
  }

  async *fetchListings(source: ScrapeSourceEntity, fetchPage: FetchPage, context: AdapterContext): AsyncIterable<RawListing> {
    const config = configSchema.parse(source.config);
    const params = new URLSearchParams({
      property_state: String(DHAKA_STATE),
      property_status: String(TO_LET),
      property_type: Object.keys(TYPES).join(','),
      // Only recent posts: the API filters by date itself (fewer, smaller responses).
      after: new Date(Date.now() - (config.maxAgeDays ?? 45) * 86_400_000).toISOString().slice(0, 19),
      orderby: 'date',
      order: 'desc',
      per_page: String(config.maxListings),
      _fields: 'id,date_gmt,link,title,content,property_type,property_meta',
    });
    const items = JSON.parse(await fetchPage(`https://basha-vara.com/wp-json/wp/v2/properties?${params}`)) as WpProperty[];

    for (const item of items) {
      const externalId = `bashavara:${item.id}`;
      if (context.isKnown(externalId)) continue;
      const meta = item.property_meta ?? {};
      const title = load(item.title.rendered).text().trim();
      const description = load(item.content.rendered).text();
      // Area from the permalink: /property/tolet/dhaka/dhaka/<area>/<id>/...
      const areaSlug = item.link.split('/').filter(Boolean)[6] ?? '';
      const area = areaSlug.replace(/^(dhaka-)+/, '').replace(/-/g, ' ');
      const type = item.property_type.map((t) => TYPES[t]).find(Boolean) ?? null;

      yield {
        externalId,
        url: item.link,
        title,
        text: clip(`${title}\n${area}\n${description}`),
        priceText: meta.fave_property_price?.[0] ?? null,
        locationText: area || null,
        postedAt: item.date_gmt ? new Date(`${item.date_gmt}Z`) : null,
        images: [],
        rent: toNumber(meta.fave_property_price?.[0]),
        type,
        bedrooms: toNumber(meta.fave_property_bedrooms?.[0]),
      };
    }
  }
}
