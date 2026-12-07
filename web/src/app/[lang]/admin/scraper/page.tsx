import { Play, Trash2 } from 'lucide-react';
import { Suspense } from 'react';
import { buttonClass } from '@/components/ui/button';
import { ConfirmButton } from '@/components/ui/confirm-button';
import type { Locale } from '@/i18n/config';
import { getDictionary, type Dictionary } from '@/i18n/dictionaries';
import { formatDate, formatNumber } from '@/i18n/format';
import { resolveLocale } from '@/i18n/locale';
import { apiAuthed } from '@/lib/api/server';
import type { ScrapeSource } from '@/lib/api/types';
import { deleteSourceAction, runSourceAction, toggleSourceAction } from '../actions';
import { ImportTextForm, NewSourceForm } from './forms';
import { TableSkeleton } from '@/components/skeletons';

export default async function AdminScraperPage({ params }: PageProps<'/[lang]/admin/scraper'>) {
  const locale = await resolveLocale(params);
  const dict = await getDictionary(locale);
  return (
    <div className="flex flex-col gap-6">
      <section className="card p-5">
        <h2 className="font-display text-lg font-bold">{dict.admin.importTitle}</h2>
        <p className="mb-4 mt-1 text-sm text-ink-muted">{dict.admin.importHint}</p>
        <ImportTextForm labels={dict.admin} />
      </section>

      <Suspense fallback={<TableSkeleton rows={3} thumb={false} />}>
        <Sources locale={locale} dict={dict} />
      </Suspense>
    </div>
  );
}

async function Sources({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const [sources, adapters] = await Promise.all([
    apiAuthed<ScrapeSource[]>('/admin/scraper/sources'),
    apiAuthed<string[]>('/admin/scraper/adapters'),
  ]);

  return (
    <>
      <section className="card p-5">
        <h2 className="mb-4 font-display text-lg font-bold">{dict.admin.sources}</h2>
        {sources.length === 0 ? (
          <p className="text-sm text-ink-muted">{dict.admin.empty}</p>
        ) : (
          <ul className="divide-y divide-line">
            {sources.map((s) => (
              <li key={s.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">
                    {s.name} <span className="text-xs font-normal text-ink-muted">({s.adapter})</span>
                  </p>
                  <p className="truncate text-xs text-ink-muted">{s.baseUrl}</p>
                  <p className="text-xs text-ink-muted">
                    {dict.admin.lastRun}: {s.lastRunAt ? formatDate(s.lastRunAt, locale) : dict.admin.never}
                    {s.lastRunStatus && ` · ${s.lastRunStatus}`}
                    {s.lastRunStats && ` · +${s.lastRunStats.created}/${s.lastRunStats.fetched}`}
                    {s.lastError && <span className="text-danger"> · {s.lastError}</span>}
                  </p>
                  <p className="text-xs">
                    <a href={`/${locale}/admin/listings?status=pending&source=${s.id}`} className="font-medium text-brand-700 hover:underline">
                      {dict.admin.listingsFromSource}: {formatNumber(s.listings.total, locale)} ({dict.status.active} {formatNumber(s.listings.active, locale)} · {dict.status.pending} {formatNumber(s.listings.pending, locale)})
                    </a>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <form action={toggleSourceAction.bind(null, s.id, { enabled: !s.enabled })}>
                    <button type="submit" className={buttonClass(s.enabled ? 'primary' : 'secondary', 'sm')}>
                      {dict.admin.enabled}: {s.enabled ? dict.common.yes : dict.common.no}
                    </button>
                  </form>
                  <form action={toggleSourceAction.bind(null, s.id, { autoPublish: !s.autoPublish })}>
                    <button type="submit" className={buttonClass('ghost', 'sm')}>
                      {dict.admin.autoPublish}: {s.autoPublish ? dict.common.yes : dict.common.no}
                    </button>
                  </form>
                  <form action={runSourceAction.bind(null, s.id)}>
                    <button type="submit" className={buttonClass('secondary', 'sm')}>
                      <Play className="size-3.5" aria-hidden />
                      {dict.admin.runNow}
                    </button>
                  </form>
                  <form action={deleteSourceAction.bind(null, s.id)}>
                    <ConfirmButton message={dict.dashboard.confirmDelete} className={buttonClass('danger', 'sm')}>
                      <Trash2 className="size-3.5" aria-label={dict.admin.remove} />
                    </ConfirmButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-5">
        <h2 className="mb-4 font-display text-lg font-bold">{dict.admin.addSource}</h2>
        <NewSourceForm labels={dict.admin} adapters={adapters} />
      </section>
    </>
  );
}
