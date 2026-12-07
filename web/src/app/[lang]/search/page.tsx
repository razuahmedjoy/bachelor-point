import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { areaName, ListingCard } from '@/components/listings/listing-card';
import type { ListingsMapLabels } from '@/components/map/listings-map';
import { FiltersBar, SortSelect, type FiltersLabels } from '@/components/search/filters-bar';
import { SearchLayout } from '@/components/search/search-layout';
import { PendingResults } from '@/components/search/search-pending';
import { SearchPageSkeleton } from '@/components/skeletons';
import { buttonClass } from '@/components/ui/button';
import type { Locale } from '@/i18n/config';
import { getDictionary, type Dictionary } from '@/i18n/dictionaries';
import { formatNumber, t } from '@/i18n/format';
import { resolveLocale } from '@/i18n/locale';
import { getAreas, searchListings } from '@/lib/api/public';
import type { AreaSummary } from '@/lib/api/types';
import { filtersToQuery, parseFilters } from '@/lib/search-params';
import { requestNow } from '@/lib/now';

type Props = PageProps<'/[lang]/search'>;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const [dict, areas, raw] = await Promise.all([getDictionary(locale), getAreas(), searchParams]);
  const filters = parseFilters(raw);
  const area = areas.find((a) => a.slug === filters.area);
  const title = area ? t(dict.search.titleIn, { area: areaName(area, locale) }) : dict.search.title;
  const query = area ? `?area=${area.slug}` : '';
  return {
    title,
    description: dict.meta.description,
    alternates: {
      canonical: `/${locale}/search${query}`,
      languages: { bn: `/bn/search${query}`, en: `/en/search${query}` },
    },
  };
}

export default async function SearchPage({ params, searchParams }: Props) {
  const locale = await resolveLocale(params);
  const [dict, areas] = await Promise.all([getDictionary(locale), getAreas()]);

  return (
    <Suspense fallback={<SearchPageSkeleton />}>
      <SearchContent locale={locale} dict={dict} areas={areas} searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchContent({
  locale,
  dict,
  areas,
  searchParams,
}: {
  locale: Locale;
  dict: Dictionary;
  areas: AreaSummary[];
  searchParams: Props['searchParams'];
}) {
  const filters = parseFilters(await searchParams);
  const page = await searchListings({ ...filters, limit: 20 }).catch(() => ({ items: [], nextCursor: null }));
  const now = requestNow();
  const area = areas.find((a) => a.slug === filters.area);
  const heading = area ? t(dict.search.titleIn, { area: areaName(area, locale) }) : dict.search.title;

  const filtersLabels: FiltersLabels = {
    ...dict.filters,
    clear: dict.search.clearFilters,
    types: dict.types,
    genders: dict.genders,
    tenants: dict.tenants,
    sorts: dict.sort,
  };
  const mapLabels: ListingsMapLabels = {
    searchThisArea: dict.search.searchThisArea,
    approxShort: dict.listing.approxShort,
    perMonth: dict.listing.perMonth,
    details: dict.listing.details,
    loading: dict.search.loadingMap,
    mapStyle: dict.search.mapStyle,
    styles: dict.search.styles,
    types: dict.types,
    age: dict.age,
  };

  return (
    <SearchLayout
      locale={locale}
      filters={filters}
      areas={areas}
      mapLabels={mapLabels}
      toggleLabels={{ map: dict.search.showMap, list: dict.search.showList }}
      initialCenter={area?.center}
      initialZoom={area ? 14 : undefined}
    >
      <div className="flex flex-col gap-4 p-4 sm:p-6">
        <div>
          <h1 className="font-display text-xl font-bold text-ink sm:text-2xl">{heading}</h1>
        </div>
        <FiltersBar locale={locale} filters={filters} areas={areas} labels={filtersLabels} />

        <PendingResults>
        {page.items.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 p-10 text-center text-ink-muted">
            <p>{dict.search.noResults}</p>
            <Link href={`/${locale}/search`} className={buttonClass('secondary', 'sm')}>
              {dict.search.clearFilters}
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-ink-muted">
                {t(dict.search.results, { count: formatNumber(page.items.length, locale) })}
                {page.nextCursor ? '+' : ''}
              </p>
              <SortSelect locale={locale} filters={filters} labels={filtersLabels} />
            </div>
            <ul className="flex flex-col gap-3">
              {page.items.map((listing) => (
                <li key={listing.id}>
                  <ListingCard listing={listing} locale={locale} dict={dict} now={now} />
                </li>
              ))}
            </ul>
            {page.nextCursor && (
              <Link
                href={`/${locale}/search${filtersToQuery(filters)}${filtersToQuery(filters) ? '&' : '?'}cursor=${encodeURIComponent(page.nextCursor)}`}
                className={buttonClass('secondary', 'md', 'self-center')}
                scroll
              >
                {dict.search.loadMore}
              </Link>
            )}
          </>
        )}
        </PendingResults>
        <div className="h-16 lg:hidden" />
      </div>
    </SearchLayout>
  );
}
