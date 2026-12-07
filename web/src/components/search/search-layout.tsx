'use client';

import clsx from 'clsx';
import { List, Map as MapIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ListingsMapLazy } from '@/components/map/lazy';
import type { ListingsMapLabels } from '@/components/map/listings-map';
import type { Locale } from '@/i18n/config';
import type { AreaSummary } from '@/lib/api/types';
import { filtersToQuery, type ListingFilters } from '@/lib/search-params';
import { SearchPendingProvider, useSearchPending } from './search-pending';

/**
 * Desktop: list and map side by side, map fixed. Mobile: one at a time,
 * with a floating toggle.
 */
type SearchLayoutProps = {
  locale: Locale;
  filters: ListingFilters;
  areas: AreaSummary[];
  mapLabels: ListingsMapLabels;
  toggleLabels: { map: string; list: string };
  initialCenter?: [number, number];
  initialZoom?: number;
  children: ReactNode;
};

export function SearchLayout(props: SearchLayoutProps) {
  return (
    <SearchPendingProvider>
      <SearchLayoutInner {...props} />
    </SearchPendingProvider>
  );
}

function SearchLayoutInner({
  locale,
  filters,
  areas,
  mapLabels,
  toggleLabels,
  initialCenter,
  initialZoom,
  children,
}: SearchLayoutProps) {
  const { navigate } = useSearchPending();
  const [view, setView] = useState<'list' | 'map'>('list');

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <section className={clsx('min-w-0', view === 'map' && 'hidden lg:block')}>{children}</section>

      <section
        className={clsx(
          'h-[calc(100dvh_-_var(--header-height))] lg:sticky lg:top-(--header-height) lg:block',
          view === 'list' && 'hidden',
        )}
      >
        <ListingsMapLazy
          className="size-full"
          locale={locale}
          filters={filters}
          areas={areas}
          labels={mapLabels}
          initialCenter={initialCenter}
          initialZoom={initialZoom}
          onSearchArea={(bbox) =>
            navigate(`/${locale}/search${filtersToQuery({ ...filters, area: undefined, bbox })}`)
          }
        />
      </section>

      <button
        type="button"
        onClick={() => setView((v) => (v === 'list' ? 'map' : 'list'))}
        className="fixed bottom-5 left-1/2 z-30 inline-flex -translate-x-1/2 items-center gap-2 rounded-pill bg-ink px-5 py-3 text-sm font-semibold text-white shadow-raised lg:hidden"
      >
        {view === 'list' ? <MapIcon className="size-4" aria-hidden /> : <List className="size-4" aria-hidden />}
        {view === 'list' ? toggleLabels.map : toggleLabels.list}
      </button>
    </div>
  );
}
