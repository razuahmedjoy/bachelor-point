/** Shapes returned by the Bachelor Dhaka API (see the *.views.ts files in api/src). */

export type ListingType = 'seat' | 'room' | 'flat' | 'sublet';
export type GenderPreference = 'male' | 'female' | 'any';
export type TenantType = 'student' | 'job_holder' | 'any';
export type ListingStatus = 'pending' | 'active' | 'rejected' | 'rented' | 'expired';
export type LocationPrecision = 'exact' | 'area';
export type ListingOrigin = 'user' | 'scraped' | 'admin';
export type ListingSort = 'newest' | 'rent_asc' | 'rent_desc';
export type LngLat = [number, number];

export const LISTING_TYPES: ListingType[] = ['seat', 'room', 'flat', 'sublet'];
export const GENDERS: GenderPreference[] = ['male', 'female', 'any'];
export const TENANTS: TenantType[] = ['student', 'job_holder', 'any'];
export const SORTS: ListingSort[] = ['newest', 'rent_asc', 'rent_desc'];
export const AMENITIES = [
  'wifi',
  'gas',
  'lift',
  'generator',
  'parking',
  'security',
  'attached_bath',
  'balcony',
  'meal',
  'water_24h',
  'ac',
  'cctv',
] as const;
export type Amenity = (typeof AMENITIES)[number];

export interface AreaBrief {
  id: number;
  slug: string;
  nameEn: string;
  nameBn: string;
}

export interface AreaSummary extends AreaBrief {
  /** Other spellings, English and Bangla (for type-ahead search). */
  aliases: string[];
  center: LngLat;
  activeListings: number;
}

export interface ListingCard {
  id: string;
  title: string;
  type: ListingType;
  genderPreference: GenderPreference;
  tenantType: TenantType;
  rent: number;
  area: AreaBrief | null;
  location: LngLat | null;
  locationPrecision: LocationPrecision;
  thumbnail: string | null;
  status: ListingStatus;
  postedAt: string;
}

export interface ListingDetail extends ListingCard {
  description: string;
  deposit: number | null;
  availableFrom: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  furnished: boolean;
  amenities: Amenity[];
  images: string[];
  contactName: string | null;
  contactPhone: string | null;
  address: string | null;
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Admin only: where a listing came from. */
export interface AdminListing extends ListingDetail {
  origin: ListingOrigin;
  sourceId: string | null;
  sourceName: string | null;
  sourceHost: string | null;
  sourceUrl: string | null;
}

export interface SourceCount {
  sourceId: string | null;
  name: string;
  total: number;
  active: number;
  pending: number;
}

export interface MapPoint {
  id: string;
  rent: number;
  type: ListingType;
  lng: number;
  lat: number;
  precision: LocationPrecision;
  areaId: number | null;
  postedAt: string;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

/** Numbered pages (admin and account lists). */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: 'user' | 'admin';
  status: 'active' | 'banned';
  preferredLocale: 'bn' | 'en';
  createdAt: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthResponse extends TokenPair {
  user: User;
}

export interface AdminStats {
  users: number;
  listingsByStatus: Partial<Record<ListingStatus, number>>;
  listingsByOrigin: Partial<Record<ListingOrigin, number>>;
  newListingsLast7Days: number;
  bySource: SourceCount[];
}

export interface ScrapeSource {
  id: string;
  name: string;
  adapter: string;
  baseUrl: string;
  config: Record<string, unknown>;
  enabled: boolean;
  autoPublish: boolean;
  lastRunAt: string | null;
  lastRunStatus: 'success' | 'failed' | 'blocked' | null;
  lastRunStats: { fetched: number; created: number; skipped: number; failed: number } | null;
  lastError: string | null;
  listings: { total: number; active: number; pending: number };
}

/** The API's error body: { statusCode, message, error }. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly messages: string[],
  ) {
    super(messages.join('; ') || `API error ${status}`);
  }
}
