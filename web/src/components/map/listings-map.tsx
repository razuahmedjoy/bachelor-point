'use client';

import clsx from 'clsx';
import type { Feature, FeatureCollection, Point } from 'geojson';
import { Layers, MapPin, Search, X } from 'lucide-react';
import type { ExpressionSpecification, GeoJSONSource, Map as MapLibreMap, MapLayerMouseEvent } from 'maplibre-gl';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { AgeBadge } from '@/components/listings/age-badge';
import { TYPE_ICONS } from '@/components/listings/type-icon';
import type { Locale } from '@/i18n/config';
import { ageLabel, formatRent, formatRentShort, t } from '@/i18n/format';
import { apiGet } from '@/lib/api/client';
import type { AreaSummary, ListingType, MapPoint } from '@/lib/api/types';
import { LISTING_TYPES } from '@/lib/api/types';
import type { ListingFilters } from '@/lib/search-params';
import { ageTier, MAP_STYLES, preferredMapStyle, saveMapStyle, token, type MapStyleName } from '@/theme';
import { addAreasSource, addPinImages, createBaseMap, highlightArea, loadMapLibre, styleFont } from './base';

export interface ListingsMapLabels {
  searchThisArea: string;
  approxShort: string;
  perMonth: string;
  details: string;
  loading: string;
  mapStyle: string;
  styles: Record<MapStyleName, string>;
  types: Record<ListingType, string>;
  age: { today: string; yesterday: string; daysAgo: string; daysOld: string };
}

interface Props {
  locale: Locale;
  filters: ListingFilters;
  areas: AreaSummary[];
  labels: ListingsMapLabels;
  initialCenter?: [number, number];
  initialZoom?: number;
  /** Called with "minLng,minLat,maxLng,maxLat" when the user asks to search the visible area. */
  onSearchArea?: (bbox: string) => void;
  className?: string;
}

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] };
const STYLE_NAMES = Object.keys(MAP_STYLES) as MapStyleName[];

/**
 * The main map: price pins with the property-type icon (bed = seat, door =
 * room, house = flat, key = sublet) for every listing in view, clustered when
 * zoomed out. Area-only listings get a white pill and, when hovered or
 * selected, the whole area is outlined instead of pretending to know the spot.
 */
export default function ListingsMap({
  locale,
  filters,
  areas,
  labels,
  initialCenter,
  initialZoom,
  onSearchArea,
  className,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const filtersRef = useRef(filters);
  const pointsById = useRef(new Map<string, MapPoint>());
  const featuresRef = useRef<FeatureCollection>(EMPTY);
  const selectedRef = useRef<MapPoint | null>(null);
  const [ready, setReady] = useState(false);
  const [moved, setMoved] = useState(false);
  const [selected, setSelected] = useState<MapPoint | null>(null);
  // When the pin was picked: the card's age label is computed from it, not during render.
  const [selectedAt, setSelectedAt] = useState(0);
  const [styleName, setStyleName] = useState<MapStyleName>(preferredMapStyle);
  const [styleMenu, setStyleMenu] = useState(false);

  useEffect(() => {
    filtersRef.current = filters;
  });

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let abort: AbortController | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function loadPoints(map: MapLibreMap) {
      abort?.abort();
      abort = new AbortController();
      const b = map.getBounds();
      // The map asks for its own box; paging and sorting don't apply to pins.
      const rest = { ...filtersRef.current, bbox: undefined, cursor: undefined, sort: undefined };
      try {
        const points = await apiGet<MapPoint[]>(
          '/listings/map',
          { ...rest, bbox: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].map((n) => n.toFixed(5)).join(',') },
          { signal: abort.signal },
        );
        const now = Date.now();
        pointsById.current = new Map(points.map((p) => [p.id, p]));
        const ringIndex = new Map<number, number>();
        const features: Feature[] = points.map((p) => {
          // Area-only listings all sit on their area's centre; fan them out in a
          // small ring so each stays clickable (the area outline shows they're approximate).
          let { lng, lat } = p;
          if (p.precision === 'area' && p.areaId) {
            const i = ringIndex.get(p.areaId) ?? 0;
            ringIndex.set(p.areaId, i + 1);
            if (i > 0) {
              const ring = Math.ceil(i / 8);
              const angle = (i % 8) * (Math.PI / 4) + ring * 0.4;
              lng += Math.cos(angle) * 0.0018 * ring;
              lat += Math.sin(angle) * 0.0016 * ring;
            }
          }
          const stale = ageTier(Math.floor((now - Date.parse(p.postedAt)) / 86_400_000)) === 'stale';
          return {
            type: 'Feature',
            id: p.id,
            geometry: { type: 'Point', coordinates: [lng, lat] },
            properties: {
              id: p.id,
              type: p.type,
              areaId: p.areaId ?? -1,
              label: (p.precision === 'area' ? '~' : '') + formatRentShort(p.rent, 'en'),
              kind: stale ? 'stale' : p.precision,
              sortKey: stale ? 2 : p.precision === 'exact' ? 0 : 1,
            },
          };
        });
        featuresRef.current = { type: 'FeatureCollection', features };
        (map.getSource('listings') as GeoJSONSource | undefined)?.setData(featuresRef.current);
      } catch (error) {
        if ((error as Error).name !== 'AbortError') console.warn('Could not load map listings', error);
      }
    }

    /** Our sources, images and layers. Runs on the first load and after every style switch (setStyle wipes them). */
    function installOverlays(map: MapLibreMap) {
      const font = styleFont(map, true);
      addPinImages(map);
      addAreasSource(map);

      map.addSource('listings', {
        type: 'geojson',
        data: featuresRef.current,
        cluster: true,
        clusterRadius: 48,
        clusterMaxZoom: 14,
      });
      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'listings',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': token('color-map-cluster', '#2b9b6a'),
          'circle-opacity': 0.92,
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 3,
          'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 50, 26, 200, 32],
        },
      });
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'listings',
        filter: ['has', 'point_count'],
        layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': font, 'text-size': 13 },
        paint: { 'text-color': '#ffffff' },
      });
      const pillLayout = (image: ExpressionSpecification) => ({
        'icon-image': image,
        'icon-text-fit': 'both' as const,
        'icon-allow-overlap': true,
        'text-allow-overlap': true,
        'text-field': ['get', 'label'] as ExpressionSpecification,
        'text-font': font,
        'text-size': 12,
      });
      map.addLayer({
        id: 'pins',
        type: 'symbol',
        source: 'listings',
        filter: ['!', ['has', 'point_count']],
        layout: {
          ...pillLayout(['concat', 'pin-', ['get', 'kind'], '-', ['get', 'type']]),
          'symbol-sort-key': ['get', 'sortKey'],
        },
        paint: {
          'text-color': [
            'match',
            ['get', 'kind'],
            'exact',
            token('color-map-pin-text', '#ffffff'),
            'area',
            token('color-map-pin-approx-text', '#1f7d55'),
            token('color-map-pin-stale-text', '#3d4a43'),
          ],
          // Older than 7 days: a little see-through, so fresh listings stand out.
          'icon-opacity': ['match', ['get', 'kind'], 'stale', 0.8, 1],
          'text-opacity': ['match', ['get', 'kind'], 'stale', 0.8, 1],
        },
      });
      map.addLayer({
        id: 'pin-selected',
        type: 'symbol',
        source: 'listings',
        filter: ['==', ['get', 'id'], selectedRef.current?.id ?? ''],
        layout: pillLayout(['concat', 'pin-selected-', ['get', 'type']]),
        paint: { 'text-color': token('color-map-selected-text', '#1d2b24') },
      });
      highlightArea(map, selectedRef.current?.precision === 'area' ? selectedRef.current.areaId : null);
    }

    loadMapLibre().then((maplibre) => {
      if (cancelled || !containerRef.current) return;
      const map = createBaseMap(maplibre, containerRef.current, { center: initialCenter, zoom: initialZoom });
      mapRef.current = map;

      map.on('style.load', () => installOverlays(map));

      map.on('click', 'clusters', async (e: MapLayerMouseEvent) => {
        const feature = e.features?.[0];
        if (!feature) return;
        const source = map.getSource('listings') as GeoJSONSource;
        const zoom = await source.getClusterExpansionZoom(feature.properties.cluster_id as number);
        map.easeTo({ center: (feature.geometry as Point).coordinates as [number, number], zoom });
      });
      map.on('click', 'pins', (e: MapLayerMouseEvent) => {
        const id = e.features?.[0]?.properties.id as string | undefined;
        const point = id ? pointsById.current.get(id) : undefined;
        if (point) {
          setSelected(point);
          setSelectedAt(Date.now());
        }
      });
      map.on('mouseenter', 'pins', (e: MapLayerMouseEvent) => {
        map.getCanvas().style.cursor = 'pointer';
        const areaId = e.features?.[0]?.properties.areaId as number | undefined;
        const kind = e.features?.[0]?.properties.kind as string | undefined;
        if (kind !== 'exact' && areaId && areaId > 0) highlightArea(map, areaId);
      });
      map.on('mouseleave', 'pins', () => {
        map.getCanvas().style.cursor = '';
        const current = selectedRef.current;
        highlightArea(map, current?.precision === 'area' ? current.areaId : null);
      });
      map.on('mouseenter', 'clusters', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'clusters', () => (map.getCanvas().style.cursor = ''));
      map.on('click', (e) => {
        if (!map.getLayer('pins')) return;
        const hits = map.queryRenderedFeatures(e.point, { layers: ['pins', 'clusters'] });
        if (hits.length === 0) setSelected(null);
      });

      map.on('moveend', () => {
        clearTimeout(timer);
        timer = setTimeout(() => loadPoints(map), 250);
      });
      map.on('dragend', () => setMoved(true));
      map.on('zoomend', (e) => {
        if ((e as { originalEvent?: unknown }).originalEvent) setMoved(true);
      });

      map.once('load', () => {
        setReady(true);
        loadPoints(map);
      });
    });

    return () => {
      cancelled = true;
      abort?.abort();
      clearTimeout(timer);
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the map is created once
  }, []);

  // Reload pins when filters change.
  const filterKey = JSON.stringify({ ...filters, bbox: undefined, cursor: undefined, sort: undefined });
  useEffect(() => {
    const map = mapRef.current;
    if (map && ready) map.fire('moveend');
  }, [filterKey, ready]);

  // Fly to a new initial position (e.g. another area was picked in the filters).
  useEffect(() => {
    const map = mapRef.current;
    if (map && ready && initialCenter) map.flyTo({ center: initialCenter, zoom: initialZoom ?? 14, duration: 800 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCenter?.[0], initialCenter?.[1], ready]);

  // Selection styling: highlighted pill for the selected listing, area outline when it's approximate.
  useEffect(() => {
    selectedRef.current = selected;
    const map = mapRef.current;
    if (!map || !ready || !map.getLayer('pin-selected')) return;
    map.setFilter('pin-selected', ['==', ['get', 'id'], selected?.id ?? '']);
    highlightArea(map, selected && selected.precision === 'area' ? selected.areaId : null);
  }, [selected, ready]);

  function switchStyle(name: MapStyleName) {
    setStyleName(name);
    setStyleMenu(false);
    saveMapStyle(name);
    mapRef.current?.setStyle(MAP_STYLES[name]); // 'style.load' re-installs our overlays
  }

  const selectedArea = selected?.areaId ? areas.find((a) => a.id === selected.areaId) : undefined;
  const selectedAreaName = selectedArea ? (locale === 'bn' ? selectedArea.nameBn : selectedArea.nameEn) : '';
  const SelectedIcon = selected ? TYPE_ICONS[selected.type] : MapPin;

  return (
    <div className={clsx('relative overflow-hidden bg-[#1f2523]', className)}>
      {/* size-full, not absolute: maplibre-gl.css forces .maplibregl-map to position: relative */}
      <div ref={containerRef} className="size-full" />

      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-white/70">{labels.loading}</div>
      )}

      {ready && (
        <div className="absolute left-3 top-3 z-10">
          <button
            type="button"
            onClick={() => setStyleMenu((v) => !v)}
            aria-expanded={styleMenu}
            className="inline-flex items-center gap-1.5 rounded-md bg-surface/95 px-3 py-2 text-xs font-semibold text-ink shadow-raised hover:bg-surface"
          >
            <Layers className="size-4 text-brand-600" aria-hidden />
            {labels.styles[styleName]}
          </button>
          {styleMenu && (
            <div className="mt-1 flex flex-col overflow-hidden rounded-md bg-surface shadow-raised" role="menu" aria-label={labels.mapStyle}>
              {STYLE_NAMES.map((name) => (
                <button
                  key={name}
                  type="button"
                  role="menuitemradio"
                  aria-checked={name === styleName}
                  onClick={() => switchStyle(name)}
                  className={clsx(
                    'px-3 py-2 text-left text-xs font-medium hover:bg-brand-50',
                    name === styleName ? 'text-brand-700' : 'text-ink-soft',
                  )}
                >
                  {labels.styles[name]}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {ready && moved && onSearchArea && (
        <button
          type="button"
          onClick={() => {
            const b = mapRef.current!.getBounds();
            onSearchArea([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].map((n) => n.toFixed(4)).join(','));
            setMoved(false);
          }}
          className="absolute left-1/2 top-3 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-pill bg-surface px-4 py-2 text-sm font-semibold text-brand-700 shadow-raised hover:bg-brand-50"
        >
          <Search className="size-4" aria-hidden />
          {labels.searchThisArea}
        </button>
      )}

      {ready && !selected && (
        <ul className="absolute bottom-8 left-3 z-10 hidden gap-1 rounded-md bg-surface/90 p-1.5 text-[11px] font-medium text-ink-soft shadow-card backdrop-blur sm:flex">
          {LISTING_TYPES.map((type) => {
            const Icon = TYPE_ICONS[type];
            return (
              <li key={type} className="inline-flex items-center gap-1 px-1.5">
                <Icon className="size-3.5 text-brand-600" aria-hidden />
                {labels.types[type]}
              </li>
            );
          })}
        </ul>
      )}

      {selected && (
        <div className="absolute inset-x-3 bottom-3 z-10 sm:left-auto sm:right-3 sm:w-80">
          <div className="card relative flex flex-col gap-2 p-4 shadow-raised">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute right-2 top-2 rounded-md p-1 text-ink-muted hover:bg-surface-muted"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-brand-700">
                {formatRent(selected.rent, locale)}
                <span className="text-xs font-medium text-ink-muted">{labels.perMonth}</span>
              </span>
              <AgeBadge age={ageLabel(selected.postedAt, selectedAt, locale, labels.age)} />
            </div>
            <p className="flex items-center gap-1.5 text-sm text-ink-soft">
              <SelectedIcon className="size-4 text-brand-500" aria-hidden />
              {labels.types[selected.type]}
              {selectedAreaName &&
                ` · ${selected.precision === 'area' ? t(labels.approxShort, { area: selectedAreaName }) : selectedAreaName}`}
            </p>
            <Link
              href={`/${locale}/listings/${selected.id}`}
              className="mt-1 inline-flex h-9 items-center justify-center rounded-md bg-brand-600 text-sm font-semibold text-on-brand hover:bg-brand-700"
            >
              {labels.details}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
