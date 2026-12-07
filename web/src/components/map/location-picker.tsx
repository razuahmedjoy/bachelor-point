'use client';

import type { Map as MapLibreMap, Marker } from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import type { LngLat } from '@/lib/api/types';
import { token } from '@/theme';
import { addAreasSource, createBaseMap, highlightArea, loadMapLibre, type MapLibre } from './base';

/**
 * Tap to drop a pin (exact location); without a pin the listing shows the
 * chosen area only. Follows the selected area.
 */
export default function LocationPicker({
  value,
  onChange,
  areaCenter,
  areaId,
}: {
  value: LngLat | null;
  onChange: (value: LngLat | null) => void;
  areaCenter: LngLat | null;
  areaId: number | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const libRef = useRef<MapLibre | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    let cancelled = false;
    loadMapLibre().then((maplibre) => {
      if (cancelled || !ref.current) return;
      libRef.current = maplibre;
      const map = createBaseMap(maplibre, ref.current, { center: areaCenter ?? undefined, zoom: areaCenter ? 14 : 11.5 });
      mapRef.current = map;
      map.getCanvas().style.cursor = 'crosshair';
      map.on('load', () => {
        addAreasSource(map);
        highlightArea(map, areaId);
      });
      map.on('click', (e) => onChangeRef.current([Number(e.lngLat.lng.toFixed(6)), Number(e.lngLat.lat.toFixed(6))]));
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- created once
  }, []);

  // Follow the selected area.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (map.isStyleLoaded()) highlightArea(map, areaId);
    if (areaCenter && !value) map.flyTo({ center: areaCenter, zoom: 14, duration: 700 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areaId]);

  // Keep the marker in sync with the value.
  useEffect(() => {
    const map = mapRef.current;
    const maplibre = libRef.current;
    if (!map || !maplibre) return;
    if (!value) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      markerRef.current = new maplibre.Marker({ color: token('color-map-pin', '#1f7d55'), draggable: true })
        .setLngLat(value)
        .addTo(map);
      markerRef.current.on('dragend', () => {
        const p = markerRef.current!.getLngLat();
        onChangeRef.current([Number(p.lng.toFixed(6)), Number(p.lat.toFixed(6))]);
      });
    } else {
      markerRef.current.setLngLat(value);
    }
  }, [value]);

  return <div ref={ref} className="h-72 w-full overflow-hidden rounded-lg border border-line bg-surface-muted" />;
}
