/**
 * Theme values JavaScript needs (the map, age tiers). Colors are NOT
 * duplicated here: they are read from the CSS variables in tokens.css,
 * so tokens.css stays the only place to change them.
 */

/** Listings older than this many days are "stale": muted card, muted pin, age label. */
export const STALE_AFTER_DAYS = 7;
/** Listings up to this many days old are "fresh". */
export const FRESH_UP_TO_DAYS = 2;

export type AgeTier = 'fresh' | 'recent' | 'stale';

export function ageTier(days: number): AgeTier {
  if (days <= FRESH_UP_TO_DAYS) return 'fresh';
  if (days < STALE_AFTER_DAYS) return 'recent';
  return 'stale';
}

/** Reads a design token at runtime, e.g. token('color-map-pin'). Browser only. */
export function token(name: string, fallback = '#000000'): string {
  if (typeof window === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  return value || fallback;
}

/**
 * Map looks. Free vector tiles from OpenFreeMap (OpenStreetMap data): no API
 * key, no usage fees. "dark" is the default; "detailed" shows buildings,
 * shops, schools and other points of interest; "light" is the minimal one.
 */
export const MAP_STYLES = {
  dark: 'https://tiles.openfreemap.org/styles/dark',
  detailed: 'https://tiles.openfreemap.org/styles/liberty',
  light: 'https://tiles.openfreemap.org/styles/positron',
} as const;
export type MapStyleName = keyof typeof MAP_STYLES;
export const DEFAULT_MAP_STYLE: MapStyleName =
  (process.env.NEXT_PUBLIC_MAP_STYLE as MapStyleName | undefined) ?? 'dark';
const MAP_STYLE_KEY = 'bd_map_style';

/** The visitor's last choice (browser only), else the default. */
export function preferredMapStyle(): MapStyleName {
  if (typeof window === 'undefined') return DEFAULT_MAP_STYLE;
  const saved = window.localStorage.getItem(MAP_STYLE_KEY);
  return saved && saved in MAP_STYLES ? (saved as MapStyleName) : DEFAULT_MAP_STYLE;
}

export function saveMapStyle(name: MapStyleName): void {
  window.localStorage.setItem(MAP_STYLE_KEY, name);
}

export const DHAKA_CENTER: [number, number] = [90.3995, 23.7808];
export const DHAKA_BOUNDS: [[number, number], [number, number]] = [
  [90.2, 23.6],
  [90.6, 23.95],
];
