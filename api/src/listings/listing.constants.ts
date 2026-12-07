export const LISTING_TYPES = ['seat', 'room', 'flat', 'sublet'] as const;
export type ListingType = (typeof LISTING_TYPES)[number];

export const GENDER_PREFERENCES = ['male', 'female', 'any'] as const;
export type GenderPreference = (typeof GENDER_PREFERENCES)[number];

export const TENANT_TYPES = ['student', 'job_holder', 'any'] as const;
export type TenantType = (typeof TENANT_TYPES)[number];

export const LISTING_STATUSES = ['pending', 'active', 'rejected', 'rented', 'expired'] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

/** 'exact': the owner placed a pin. 'area': only the neighbourhood is known. */
export const LOCATION_PRECISIONS = ['exact', 'area'] as const;
export type LocationPrecision = (typeof LOCATION_PRECISIONS)[number];

export const LISTING_ORIGINS = ['user', 'scraped', 'admin'] as const;
export type ListingOrigin = (typeof LISTING_ORIGINS)[number];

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

export const LISTING_SORTS = ['newest', 'rent_asc', 'rent_desc'] as const;
export type ListingSort = (typeof LISTING_SORTS)[number];
