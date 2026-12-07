import { z } from 'zod';
import { pageQuery } from '../common/pagination.js';
import { bdPhone } from '../users/users.schemas.js';
import {
  AMENITIES,
  GENDER_PREFERENCES,
  LISTING_SORTS,
  LISTING_TYPES,
  TENANT_TYPES,
} from './listing.constants.js';

const lngLat = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);

/** "minLng,minLat,maxLng,maxLat" from the query string. */
const bboxParam = z
  .string()
  .transform((raw, ctx) => {
    const parts = raw.split(',').map(Number);
    if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
      ctx.addIssue({ code: 'custom', message: 'bbox must be minLng,minLat,maxLng,maxLat' });
      return z.NEVER;
    }
    const [minLng, minLat, maxLng, maxLat] = parts;
    return { minLng, minLat, maxLng, maxLat };
  });

/** "mirpur-10,dhanmondi" -> ['mirpur-10', 'dhanmondi'] */
const csv = z
  .string()
  .transform((raw) => raw.split(',').map((s) => s.trim()).filter(Boolean))
  .pipe(z.array(z.string().max(80)).max(20));

const filters = {
  area: csv.optional(),
  type: z.enum(LISTING_TYPES).optional(),
  gender: z.enum(GENDER_PREFERENCES).optional(),
  tenant: z.enum(TENANT_TYPES).optional(),
  minRent: z.coerce.number().int().min(0).optional(),
  maxRent: z.coerce.number().int().min(0).optional(),
  bbox: bboxParam.optional(),
  q: z.string().trim().min(2).max(100).optional(),
  /** Only listings posted within this many days. */
  maxAgeDays: z.coerce.number().int().min(1).max(365).optional(),
};

export const searchListingsSchema = z.object({
  ...filters,
  sort: z.enum(LISTING_SORTS).default('newest'),
  cursor: z.string().max(500).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type SearchListings = z.infer<typeof searchListingsSchema>;

export const mapListingsSchema = z.object({
  ...filters,
  limit: z.coerce.number().int().min(1).max(3000).default(2000),
});
export type MapListings = z.infer<typeof mapListingsSchema>;

export type ListingFilters = Pick<
  SearchListings,
  'area' | 'type' | 'gender' | 'tenant' | 'minRent' | 'maxRent' | 'bbox' | 'q' | 'maxAgeDays'
>;

const listingBody = z.object({
  title: z.string().trim().min(5).max(200),
  description: z.string().trim().max(5000).default(''),
  type: z.enum(LISTING_TYPES),
  genderPreference: z.enum(GENDER_PREFERENCES).default('any'),
  tenantType: z.enum(TENANT_TYPES).default('any'),
  rent: z.number().int().min(500).max(500_000),
  deposit: z.number().int().min(0).max(5_000_000).nullable().optional(),
  availableFrom: z.iso.date().nullable().optional(),
  bedrooms: z.number().int().min(0).max(20).nullable().optional(),
  bathrooms: z.number().int().min(0).max(20).nullable().optional(),
  furnished: z.boolean().default(false),
  amenities: z.array(z.enum(AMENITIES)).max(AMENITIES.length).default([]),
  images: z.array(z.url().max(1000)).max(10).default([]),
  contactName: z.string().trim().max(100).nullable().optional(),
  contactPhone: bdPhone.nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  areaId: z.number().int().positive().optional(),
  /** [lng, lat] of an exact pin. Without it the listing is shown "somewhere in" its area. */
  location: lngLat.nullable().optional(),
});

export const createListingSchema = listingBody.refine(
  (b) => b.areaId !== undefined || (b.location !== undefined && b.location !== null),
  { message: 'Choose an area or drop a pin on the map', path: ['areaId'] },
);
export type CreateListing = z.infer<typeof createListingSchema>;

export const updateListingSchema = listingBody
  .extend({ status: z.enum(['active', 'rented']) })
  .partial();
export type UpdateListing = z.infer<typeof updateListingSchema>;

export const myListingsSchema = z.object(pageQuery);
export type MyListingsQuery = z.infer<typeof myListingsSchema>;
