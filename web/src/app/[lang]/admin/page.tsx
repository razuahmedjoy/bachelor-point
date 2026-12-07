import Link from 'next/link';
import { Suspense } from 'react';
import type { Locale } from '@/i18n/config';
import { getDictionary, type Dictionary } from '@/i18n/dictionaries';
import { formatNumber } from '@/i18n/format';
import { resolveLocale } from '@/i18n/locale';
import { apiAuthed } from '@/lib/api/server';
import type { AdminStats } from '@/lib/api/types';
import { StatsSkeleton } from '@/components/skeletons';

export default async function AdminOverview({ params }: PageProps<'/[lang]/admin'>) {
  const locale = await resolveLocale(params);
  const dict = await getDictionary(locale);
  return (
    <Suspense fallback={<StatsSkeleton />}>
      <Stats locale={locale} dict={dict} />
    </Suspense>
  );
}

async function Stats({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const stats = await apiAuthed<AdminStats>('/admin/stats');
  const tiles = [
    { label: dict.admin.statPending, value: stats.listingsByStatus.pending ?? 0, accent: true },
    { label: dict.admin.statActive, value: stats.listingsByStatus.active ?? 0 },
    { label: dict.admin.statNew, value: stats.newListingsLast7Days },
    { label: dict.admin.statScraped, value: stats.listingsByOrigin.scraped ?? 0 },
    { label: dict.admin.statUsers, value: stats.users },
  ];
  return (
    <div className="flex flex-col gap-6">
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {tiles.map((tile) => (
        <div key={tile.label} className={tile.accent ? 'card border-brand-300 bg-brand-50 p-5' : 'card p-5'}>
          <p className="text-sm text-ink-muted">{tile.label}</p>
          <p className="mt-1 text-3xl font-bold text-ink">{formatNumber(tile.value, locale)}</p>
        </div>
      ))}
    </div>

    <section className="card overflow-x-auto">
      <h2 className="px-5 pt-4 font-display text-lg font-bold">{dict.admin.bySourceTitle}</h2>
      <p className="px-5 pb-3 text-sm text-ink-muted">{dict.admin.bySourceHint}</p>
      {stats.bySource.length === 0 ? (
        <p className="px-5 pb-5 text-sm text-ink-muted">{dict.admin.empty}</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="border-y border-line bg-surface-muted/60 text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th className="px-5 py-2">{dict.admin.source}</th>
              <th className="px-5 py-2 text-right">{dict.admin.total}</th>
              <th className="px-5 py-2 text-right">{dict.status.active}</th>
              <th className="px-5 py-2 text-right">{dict.status.pending}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {stats.bySource.map((s) => (
              <tr key={`${s.sourceId}-${s.name}`}>
                <td className="px-5 py-2">
                  <Link
                    href={`/${locale}/admin/listings?status=pending&source=${s.sourceId ?? 'manual'}`}
                    className="font-medium text-ink hover:text-brand-700"
                  >
                    {s.name}
                  </Link>
                  <span className="ml-2 text-xs text-ink-muted">{s.sourceId ? dict.admin.fromBot : dict.admin.imported}</span>
                </td>
                <td className="px-5 py-2 text-right font-semibold">{formatNumber(s.total, locale)}</td>
                <td className="px-5 py-2 text-right">{formatNumber(s.active, locale)}</td>
                <td className="px-5 py-2 text-right">{formatNumber(s.pending, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
    </div>
  );
}
