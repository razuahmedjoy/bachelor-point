import type { ListingType } from '@/lib/api/types';

/**
 * SVG path data of the Lucide icons used for each property type (24×24
 * viewBox), so map pins match the icons on cards: seat = bed-double,
 * room = door-open, flat = house, sublet = key-round. Keep in sync with
 * TYPE_ICONS in components/listings/type-icon.tsx.
 */
export const TYPE_ICON_PATHS: Record<ListingType, string[]> = {
  seat: [
    'M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8',
    'M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4',
    'M12 4v6',
    'M2 18h20',
  ],
  room: [
    'M10 21H2',
    'M10 3H7a2 2 0 0 0-2 2v16',
    'M14 12h.01',
    'M19 21V5a2 2 0 0 0-1.675-1.974l-6.163-1.013A1 1 0 0 0 10 3v18a1 1 0 0 0 1.124.992z',
    'M22 21h-3',
  ],
  flat: [
    'M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8',
    'M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  ],
  sublet: [
    'M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z',
    'M16.5 7.5h.01',
  ],
};
