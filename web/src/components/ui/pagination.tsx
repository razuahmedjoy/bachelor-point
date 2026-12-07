import clsx from 'clsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { Locale } from '@/i18n/config';
import { formatNumber, t } from '@/i18n/format';

export interface PaginationLabels {
  previous: string;
  next: string;
  /** "Showing {from}–{to} of {total}" */
  showing: string;
}

/** 1 … 4 5 [6] 7 8 … 20: always the first and last page, two on each side of the current one. */
function pageList(page: number, totalPages: number): Array<number | 'gap'> {
  const pages = new Set([1, totalPages, page - 2, page - 1, page, page + 1, page + 2]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out: Array<number | 'gap'> = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(p - sorted[i - 1] === 2 ? p - 1 : 'gap');
    out.push(p);
  });
  return out;
}

/**
 * Numbered pagination as plain links (works without JavaScript, keeps the
 * other query parameters via `hrefFor`). Renders nothing for a single page,
 * except the "showing" line.
 */
export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  hrefFor,
  locale,
  labels,
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  hrefFor: (page: number) => string;
  locale: Locale;
  labels: PaginationLabels;
}) {
  if (total === 0) return null;
  const from = Math.min(total, (page - 1) * pageSize + 1);
  const to = Math.min(total, page * pageSize);
  const n = (v: number) => formatNumber(v, locale);
  const item = 'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm font-medium';

  return (
    <nav className="flex flex-col items-center justify-between gap-3 sm:flex-row" aria-label="Pagination">
      <p className="text-sm text-ink-muted">{t(labels.showing, { from: n(from), to: n(to), total: n(total) })}</p>
      {totalPages > 1 && (
        <ul className="flex items-center gap-1">
          <li>
            {page > 1 ? (
              <Link href={hrefFor(page - 1)} className={clsx(item, 'gap-1 text-ink-soft hover:bg-brand-50 hover:text-brand-700')} rel="prev">
                <ChevronLeft className="size-4" aria-hidden />
                <span className="hidden sm:inline">{labels.previous}</span>
              </Link>
            ) : (
              <span className={clsx(item, 'gap-1 text-ink-muted/50')} aria-disabled>
                <ChevronLeft className="size-4" aria-hidden />
                <span className="hidden sm:inline">{labels.previous}</span>
              </span>
            )}
          </li>
          {pageList(page, totalPages).map((p, i) =>
            p === 'gap' ? (
              <li key={`gap-${i}`} className="px-1 text-ink-muted" aria-hidden>
                …
              </li>
            ) : (
              <li key={p}>
                <Link
                  href={hrefFor(p)}
                  aria-current={p === page ? 'page' : undefined}
                  className={clsx(
                    item,
                    p === page ? 'bg-brand-600 text-on-brand' : 'text-ink-soft hover:bg-brand-50 hover:text-brand-700',
                  )}
                >
                  {n(p)}
                </Link>
              </li>
            ),
          )}
          <li>
            {page < totalPages ? (
              <Link href={hrefFor(page + 1)} className={clsx(item, 'gap-1 text-ink-soft hover:bg-brand-50 hover:text-brand-700')} rel="next">
                <span className="hidden sm:inline">{labels.next}</span>
                <ChevronRight className="size-4" aria-hidden />
              </Link>
            ) : (
              <span className={clsx(item, 'gap-1 text-ink-muted/50')} aria-disabled>
                <span className="hidden sm:inline">{labels.next}</span>
                <ChevronRight className="size-4" aria-hidden />
              </span>
            )}
          </li>
        </ul>
      )}
    </nav>
  );
}

/** Reads ?page= (1 when missing or invalid). */
export function pageParam(raw: string | string[] | undefined): number {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, 10_000) : 1;
}
