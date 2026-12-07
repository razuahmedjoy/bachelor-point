import { Injectable } from '@nestjs/common';
import { load } from 'cheerio';
import { z } from 'zod';
import type { GenderPreference, ListingType } from '../../listings/listing.constants.js';
import type { ScrapeSourceEntity } from '../scrape-source.entity.js';
import { clip, toNumber, type AdapterContext, type FetchPage, type RawListing, type SourceAdapter } from './source-adapter.js';

const BASE = 'https://www.thetolet.com';

const configSchema = z.object({
  maxAgeDays: z.number().int().min(1).max(365).optional(),
  /** Stop after this many new listings per run. */
  maxListings: z.number().int().min(1).max(60).default(30),
  maxPages: z.number().int().min(1).max(5).default(3),
  /** URL categories to keep: bachelor and sublet suit bachelors; family/office/shop don't. */
  categories: z.array(z.string()).default(['bachelor', 'sublet', 'hostel', 'mess']),
});

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

/** "06 Dec 2026" -> Date (UTC midnight). */
function parseDay(text: string | undefined): Date | null {
  const m = text?.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/);
  if (!m) return null;
  const month = MONTHS[m[2].toLowerCase()];
  return month === undefined ? null : new Date(Date.UTC(Number(m[3]), month, Number(m[1])));
}

/**
 * thetolet.com, Dhaka list (/bd/property-list/dhaka), newest first.
 * Uses only what the site shows to visitors: contact details sit behind its
 * login and are never requested. Cards without a rent ("Negotiable") are
 * skipped before their detail page is fetched.
 */
@Injectable()
export class TheToletAdapter implements SourceAdapter {
  readonly key = 'thetolet';

  validateConfig(config: Record<string, unknown>): void {
    const result = configSchema.safeParse(config);
    if (!result.success) throw new Error(`Invalid thetolet config: ${result.error.message}`);
  }

  async *fetchListings(source: ScrapeSourceEntity, fetchPage: FetchPage, context: AdapterContext): AsyncIterable<RawListing> {
    const config = configSchema.parse(source.config);
    let emitted = 0;

    for (let page = 1; page <= config.maxPages && emitted < config.maxListings; page++) {
      const $ = load(await fetchPage(`${BASE}/bd/property-list/dhaka${page > 1 ? `?page=${page}` : ''}`));
      const cards = $('.card.card-link').toArray();
      if (cards.length === 0) break;

      for (const card of cards) {
        if (emitted >= config.maxListings) break;
        const el = $(card);
        const href = el.find('a[href*="/property-post/dhaka/"]').first().attr('href');
        const m = href?.match(/\/property-post\/dhaka\/([a-z0-9-]+)\/(\d+)\/([a-z-]+)/);
        if (!href || !m) continue;
        const [, , id, category] = m;
        if (!config.categories.includes(category)) continue;
        const externalId = `thetolet:${id}`;
        if (context.isKnown(externalId)) continue;

        const body = el.find('.property-card').text().replace(/\s+/g, ' ');
        const rentMatch = body.match(/Rent\s*:\s*([\d,]+)/i);
        const rent = rentMatch ? toNumber(rentMatch[1]) : null;
        if (!rent) continue; // "Negotiable": not useful in search, don't fetch the page
        const title = el.find('h3').first().text().trim();
        const location = el.find('h4').first().text().trim();
        const beds = toNumber(body.match(/(?:Bed|Room)\s*:\s*(\d+)/i)?.[1]);

        // Detail page: posting date, gender, property type and the public description excerpt.
        const d = load(await fetchPage(href));
        const info = d('body').text().replace(/\s+/g, ' ');
        const description =
          d('script[type="application/ld+json"]')
            .toArray()
            .map((s) => {
              try {
                const json = JSON.parse(d(s).text()) as { '@type'?: string; description?: string };
                return json['@type'] === 'Product' ? (json.description ?? '') : '';
              } catch {
                return '';
              }
            })
            .find(Boolean) ?? '';
        const kind = info.match(/Property Type\s+(\w+)/i)?.[1]?.toLowerCase();
        const genderText = info.match(/Gender\s*:\s*([A-Za-z ]+?)(?:only|\s{2}|Available)/i)?.[1]?.toLowerCase() ?? '';

        const type: ListingType =
          category === 'sublet' ? 'sublet' : kind === 'seat' ? 'seat' : kind === 'flat' ? 'flat' : 'room';
        const gender: GenderPreference = genderText.includes('female') ? 'female' : genderText.includes('male') ? 'male' : 'any';

        emitted++;
        yield {
          externalId,
          url: href,
          title: d('h1').first().text().trim() || title,
          text: clip([title, location, description].filter(Boolean).join('\n')),
          priceText: `${rent}`,
          locationText: location,
          postedAt: parseDay(info.match(/Updated At\s+(\d{1,2}\s+\w+\s+\d{4})/i)?.[1]),
          images: [],
          rent,
          type,
          bedrooms: beds,
          gender,
        };
      }
    }
  }
}
