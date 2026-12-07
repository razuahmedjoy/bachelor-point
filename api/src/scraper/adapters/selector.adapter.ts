import { Injectable } from '@nestjs/common';
import { load } from 'cheerio';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { ScrapeSourceEntity } from '../scrape-source.entity.js';
import type { AdapterContext, FetchPage, RawListing, SourceAdapter } from './source-adapter.js';

/**
 * Generic adapter for server-rendered listing pages: an admin describes the
 * page with CSS selectors, no code needed. Example config:
 *
 * {
 *   "listUrl": "https://example.com/to-let/dhaka?page={page}",
 *   "pages": 2,
 *   "itemSelector": ".ad-card",
 *   "fields": {
 *     "title": ".ad-title",
 *     "text": ".ad-description",
 *     "url": "a.ad-link",
 *     "price": ".ad-price",
 *     "location": ".ad-location",
 *     "postedAt": "time@datetime",
 *     "image": "img@src"
 *   }
 * }
 *
 * A field written "selector@attr" reads an attribute instead of the text.
 */
const selectorConfigSchema = z.object({
  listUrl: z.url(),
  pages: z.number().int().min(1).max(10).default(1),
  itemSelector: z.string().min(1),
  fields: z.object({
    title: z.string().optional(),
    text: z.string().optional(),
    url: z.string().optional(),
    price: z.string().optional(),
    location: z.string().optional(),
    postedAt: z.string().optional(),
    image: z.string().optional(),
  }),
});
export type SelectorConfig = z.infer<typeof selectorConfigSchema>;

@Injectable()
export class SelectorAdapter implements SourceAdapter {
  readonly key = 'selector';

  validateConfig(config: Record<string, unknown>): void {
    const result = selectorConfigSchema.safeParse(config);
    if (!result.success) {
      throw new Error(`Invalid selector config: ${result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
    }
  }

  async *fetchListings(source: ScrapeSourceEntity, fetchPage: FetchPage, context: AdapterContext): AsyncIterable<RawListing> {
    const config = selectorConfigSchema.parse(source.config);

    for (let page = 1; page <= config.pages; page++) {
      const pageUrl = config.listUrl.replace('{page}', String(page));
      const html = await fetchPage(pageUrl);
      const $ = load(html);
      const items = $(config.itemSelector).toArray();
      if (items.length === 0) break;

      for (const item of items) {
        const el = $(item);
        const read = (spec?: string): string | null => {
          if (!spec) return null;
          const [selector, attr] = spec.split('@');
          const target = selector ? el.find(selector).first() : el;
          const value = attr ? target.attr(attr) : target.text();
          return value?.replace(/\s+\n/g, '\n').trim() || null;
        };

        const href = read(config.fields.url ? `${config.fields.url.split('@')[0]}@href` : undefined);
        const url = href ? new URL(href, pageUrl).toString() : null;
        const text = read(config.fields.text) ?? el.text().trim();
        if (!text) continue;

        const postedRaw = read(config.fields.postedAt);
        const postedAt = postedRaw ? new Date(postedRaw) : null;
        const image = read(config.fields.image);

        const externalId = url ?? createHash('sha256').update(text).digest('hex').slice(0, 40);
        if (context.isKnown(externalId)) continue;
        yield {
          externalId,
          url,
          title: read(config.fields.title),
          text,
          priceText: read(config.fields.price),
          locationText: read(config.fields.location),
          postedAt: postedAt && !Number.isNaN(postedAt.getTime()) ? postedAt : null,
          images: image ? [new URL(image, pageUrl).toString()] : [],
        };
      }
    }
  }
}
