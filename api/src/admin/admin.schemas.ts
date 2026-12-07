import { z } from 'zod';
import { pageQuery } from '../common/pagination.js';
import { LISTING_ORIGINS, LISTING_STATUSES } from '../listings/listing.constants.js';
import { USER_ROLES, USER_STATUSES } from '../users/user.entity.js';

export const adminListingsQuerySchema = z.object({
  status: z.enum(LISTING_STATUSES).default('pending'),
  origin: z.enum(LISTING_ORIGINS).optional(),
  /** A scrape source id, or "manual" for posts imported by hand. */
  source: z.union([z.uuid(), z.literal('manual')]).optional(),
  ...pageQuery,
});
export type AdminListingsQuery = z.infer<typeof adminListingsQuerySchema>;

export const moderateListingSchema = z
  .object({
    status: z.enum(LISTING_STATUSES),
    /** Place a scraped listing that had no detectable area. */
    areaId: z.number().int().positive(),
  })
  .partial();
export type ModerateListing = z.infer<typeof moderateListingSchema>;

export const adminUsersQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  ...pageQuery,
});
export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>;

export const updateUserSchema = z
  .object({ role: z.enum(USER_ROLES), status: z.enum(USER_STATUSES) })
  .partial();
export type UpdateUser = z.infer<typeof updateUserSchema>;
