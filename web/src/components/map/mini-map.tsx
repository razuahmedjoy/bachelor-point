'use client';

import type { Map as MapLibreMap } from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import type { LngLat } from '@/lib/api/types';
import { token } from '@/theme';
import { addAreasSource, createBaseMap, highlightArea, loadMapLibre } from './base';

/**
 * Small map on the listing page: a marker for an exact location, or the
 * area's outline when only the area is known.
 */
export default function MiniMap({
  location,
  precision,
  areaId,
  className = 'h-56 w-full',
}: {
  location: LngLat;
  precision: 'exact' | 'area';
  areaId: number | null;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let map: MapLibreMap | undefined;
    let cancelled = false;
    loadMapLibre().then((maplibre) => {
      if (cancelled || !ref.current) return;
      map = createBaseMap(maplibre, ref.current, { center: location, zoom: precision === 'exact' ? 15 : 13.5 });
      map.scrollZoom.disable();
      map.on('load', () => {
        if (!map) return;
        addAreasSource(map);
        if (precision === 'area' && areaId) {
          highlightArea(map, areaId);
          map.setPaintProperty('area-fill', 'fill-opacity', 0.25);
        } else {
          new maplibre.Marker({ color: token('color-map-pin', '#1f7d55') }).setLngLat(location).addTo(map);
        }
      });
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [location, precision, areaId]);

  return <div ref={ref} className={`${className} bg-[#1f2523]`} />;
}
