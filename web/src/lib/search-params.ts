import { GENDERS, LISTING_TYPES, SORTS, TENANTS, type GenderPreference, type ListingSort, type ListingType, type TenantType } from './api/types';

/** Filters as they appear in the URL (?area=mirpur-10&type=seat&maxRent=6000). Shareable and SEO-friendly. */
export interface ListingFilters {
  area?: string;
  type?: ListingType;
  gender?: GenderPreference;
  tenant?: TenantType;
  minRent?: number;
  maxRent?: number;
  bbox?: string;
  q?: string;
  maxAgeDays?: number;
  sort?: ListingSort;
  cursor?: string;
  limit?: number;
}

type Raw = Record<string, string | string[] | undefined>;

function one(raw: Raw, key: string): string | undefined {
  const v = raw[key];
  return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
}

function oneOf<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

function int(value: string | undefined): number | undefined {
  const n = value ? Number(value) : NaN;
  return Number.isInteger(n) && n >= 0 ? n : undefined;
}

/** Tolerant parse: invalid values are dropped instead of erroring. */
export function parseFilters(raw: Raw): ListingFilters {
  const bbox = one(raw, 'bbox');
  return {
    area: one(raw, 'area')?.replace(/[^a-z0-9,-]/g, ''),
    type: oneOf(one(raw, 'type'), LISTING_TYPES),
    gender: oneOf(one(raw, 'gender'), GENDERS),
    tenant: oneOf(one(raw, 'tenant'), TENANTS),
    minRent: int(one(raw, 'minRent')),
    maxRent: int(one(raw, 'maxRent')),
    bbox: bbox && /^-?[\d.]+(,-?[\d.]+){3}$/.test(bbox) ? bbox : undefined,
    q: one(raw, 'q')?.slice(0, 100),
    maxAgeDays: int(one(raw, 'maxAgeDays')),
    sort: oneOf(one(raw, 'sort'), SORTS),
    cursor: one(raw, 'cursor'),
  };
}

export function filtersToQuery(filters: ListingFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '' && key !== 'cursor' && key !== 'limit') params.set(key, String(value));
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

export function hasActiveFilters(f: ListingFilters): boolean {
  return Boolean(f.area || f.type || f.gender || f.tenant || f.minRent || f.maxRent || f.bbox || f.q || f.maxAgeDays);
}
