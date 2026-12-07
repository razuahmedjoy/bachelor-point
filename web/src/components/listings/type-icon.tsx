import { BedDouble, DoorOpen, House, KeyRound, type LucideIcon } from 'lucide-react';
import type { ListingType } from '@/lib/api/types';

/** One icon per property type, used on cards, the detail page and map pins (see map/type-icons.ts). */
export const TYPE_ICONS: Record<ListingType, LucideIcon> = {
  seat: BedDouble,
  room: DoorOpen,
  flat: House,
  sublet: KeyRound,
};
