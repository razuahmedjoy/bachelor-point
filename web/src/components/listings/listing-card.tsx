import clsx from 'clsx';
import { MapPin } from 'lucide-react';
import Link from 'next/link';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { ageLabel, formatRent, t } from '@/i18n/format';
import type { ListingCard as Card } from '@/lib/api/types';
import { AgeBadge } from './age-badge';
import { PhotoPlaceholder } from './photo-placeholder';
import { TYPE_ICONS } from './type-icon';

export function areaName(area: { nameEn: string; nameBn: string } | null, locale: Locale): string {
  if (!area) return '';
  return locale === 'bn' ? area.nameBn : area.nameEn;
}

/**
 * A result card. Listings older than 7 days are toned down (lighter, muted
 * label) so fresh ones get the attention.
 */
export function ListingCard({
  listing,
  locale,
  dict,
  now,
}: {
  listing: Card;
  locale: Locale;
  dict: Dictionary;
  now: number;
}) {
  const age = ageLabel(listing.postedAt, now, locale, dict.age);
  const Icon = TYPE_ICONS[listing.type];
  const area = areaName(listing.area, locale);
  const stale = age.tier === 'stale';

  return (
    <Link
      href={`/${locale}/listings/${listing.id}`}
      className={clsx(
        'card group flex gap-3 p-3 transition hover:border-brand-300 hover:shadow-raised',
        stale && 'opacity-70 hover:opacity-100',
      )}
    >
      <div
        className={clsx(
          'relative size-24 shrink-0 overflow-hidden rounded-md sm:size-28',
          stale && 'grayscale',
        )}
      >
        {listing.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already serves a sized, compressed thumbnail
          <img src={listing.thumbnail} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
        ) : (
          <PhotoPlaceholder type={listing.type} size="sm" className="size-full" />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-lg font-bold text-brand-700">
            {formatRent(listing.rent, locale)}
            <span className="text-xs font-medium text-ink-muted">{dict.listing.perMonth}</span>
          </p>
          <AgeBadge age={age} />
        </div>
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink group-hover:text-brand-700">
          {listing.title}
        </h3>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1 font-medium text-ink-soft">
            <Icon className="size-3.5" aria-hidden />
            {dict.types[listing.type]}
          </span>
          {area && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden />
              {listing.locationPrecision === 'area' ? t(dict.listing.approxShort, { area }) : area}
            </span>
          )}
          {listing.genderPreference !== 'any' && <span>{dict.genders[listing.genderPreference]}</span>}
        </div>
      </div>
    </Link>
  );
}
