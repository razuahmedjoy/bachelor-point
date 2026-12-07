import Link from 'next/link';
import { Suspense } from 'react';
import { AgeBadge } from '@/components/listings/age-badge';
import { areaName } from '@/components/listings/listing-card';
import { buttonClass } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { pageParam, Pagination } from '@/components/ui/pagination';
import type { Locale } from '@/i18n/config';
import { getDictionary, type Dictionary } from '@/i18n/dictionaries';
import { ageLabel, formatRent } from '@/i18n/format';
import { resolveLocale } from '@/i18n/locale';
import { getAreas } from '@/lib/api/public';
import { apiAuthed } from '@/lib/api/server';
import type { AdminListing, ListingOrigin, ListingStatus, Paginated, ScrapeSource } from '@/lib/api/types';
import { deleteListingAdminAction, moderateListingAction, setListingAreaAction } from '../actions';
import { requestNow } from '@/lib/now';
import { TableSkeleton } from '@/components/skeletons';

const STATUSES: ListingStatus[] = ['pending', 'active', 'rejected', 'rented', 'expired'];
const ORIGINS: ListingOrigin[] = ['user', 'scraped', 'admin'];

type Props = PageProps<'/[lang]/admin/listings'>;

export default async function AdminListingsPage({ params, searchParams }: Props) {
  const locale = await resolveLocale(params);
  const dict = await getDictionary(locale);
  return (
    <Suspense fallback={<TableSkeleton rows={8} />}>
      <Queue locale={locale} dict={dict} searchParams={searchParams} />
    </Suspense>
  );
}

async function Queue({ locale, dict, searchParams }: { locale: Locale; dict: Dictionary; searchParams: Props['searchParams'] }) {
  const raw = await searchParams;
  const status = STATUSES.includes(raw.status as ListingStatus) ? (raw.status as ListingStatus) : 'pending';
  const origin = ORIGINS.includes(raw.origin as ListingOrigin) ? (raw.origin as ListingOrigin) : undefined;
  const page = pageParam(raw.page);
  const source = typeof raw.source === 'string' && raw.source ? raw.source : undefined;
  const [result, areas, sources] = await Promise.all([
    apiAuthed<Paginated<AdminListing>>('/admin/listings', { query: { status, origin, source, page, pageSize: 20 } }),
    getAreas(),
    apiAuthed<ScrapeSource[]>('/admin/scraper/sources'),
  ]);
  const now = requestNow();
  const base = `/${locale}/admin/listings`;
  const qs = (s: ListingStatus, o?: ListingOrigin, src?: string) =>
    `${base}?status=${s}${o ? `&origin=${o}` : ''}${src ? `&source=${src}` : ''}`;
  const a = dict.admin;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Link key={s} href={qs(s, origin)} className={buttonClass(s === status ? 'primary' : 'secondary', 'sm')}>
            {dict.status[s]}
          </Link>
        ))}
        <span className="mx-1 w-px bg-line" />
        <Link href={qs(status)} className={buttonClass(!origin ? 'primary' : 'ghost', 'sm')}>{dict.admin.allOrigins}</Link>
        {ORIGINS.map((o) => (
          <Link key={o} href={qs(status, o)} className={buttonClass(o === origin ? 'primary' : 'ghost', 'sm')}>
            {o}
          </Link>
        ))}
        <form action={base} className="ml-auto flex items-center gap-1">
          <input type="hidden" name="status" value={status} />
          <Select
            name="source"
            defaultValue={source ?? ''}
            aria-label={a.source}
            size="sm"
            align="end"
            className="w-56"
            autoSubmit
            options={[
              { value: '', label: a.allSources },
              ...sources.map((src) => ({ value: src.id, label: src.name, hint: String(src.listings.total) })),
              { value: 'manual', label: a.manualImports },
            ]}
          />
          <button type="submit" className={buttonClass('ghost', 'sm')}>{a.filter}</button>
        </form>
      </div>

      {result.items.length === 0 ? (
        <p className="card p-10 text-center text-ink-muted">{dict.admin.empty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {result.items.map((l) => (
            <li key={l.id} className="card flex flex-col gap-3 p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-bold text-brand-700">{formatRent(l.rent, locale)}</span>
                <span className="rounded-pill bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-800">{dict.types[l.type]}</span>
                <SourceChip listing={l} labels={a} />
                <AgeBadge age={ageLabel(l.postedAt, now, locale, dict.age)} />
                <span className="text-ink-muted">
                  {l.area ? areaName(l.area, locale) : <span className="font-semibold text-warning">{dict.admin.noArea}</span>}
                </span>
              </div>
              <Link href={`/${locale}/listings/${l.id}`} className="font-semibold text-ink hover:text-brand-700">
                {l.title}
              </Link>
              {l.description && <p className="line-clamp-3 whitespace-pre-line text-sm text-ink-soft">{l.description}</p>}
              <p className="text-xs text-ink-muted">
                {l.contactPhone ?? '—'}
                {l.sourceUrl && (
                  <>
                    {' · '}
                    <a href={l.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-brand-700 hover:underline">
                      {a.viewOriginal}
                    </a>
                  </>
                )}
              </p>

              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                {l.status !== 'active' && (
                  <form action={moderateListingAction.bind(null, l.id, 'active')}>
                    <button type="submit" className={buttonClass('primary', 'sm')} disabled={!l.location && !l.area}>
                      {dict.admin.approve}
                    </button>
                  </form>
                )}
                {l.status !== 'rejected' && (
                  <form action={moderateListingAction.bind(null, l.id, 'rejected')}>
                    <button type="submit" className={buttonClass('secondary', 'sm')}>{dict.admin.reject}</button>
                  </form>
                )}
                <form action={setListingAreaAction.bind(null, l.id)} className="flex items-center gap-1">
                  <Select
                    name="areaId"
                    defaultValue={l.area ? String(l.area.id) : ''}
                    aria-label={dict.admin.setArea}
                    size="sm"
                    className="w-48"
                    options={[
                      { value: '', label: dict.admin.setArea },
                      ...areas.map((ar) => ({ value: String(ar.id), label: areaName(ar, locale) })),
                    ]}
                  />
                  <button type="submit" className={buttonClass('ghost', 'sm')}>{dict.admin.save}</button>
                </form>
                <form action={deleteListingAdminAction.bind(null, l.id)} className="ml-auto">
                  <ConfirmButton message={dict.dashboard.confirmDelete} className={buttonClass('danger', 'sm')}>
                    {dict.admin.remove}
                  </ConfirmButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        total={result.total}
        pageSize={result.pageSize}
        hrefFor={(p) => `${qs(status, origin, source)}${p > 1 ? `&page=${p}` : ''}`}
        locale={locale}
        labels={dict.pagination}
      />
    </div>
  );
}

/** Admin-only: where the listing came from. */
function SourceChip({ listing, labels }: { listing: AdminListing; labels: Dictionary['admin'] }) {
  if (listing.origin !== 'scraped') {
    return <span className="rounded-pill bg-surface-muted px-2 py-0.5 text-xs text-ink-soft">{listing.origin === 'admin' ? labels.byAdmin : labels.byUser}</span>;
  }
  // Pasted by an admin with no link to the original: nothing more to say.
  if (!listing.sourceId && !listing.sourceHost) {
    return <span className="rounded-pill bg-info/10 px-2 py-0.5 text-xs font-medium text-info">{labels.manualImports}</span>;
  }
  const where = listing.sourceName ?? listing.sourceHost;
  return (
    <span className="rounded-pill bg-info/10 px-2 py-0.5 text-xs font-medium text-info" title={listing.sourceUrl ?? undefined}>
      {listing.sourceId ? labels.fromBot : labels.imported}: {where}
      {listing.sourceName && listing.sourceHost ? ` (${listing.sourceHost})` : ''}
    </span>
  );
}
