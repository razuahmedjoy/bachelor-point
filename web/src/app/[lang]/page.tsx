import { ArrowRight, Map as MapIcon, PhoneCall, Search } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';
import { areaName, ListingCard } from '@/components/listings/listing-card';
import { HeroSearch } from '@/components/search/hero-search';
import { buttonClass } from '@/components/ui/button';
import type { Locale } from '@/i18n/config';
import { getDictionary, type Dictionary } from '@/i18n/dictionaries';
import { formatNumber, t } from '@/i18n/format';
import { resolveLocale } from '@/i18n/locale';
import { getAreas, searchListings } from '@/lib/api/public';
import { requestNow } from '@/lib/now';
import { ListingListSkeleton } from '@/components/skeletons';

export default async function HomePage({ params }: PageProps<'/[lang]'>) {
  const locale = await resolveLocale(params);
  const [dict, areas] = await Promise.all([getDictionary(locale), getAreas()]);
  const popular = [...areas].sort((a, b) => b.activeListings - a.activeListings).slice(0, 8);

  return (
    <>
      {/* Hero: a plain GET form, so search works before any JavaScript loads */}
      <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-brand-50 to-canvas">
        <div className="container-page py-14 sm:py-20">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">{dict.home.heroTitle}</h1>
            <p className="mt-4 text-lg text-ink-soft">{dict.home.heroSubtitle}</p>
          </div>

          <HeroSearch
            locale={locale}
            areas={areas}
            labels={{
              placeholder: dict.filters.areaPlaceholder,
              noMatch: dict.filters.areaNoMatch,
              clear: dict.filters.clearArea,
              type: dict.filters.type,
              anyType: dict.filters.anyType,
              search: dict.home.searchButton,
              types: dict.types,
            }}
          />

          <Link href={`/${locale}/search`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
            <MapIcon className="size-4" aria-hidden />
            {dict.home.browseMap}
          </Link>
        </div>
      </section>

      {popular.length > 0 && (
        <section className="container-page py-12">
          <h2 className="font-display text-2xl font-bold text-ink">{dict.home.popularAreas}</h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {popular.map((a) => (
              <li key={a.slug}>
                <Link
                  href={`/${locale}/search?area=${a.slug}`}
                  className="card flex flex-col gap-1 p-4 transition hover:border-brand-300 hover:shadow-raised"
                >
                  <span className="font-semibold text-ink">{areaName(a, locale)}</span>
                  <span className="text-sm text-ink-muted">
                    {t(dict.home.listingsCount, { count: formatNumber(a.activeListings, locale) })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="container-page py-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-bold text-ink">{dict.home.latest}</h2>
          <Link href={`/${locale}/search`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
            {dict.home.seeAll}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <Suspense fallback={<div className="mt-5"><ListingListSkeleton grid /></div>}>
          <LatestListings locale={locale} dict={dict} />
        </Suspense>
      </section>

      <section className="container-page py-14">
        <h2 className="font-display text-2xl font-bold text-ink">{dict.home.howTitle}</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            { icon: Search, title: dict.home.how1Title, text: dict.home.how1Text },
            { icon: MapIcon, title: dict.home.how2Title, text: dict.home.how2Text },
            { icon: PhoneCall, title: dict.home.how3Title, text: dict.home.how3Text },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-5">
              <span className="flex size-10 items-center justify-center rounded-md bg-brand-100 text-brand-700">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-3 font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page">
        <div className="flex flex-col items-start gap-4 rounded-xl bg-brand-700 p-8 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold">{dict.home.ctaTitle}</h2>
            <p className="mt-1 text-brand-100">{dict.home.ctaText}</p>
          </div>
          <Link href={`/${locale}/listings/new`} className={buttonClass('secondary', 'lg', 'border-transparent')}>
            {dict.home.ctaButton}
          </Link>
        </div>
      </section>
    </>
  );
}

async function LatestListings({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const page = await searchListings({ limit: 6, sort: 'newest' }).catch(() => ({ items: [], nextCursor: null }));
  const now = requestNow();
  return (
    <ul className="mt-5 grid gap-3 md:grid-cols-2">
      {page.items.map((listing) => (
        <li key={listing.id}>
          <ListingCard listing={listing} locale={locale} dict={dict} now={now} />
        </li>
      ))}
    </ul>
  );
}
