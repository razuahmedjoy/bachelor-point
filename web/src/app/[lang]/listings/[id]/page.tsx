import { ArrowLeft, Check, ExternalLink, MapPin, Phone, ShieldAlert } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { AgeBadge } from '@/components/listings/age-badge';
import { areaName } from '@/components/listings/listing-card';
import { PhotoGallery } from '@/components/listings/photo-gallery';
import { PhotoPlaceholder } from '@/components/listings/photo-placeholder';
import { TYPE_ICONS } from '@/components/listings/type-icon';
import { externalMapLinksFor } from '@/components/map/links';
import { MiniMapLazy } from '@/components/map/lazy';
import { buttonClass } from '@/components/ui/button';
import type { Locale } from '@/i18n/config';
import { getDictionary, type Dictionary } from '@/i18n/dictionaries';
import { ageLabel, formatDate, formatNumber, formatRent, t } from '@/i18n/format';
import { currentLocale } from '@/i18n/locale';
import { getListing, getListingMeta } from '@/lib/api/public';
import { sizedImage } from '@/lib/images';
import { requestNow } from '@/lib/now';
import { siteUrl } from '@/lib/site';
import { ListingDetailSkeleton } from '@/components/skeletons';

type Props = PageProps<'/[lang]/listings/[id]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ id }, locale] = await Promise.all([params, currentLocale()]);
  const [listing, dict] = await Promise.all([getListingMeta(id), getDictionary(locale)]);
  if (!listing) return { title: dict.listing.notFound, robots: { index: false } };
  const area = areaName(listing.area, locale);
  const title = `${listing.title} · ${formatRent(listing.rent, locale)}${area ? ` · ${area}` : ''}`;
  return {
    title,
    description: listing.description.slice(0, 160) || title,
    alternates: {
      canonical: `/${locale}/listings/${id}`,
      languages: { bn: `/bn/listings/${id}`, en: `/en/listings/${id}` },
    },
    openGraph: { title, images: listing.images.slice(0, 1).map((src) => sizedImage(src, 'hero')) },
    robots: listing.status === 'active' ? undefined : { index: false },
  };
}

export default async function ListingPage({ params }: Props) {
  const locale = await currentLocale();
  const dict = await getDictionary(locale);
  return (
    <Suspense
      fallback={<ListingDetailSkeleton />}
    >
      <ListingContent params={params} locale={locale} dict={dict} />
    </Suspense>
  );
}

async function ListingContent({ params, locale, dict }: { params: Props['params']; locale: Locale; dict: Dictionary }) {
  const { id } = await params;
  const listing = await getListing(id);
  if (!listing) notFound();

  const now = requestNow();
  const age = ageLabel(listing.postedAt, now, locale, dict.age);
  const area = areaName(listing.area, locale);
  const TypeIcon = TYPE_ICONS[listing.type];
  const facts: Array<[string, string]> = [];
  if (listing.deposit) facts.push([dict.listing.deposit, formatRent(listing.deposit, locale)]);
  if (listing.availableFrom) facts.push([dict.listing.availableFrom, formatDate(listing.availableFrom, locale)]);
  if (listing.bedrooms != null) facts.push([dict.listing.bedrooms, formatNumber(listing.bedrooms, locale)]);
  if (listing.bathrooms != null) facts.push([dict.listing.bathrooms, formatNumber(listing.bathrooms, locale)]);
  facts.push([dict.filters.gender, dict.genders[listing.genderPreference]]);
  facts.push([dict.filters.tenant, dict.tenants[listing.tenantType]]);
  if (listing.furnished) facts.push([dict.listing.furnished, dict.common.yes]);
  const mapLinks = listing.location
    ? externalMapLinksFor(listing.location, listing.locationPrecision, listing.area?.nameEn ?? 'Dhaka')
    : null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Accommodation',
    name: listing.title,
    description: listing.description,
    url: `${siteUrl()}/${locale}/listings/${listing.id}`,
    image: listing.images.map((src) => sizedImage(src, 'hero')),
    address: {
      '@type': 'PostalAddress',
      addressLocality: area || 'Dhaka',
      addressRegion: 'Dhaka',
      addressCountry: 'BD',
      streetAddress: listing.address ?? undefined,
    },
    ...(listing.location && listing.locationPrecision === 'exact'
      ? { geo: { '@type': 'GeoCoordinates', longitude: listing.location[0], latitude: listing.location[1] } }
      : {}),
    amenityFeature: listing.amenities.map((a) => ({ '@type': 'LocationFeatureSpecification', name: a, value: true })),
    offers: { '@type': 'Offer', price: listing.rent, priceCurrency: 'BDT', unitText: 'MONTH' },
  };

  return (
    <article className="container-page py-6 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <Link
        href={`/${locale}/search${listing.area ? `?area=${listing.area.slug}` : ''}`}
        className="inline-flex items-center gap-1 text-sm font-medium text-ink-muted hover:text-brand-700"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {dict.common.back}
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {listing.images.length > 0 ? (
            <PhotoGallery images={listing.images} alt={listing.title} countLabel={dict.listing.photos} />
          ) : (
            <PhotoPlaceholder
              type={listing.type}
              size="lg"
              label={dict.listing.noPhotos}
              className="aspect-[16/7] rounded-xl"
            />
          )}

          <header className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-pill bg-brand-100 px-2.5 py-0.5 text-xs font-semibold text-brand-800">
                <TypeIcon className="size-3.5" aria-hidden />
                {dict.types[listing.type]}
              </span>
              <AgeBadge age={age} />
              {listing.status !== 'active' && (
                <span className="rounded-pill bg-surface-muted px-2.5 py-0.5 text-xs font-semibold text-ink-soft">
                  {dict.status[listing.status]}
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl font-bold leading-snug text-ink sm:text-3xl">{listing.title}</h1>
            {area && (
              <p className="flex flex-wrap items-center gap-1.5 text-ink-soft">
                <MapPin className="size-4 text-brand-500" aria-hidden />
                {listing.locationPrecision === 'area' ? t(dict.listing.approxShort, { area }) : area}
                {listing.address && <span className="text-ink-muted">· {listing.address}</span>}
              </p>
            )}
          </header>

          <dl className="card grid grid-cols-2 gap-4 p-5 sm:grid-cols-3">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-ink-muted">{label}</dt>
                <dd className="font-semibold text-ink">{value}</dd>
              </div>
            ))}
          </dl>

          {listing.description && (
            <section>
              <h2 className="mb-2 font-display text-lg font-bold">{dict.listing.description}</h2>
              <p className="whitespace-pre-line text-ink-soft">{listing.description}</p>
            </section>
          )}

          {listing.amenities.length > 0 && (
            <section>
              <h2 className="mb-3 font-display text-lg font-bold">{dict.listing.amenities}</h2>
              <ul className="flex flex-wrap gap-2">
                {listing.amenities.map((a) => (
                  <li
                    key={a}
                    className="inline-flex items-center gap-1 rounded-pill border border-line bg-surface px-3 py-1 text-sm text-ink-soft"
                  >
                    <Check className="size-3.5 text-brand-500" aria-hidden />
                    {dict.amenities[a] ?? a}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-[calc(var(--header-height)_+_1.5rem)] lg:self-start">
          {listing.location && mapLinks && (
            <section className="card overflow-hidden" aria-label={dict.listing.location}>
              <MiniMapLazy
                location={listing.location}
                precision={listing.locationPrecision}
                areaId={listing.area?.id ?? null}
              />
              <div className="flex flex-col gap-2 p-4">
                <p className="text-xs text-ink-muted">
                  {listing.locationPrecision === 'exact'
                    ? dict.listing.exactLocation
                    : t(dict.listing.approxLocation, { area: area || 'Dhaka' })}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
                  <a href={mapLinks.google} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-700 hover:underline">
                    <ExternalLink className="size-3.5" aria-hidden />
                    {dict.listing.openInGoogleMaps}
                  </a>
                  <a href={mapLinks.osm} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ink-soft hover:text-brand-700 hover:underline">
                    OpenStreetMap
                  </a>
                </div>
              </div>
            </section>
          )}

          <div className="card flex flex-col gap-4 p-5">
            <p className="text-3xl font-bold text-brand-700">
              {formatRent(listing.rent, locale)}
              <span className="text-sm font-medium text-ink-muted">{dict.listing.perMonth}</span>
            </p>
            <div className="border-t border-line pt-4">
              <p className="text-xs text-ink-muted">{dict.listing.contact}</p>
              {listing.contactName && <p className="font-semibold text-ink">{listing.contactName}</p>}
            </div>
            {listing.contactPhone ? (
              <a href={`tel:${listing.contactPhone}`} className={buttonClass('primary', 'lg', 'w-full')}>
                <Phone className="size-4" aria-hidden />
                {dict.listing.call} {listing.contactPhone}
              </a>
            ) : (
              <p className="text-sm text-ink-muted">{dict.listing.noPhone}</p>
            )}
          </div>

          <div className="flex gap-3 rounded-lg border border-age-stale-bg bg-age-stale-bg/50 p-4 text-sm">
            <ShieldAlert className="size-5 shrink-0 text-warning" aria-hidden />
            <div>
              <p className="font-semibold text-ink">{dict.listing.safetyTitle}</p>
              <p className="text-ink-soft">{dict.listing.safetyText}</p>
            </div>
          </div>
        </aside>
      </div>
    </article>
  );
}
