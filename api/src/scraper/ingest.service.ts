import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AreaEntity } from '../areas/area.entity.js';
import { fromPoint, toPoint } from '../common/geo.js';
import { ListingEntity } from '../listings/listing.entity.js';
import type { RawListing } from './adapters/source-adapter.js';
import {
  createAreaMatcher,
  isFamilyOnly,
  isWantedAd,
  normalizeListingText,
  redactPhones,
} from './normalizer/listing-normalizer.js';

export type IngestResult = 'created' | 'duplicate' | 'skipped';

export interface IngestOptions {
  sourceId: string | null;
  /** Publish straight away; otherwise the listing waits in the admin review queue. */
  autoPublish: boolean;
  /**
   * Bot sources: keep only ads in a known Dhaka area (the product is Dhaka-only),
   * skip "looking for a room" posts, and don't store phone numbers (other sites
   * keep owners' contacts behind their own login; we don't harvest them).
   */
  fromBot: boolean;
  /** Bot sources: skip ads first posted longer ago than this. */
  maxAgeDays?: number;
}

/** Normalises raw ads and stores them as listings, once each. */
@Injectable()
export class IngestService {
  constructor(
    @InjectRepository(ListingEntity) private readonly listings: Repository<ListingEntity>,
    @InjectRepository(AreaEntity) private readonly areas: Repository<AreaEntity>,
  ) {}

  /** Area lookup built from the areas table; build once per run. */
  async areaContext() {
    const rows = await this.areas.find();
    const centers = new Map(rows.map((a) => [a.id, fromPoint(a.center)!]));
    const match = createAreaMatcher(
      rows.map((a) => ({ id: a.id, names: [a.nameEn, a.nameBn, a.slug, ...a.aliases] })),
    );
    return { match, centers };
  }

  async ingest(
    raw: RawListing,
    options: IngestOptions,
    ctx: Awaited<ReturnType<IngestService['areaContext']>>,
  ): Promise<IngestResult> {
    const n = normalizeListingText(raw, ctx.match);
    // Structured values from the site beat guesses from the text.
    const rent = raw.rent ?? n.rent;
    // Without a rent the ad isn't useful in search; leave it out.
    if (!rent || rent < 500 || rent > 500_000) return 'skipped';
    if (options.fromBot) {
      const all = `${raw.title ?? ''}\n${raw.text}`;
      if (!n.areaId || isWantedAd(all) || isFamilyOnly(all)) return 'skipped';
      const maxAge = (options.maxAgeDays ?? 45) * 86_400_000;
      if (raw.postedAt && Date.now() - raw.postedAt.getTime() > maxAge) return 'skipped';
    }

    const center = n.areaId ? ctx.centers.get(n.areaId) : undefined;
    const result = await this.listings
      .createQueryBuilder()
      .insert()
      .values({
        title: n.title,
        description: options.fromBot ? redactPhones(n.description) : n.description,
        type: raw.type ?? n.type ?? 'room',
        genderPreference: raw.gender ?? n.genderPreference,
        tenantType: n.tenantType,
        rent,
        bedrooms: raw.bedrooms ?? null,
        contactPhone: options.fromBot ? null : n.contactPhone,
        // Photos on other sites belong to the landlords who posted them: never copied by the bot.
        images: options.fromBot ? [] : raw.images.slice(0, 10),
        address: raw.locationText,
        areaId: n.areaId,
        // Scraped ads rarely give coordinates: pin to the area, the map shows its boundary.
        location: center ? toPoint(center) : null,
        locationPrecision: 'area',
        // Without an area it can't go on the map: an admin has to place it first.
        status: options.autoPublish && n.areaId ? 'active' : 'pending',
        origin: 'scraped',
        sourceId: options.sourceId,
        externalId: raw.externalId,
        sourceUrl: raw.url,
        postedAt: raw.postedAt ?? new Date(),
      })
      .orIgnore() // (source_id, external_id) already stored: keep the admin's edits
      .returning(['id'])
      .execute();

    return result.identifiers.length > 0 && result.identifiers[0]?.id ? 'created' : 'duplicate';
  }
}
