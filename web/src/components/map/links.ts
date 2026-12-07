/** Links for "Open in maps": the exact pin, or a search for the area when the spot isn't known. */
export function externalMapLinksFor(location: [number, number], precision: 'exact' | 'area', areaName: string) {
  const [lng, lat] = location;
  const google =
    precision === 'exact'
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${areaName}, Dhaka, Bangladesh`)}`;
  const osm = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${precision === 'exact' ? 17 : 15}/${lat}/${lng}`;
  return { google, osm };
}
