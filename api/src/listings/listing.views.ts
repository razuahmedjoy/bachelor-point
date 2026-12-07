import { fromPoint, type LngLat } from '../common/geo.js';
import type {
  GenderPreference,
  ListingOrigin,
  ListingStatus,
  ListingType,
  LocationPrecision,
  TenantType,
} from './listing.constants.js';
import { thumbnailFor } from '../uploads/thumbnail.js';
import type { ListingEntity } from './listing.entity.js';

export interface AreaBrief {
  id: number;
  slug: string;
  nameEn: string;
  nameBn: string;
}

/**
 * What a card in a result list needs: small on purpose. Public views never
 * say where a listing was scraped from; that is admin-only (AdminListingView).
 */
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
  amenities: string[];
  images: string[];
  contactName: string | null;
  contactPhone: string | null;
  address: string | null;
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Admin-only: where the listing came from (which site, which original post) and who owns it. */
export interface AdminListingView extends ListingDetail {
  origin: ListingOrigin;
  sourceId: string | null;
  sourceName: string | null;
  /** Host of the original post, e.g. "www.facebook.com" for an imported post. */
  sourceHost: string | null;
  sourceUrl: string | null;
}

/** One pin on the map. Kept tiny because thousands are sent at once. */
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

function areaBrief(entity: ListingEntity): AreaBrief | null {
  const a = entity.area;
  return a ? { id: a.id, slug: a.slug, nameEn: a.nameEn, nameBn: a.nameBn } : null;
}

export function toCard(entity: ListingEntity): ListingCard {
  return {
    id: entity.id,
    title: entity.title,
    type: entity.type,
    genderPreference: entity.genderPreference,
    tenantType: entity.tenantType,
    rent: entity.rent,
    area: areaBrief(entity),
    location: fromPoint(entity.location),
    locationPrecision: entity.locationPrecision,
    thumbnail: entity.images[0] ? thumbnailFor(entity.images[0]) : null,
    status: entity.status,
    postedAt: entity.postedAt.toISOString(),
  };
}

export function toDetail(entity: ListingEntity): ListingDetail {
  return {
    ...toCard(entity),
    description: entity.description,
    deposit: entity.deposit,
    availableFrom: entity.availableFrom,
    bedrooms: entity.bedrooms,
    bathrooms: entity.bathrooms,
    furnished: entity.furnished,
    amenities: entity.amenities,
    images: entity.images,
    contactName: entity.contactName,
    contactPhone: entity.contactPhone,
    address: entity.address,
    ownerId: entity.ownerId,
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  };
}

function hostOf(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

/** Expects the `source` relation to be loaded. */
export function toAdminView(entity: ListingEntity): AdminListingView {
  return {
    ...toDetail(entity),
    origin: entity.origin,
    sourceId: entity.sourceId,
    sourceName: entity.source?.name ?? null,
    sourceHost: hostOf(entity.sourceUrl) ?? hostOf(entity.source?.baseUrl ?? null),
    sourceUrl: entity.sourceUrl,
  };
}
