import clsx from 'clsx';
import { CheckCircle2, ExternalLink, Plus, Trash2 } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AccountNav } from '@/components/account/account-nav';
import { AgeBadge } from '@/components/listings/age-badge';
import { areaName } from '@/components/listings/listing-card';
import { PhotoPlaceholder } from '@/components/listings/photo-placeholder';
import { TYPE_ICONS } from '@/components/listings/type-icon';
import { buttonClass } from '@/components/ui/button';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { pageParam, Pagination } from '@/components/ui/pagination';
import type { Locale } from '@/i18n/config';
import { getDictionary, type Dictionary } from '@/i18n/dictionaries';
import { ageLabel, formatRent, t } from '@/i18n/format';
import { resolveLocale } from '@/i18n/locale';
import { apiAuthed } from '@/lib/api/server';
import type { ListingCard as Card, ListingStatus, Paginated } from '@/lib/api/types';
import { requestNow } from '@/lib/now';
import { deleteListingAction, setListingStatusAction } from './actions';
import { TableSkeleton } from '@/components/skeletons';

export async function generateMetadata({ params }: PageProps<'/[lang]/dashboard'>): Promise<Metadata> {
  const dict = await getDictionary(await resolveLocale(params));
  return { title: dict.dashboard.title, robots: { index: false } };
}

export default async function DashboardPage({ params, searchParams }: PageProps<'/[lang]/dashboard'>) {
  const locale = await resolveLocale(params);
  const dict = await getDictionary(locale);
  return (
    <div className="container-page max-w-5xl py-8 sm:py-12">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold text-ink">{dict.account.title}</h1>
        <Link href={`/${locale}/listings/new`} className={buttonClass('primary', 'md')}>
          <Plus className="size-4" aria-hidden />
          {dict.nav.post}
        </Link>
      </div>
      <AccountNav locale={locale} active="listings" labels={{ listings: dict.account.tabListings, profile: dict.account.tabProfile }} />
      <Suspense fallback={<div className="mt-6"><TableSkeleton /></div>}>
        <MyListings locale={locale} dict={dict} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const statusClass: Record<ListingStatus, string> = {
  active: 'bg-age-fresh-bg text-age-fresh',
  pending: 'bg-age-stale-bg text-age-stale',
  rented: 'bg-info/10 text-info',
  rejected: 'bg-red-50 text-danger',
  expired: 'bg-surface-muted text-ink-muted',
};

async function MyListings({
  locale,
  dict,
  searchParams,
}: {
  locale: Locale;
  dict: Dictionary;
  searchParams: PageProps<'/[lang]/dashboard'>['searchParams'];
}) {
  const { posted, page: rawPage } = await searchParams;
  const page = pageParam(rawPage);
  const result = await apiAuthed<Paginated<Card>>('/listings/mine', { query: { page, pageSize: 20 } });
  const listings = result.items;
  const now = requestNow();
  const d = dict.dashboard;

  return (
    <div className="mt-6 flex flex-col gap-4">
      {posted && (
        <p className="flex items-center gap-2 rounded-lg bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800">
          <CheckCircle2 className="size-4" aria-hidden />
          {posted === 'active' ? dict.form.liveNotice : dict.form.pendingNotice}
        </p>
      )}

      {result.total === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-10 text-center text-ink-muted">
          <p>{d.empty}</p>
          <Link href={`/${locale}/listings/new`} className={buttonClass('primary', 'sm')}>
            {dict.nav.post}
          </Link>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="border-b border-line bg-surface-muted/60 text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-3 py-2.5 font-semibold">{d.colListing}</th>
                <th className="px-3 py-2.5 font-semibold">{d.colType}</th>
                <th className="px-3 py-2.5 text-right font-semibold">{d.colRent}</th>
                <th className="px-3 py-2.5 font-semibold">{d.colStatus}</th>
                <th className="px-3 py-2.5 font-semibold">{d.colPosted}</th>
                <th className="px-3 py-2.5 text-right font-semibold">
                  <span className="sr-only">{d.colActions}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {listings.map((l) => {
                const Icon = TYPE_ICONS[l.type];
                const area = areaName(l.area, locale);
                return (
                  <tr key={l.id} className="align-middle hover:bg-brand-50/40">
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-16 shrink-0 overflow-hidden rounded-md">
                          {l.thumbnail ? (
                            // eslint-disable-next-line @next/next/no-img-element -- already a sized thumbnail
                            <img src={l.thumbnail} alt="" loading="lazy" className="size-full object-cover" />
                          ) : (
                            <PhotoPlaceholder type={l.type} size="xs" className="size-full" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link href={`/${locale}/listings/${l.id}`} className="line-clamp-1 font-semibold text-ink hover:text-brand-700">
                            {l.title}
                          </Link>
                          <p className="line-clamp-1 text-xs text-ink-muted">
                            {area && (l.locationPrecision === 'area' ? t(dict.listing.approxShort, { area }) : area)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-1 whitespace-nowrap text-ink-soft">
                        <Icon className="size-4 text-brand-600" aria-hidden />
                        {dict.types[l.type]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-brand-700">{formatRent(l.rent, locale)}</td>
                    <td className="px-3 py-2">
                      <span className={clsx('whitespace-nowrap rounded-pill px-2 py-0.5 text-xs font-semibold', statusClass[l.status])}>
                        {dict.status[l.status]}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <AgeBadge age={ageLabel(l.postedAt, now, locale, dict.age)} className="whitespace-nowrap" />
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-end gap-1">
                        {l.status === 'active' && (
                          <form action={setListingStatusAction.bind(null, l.id, 'rented')}>
                            <button type="submit" className={buttonClass('secondary', 'sm', 'h-7 px-2 text-xs')}>
                              {d.markRented}
                            </button>
                          </form>
                        )}
                        {l.status === 'rented' && (
                          <form action={setListingStatusAction.bind(null, l.id, 'active')}>
                            <button type="submit" className={buttonClass('secondary', 'sm', 'h-7 px-2 text-xs')}>
                              {d.reopen}
                            </button>
                          </form>
                        )}
                        <Link
                          href={`/${locale}/listings/${l.id}`}
                          className={buttonClass('ghost', 'sm', 'h-7 px-2')}
                          title={dict.listing.details}
                          aria-label={dict.listing.details}
                        >
                          <ExternalLink className="size-3.5" />
                        </Link>
                        <form action={deleteListingAction.bind(null, l.id)}>
                          <ConfirmButton message={d.confirmDelete} className={buttonClass('ghost', 'sm', 'h-7 px-2 text-danger hover:bg-red-50 hover:text-danger')}>
                            <Trash2 className="size-3.5" aria-label={d.delete} />
                          </ConfirmButton>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {listings.length === 0 && <p className="p-8 text-center text-sm text-ink-muted">{dict.admin.empty}</p>}
        </div>
      )}
      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        total={result.total}
        pageSize={result.pageSize}
        hrefFor={(p) => `/${locale}/dashboard${p > 1 ? `?page=${p}` : ''}`}
        locale={locale}
        labels={dict.pagination}
      />
    </div>
  );
}
