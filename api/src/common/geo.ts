import type { Point } from 'typeorm';

/** Roughly greater Dhaka. Points outside it are rejected as typos. */
export const DHAKA_BOUNDS = {
  minLng: 90.2,
  minLat: 23.6,
  maxLng: 90.6,
  maxLat: 23.95,
} as const;

export type LngLat = [lng: number, lat: number];

export interface BBox {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

export function isInsideDhaka([lng, lat]: LngLat): boolean {
  return (
    lng >= DHAKA_BOUNDS.minLng &&
    lng <= DHAKA_BOUNDS.maxLng &&
    lat >= DHAKA_BOUNDS.minLat &&
    lat <= DHAKA_BOUNDS.maxLat
  );
}

export function toPoint([lng, lat]: LngLat): Point {
  return { type: 'Point', coordinates: [lng, lat] };
}

export function fromPoint(point: Point | null | undefined): LngLat | null {
  if (!point) return null;
  const [lng, lat] = point.coordinates;
  return [lng, lat];
}
