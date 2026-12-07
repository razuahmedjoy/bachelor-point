'use client';

import type { FilterSpecification, Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import { apiBase } from '@/lib/api/client';
import type { ListingType } from '@/lib/api/types';
import { DHAKA_BOUNDS, DHAKA_CENTER, MAP_STYLES, preferredMapStyle, token, type MapStyleName } from '@/theme';
import { TYPE_ICON_PATHS } from './type-icons';

export type MapLibre = typeof import('maplibre-gl');

let loading: Promise<MapLibre> | null = null;

/** MapLibre (~250 kB gz) is loaded only when a map is actually shown. */
export function loadMapLibre(): Promise<MapLibre> {
  loading ??= Promise.all([import('maplibre-gl'), import('maplibre-gl/dist/maplibre-gl.css')]).then(([m]) => {
    // Served from public/ (scripts/copy-maplibre-worker.mjs); the version busts caches on upgrade.
    m.setWorkerUrl(`/vendor/maplibre-gl-worker.mjs?v=${m.getVersion()}`);
    return m;
  });
  return loading;
}

export function createBaseMap(
  maplibre: MapLibre,
  container: HTMLElement,
  options: { center?: [number, number]; zoom?: number; interactive?: boolean; style?: MapStyleName } = {},
): MapLibreMap {
  const map = new maplibre.Map({
    container,
    style: MAP_STYLES[options.style ?? preferredMapStyle()],
    center: options.center ?? DHAKA_CENTER,
    zoom: options.zoom ?? 12,
    minZoom: 10,
    maxZoom: 18,
    // A little slack around Dhaka so edges stay reachable.
    maxBounds: [
      [DHAKA_BOUNDS[0][0] - 0.15, DHAKA_BOUNDS[0][1] - 0.1],
      [DHAKA_BOUNDS[1][0] + 0.15, DHAKA_BOUNDS[1][1] + 0.1],
    ],
    interactive: options.interactive ?? true,
    attributionControl: { compact: true },
  });
  if (options.interactive !== false) {
    map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');
  }
  return map;
}

/** The font stack the loaded style already uses for labels, so glyphs exist on the tile server. */
export function styleFont(map: MapLibreMap, bold = true): string[] {
  const style = map.getStyle() as StyleSpecification;
  const fonts = style.layers
    .map((l) => (l.type === 'symbol' ? (l.layout?.['text-font'] as unknown) : undefined))
    .filter((f): f is string[] => Array.isArray(f) && typeof f[0] === 'string');
  const preferred =
    fonts.find((f) => /bold/i.test(f[0]) === bold && !/italic/i.test(f[0])) ??
    fonts.find((f) => /regular/i.test(f[0])) ??
    fonts[0];
  return preferred ?? ['Noto Sans Regular'];
}

export type PinKind = 'exact' | 'area' | 'stale' | 'selected';
export const PIN_TYPES: ListingType[] = ['seat', 'room', 'flat', 'sublet'];

/** Pin colors per kind, from the theme tokens (fill, outline, icon/text color). */
export function pinColors(kind: PinKind) {
  switch (kind) {
    case 'exact':
      return { fill: token('color-map-pin', '#1f7d55'), stroke: '#ffffff', ink: token('color-map-pin-text', '#ffffff') };
    case 'area':
      return {
        fill: token('color-map-pin-approx', '#ffffff'),
        stroke: token('color-map-pin', '#1f7d55'),
        ink: token('color-map-pin-approx-text', '#1f7d55'),
      };
    case 'stale':
      return { fill: token('color-map-pin-stale', '#c9d3cd'), stroke: '#ffffff', ink: token('color-map-pin-stale-text', '#46534b') };
    case 'selected':
      return {
        fill: token('color-map-selected', '#f5b83d'),
        stroke: '#ffffff',
        ink: token('color-map-selected-text', '#1d2b24'),
      };
  }
}

export const pinImageName = (kind: PinKind, type: ListingType) => `pin-${kind}-${type}`;

/**
 * A price pill with the property-type icon on its left ([bed 5.5k]). The
 * icon area sits outside the stretch zones, so MapLibre widens only the text
 * part (icon-text-fit) and the icon never distorts. One image per kind × type.
 */
function addPinImage(map: MapLibreMap, kind: PinKind, type: ListingType) {
  const name = pinImageName(kind, type);
  if (map.hasImage(name)) return;
  const { fill, stroke, ink } = pinColors(kind);
  const ratio = 2;
  // Logical px: height 24, corner radius 10, icon box 22 on the left.
  const h = 24 * ratio;
  const r = 10 * ratio;
  const iconBox = 22 * ratio;
  const w = iconBox + 2 * r + 4 * ratio;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const lw = 1.5 * ratio;
  ctx.beginPath();
  ctx.roundRect(lw / 2, lw / 2, w - lw, h - lw, r - lw / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.stroke();

  // Lucide icon (24×24 viewBox) scaled to 14 px, centered in the icon box.
  const iconPx = 14 * ratio;
  ctx.save();
  ctx.translate(7 * ratio, (h - iconPx) / 2);
  ctx.scale(iconPx / 24, iconPx / 24);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.25;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const d of TYPE_ICON_PATHS[type]) ctx.stroke(new Path2D(d));
  ctx.restore();

  map.addImage(name, ctx.getImageData(0, 0, w, h), {
    pixelRatio: ratio,
    // Every stretch zone must have a non-zero size, or MapLibre silently drops the image.
    stretchX: [[iconBox + 2 * ratio, w - r]],
    stretchY: [[r, h - r]],
    content: [iconBox, 4 * ratio, w - 6 * ratio, h - 4 * ratio],
  });
}

export function addPinImages(map: MapLibreMap) {
  for (const kind of ['exact', 'area', 'stale', 'selected'] as PinKind[]) {
    for (const type of PIN_TYPES) addPinImage(map, kind, type);
  }
}

/** Area boundaries (simplified GeoJSON from the API), shared by every map. */
export function addAreasSource(map: MapLibreMap) {
  if (map.getSource('areas')) return;
  map.addSource('areas', { type: 'geojson', data: `${apiBase()}/areas/geojson`, promoteId: 'id' });
  map.addLayer({
    id: 'area-fill',
    type: 'fill',
    source: 'areas',
    filter: ['==', ['get', 'id'], -1],
    paint: { 'fill-color': token('color-map-area-fill', '#4fb886'), 'fill-opacity': 0.18 },
  });
  map.addLayer({
    id: 'area-line',
    type: 'line',
    source: 'areas',
    filter: ['==', ['get', 'id'], -1],
    paint: {
      'line-color': token('color-map-area-line', '#4fb886'),
      'line-width': 2.5,
      'line-dasharray': [2, 1.5],
    },
  });
}

/** Shows the boundary of one area ("somewhere in this area"), or none with null. */
export function highlightArea(map: MapLibreMap, areaId: number | null) {
  const filter = ['==', ['get', 'id'], areaId ?? -1] as FilterSpecification;
  if (map.getLayer('area-fill')) map.setFilter('area-fill', filter);
  if (map.getLayer('area-line')) map.setFilter('area-line', filter);
}
