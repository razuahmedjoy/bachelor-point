import clsx from 'clsx';
import type { ReactNode } from 'react';

/**
 * Loading skeletons. Each one mirrors the layout of the content it stands in
 * for, so the page doesn't jump when the data arrives. Plain server-safe
 * components: usable from loading.tsx, Suspense fallbacks and client code.
 */

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx('skeleton', className)} />;
}

/** Announces "loading" to screen readers; the shapes inside are decorative. */
export function Busy({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">Loading · লোড হচ্ছে</span>
      {children}
    </div>
  );
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Matches ListingCard: square photo on the left, price, title, meta. */
export function ListingCardSkeleton() {
  return (
    <div className="card flex gap-3 p-3">
      <Skeleton className="size-24 shrink-0 rounded-md sm:size-28" />
      <div className="flex min-w-0 flex-1 flex-col gap-2 py-1">
        <div className="flex items-start justify-between gap-2">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-5 w-16 rounded-pill" />
        </div>
        <Skeleton className="h-3.5 w-11/12" />
        <Skeleton className="h-3.5 w-2/3" />
        <div className="mt-auto flex gap-3">
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
    </div>
  );
}

export function ListingListSkeleton({ count = 6, grid = false }: { count?: number; grid?: boolean }) {
  return (
    <Busy className={grid ? 'grid gap-3 md:grid-cols-2' : 'flex flex-col gap-3'}>
      {range(count).map((i) => (
        <ListingCardSkeleton key={i} />
      ))}
    </Busy>
  );
}

/** The search page: heading, filter row, results; the map pane on desktop. */
export function SearchPageSkeleton() {
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="flex flex-col gap-4 p-4 sm:p-6">
        <Skeleton className="h-7 w-56" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-10 min-w-56 flex-1 rounded-md sm:max-w-xs" />
          <Skeleton className="h-10 w-32 rounded-md" />
          <Skeleton className="h-10 w-24 rounded-md" />
        </div>
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-32 rounded-md" />
        </div>
        <ListingListSkeleton />
      </div>
      <div className="hidden h-[calc(100dvh_-_var(--header-height))] lg:sticky lg:top-(--header-height) lg:block">
        <Skeleton className="size-full rounded-none" />
      </div>
    </div>
  );
}

/** The listing page: gallery, text, and the map + price cards on the right. */
export function ListingDetailSkeleton() {
  return (
    <Busy className="container-page py-6 sm:py-8">
      <Skeleton className="mb-4 h-4 w-48" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-5">
          <Skeleton className="aspect-[16/9] w-full rounded-xl" />
          <div className="flex gap-2">
            <Skeleton className="h-6 w-20 rounded-pill" />
            <Skeleton className="h-6 w-28 rounded-pill" />
          </div>
          <Skeleton className="h-8 w-4/5" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {range(6).map((i) => (
              <Skeleton key={i} className="h-14 rounded-lg" />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-56 rounded-xl" />
          <div className="card flex flex-col gap-3 p-5">
            <Skeleton className="h-8 w-36" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-2 h-11 w-full rounded-md" />
          </div>
        </div>
      </div>
    </Busy>
  );
}

/** A table-like list: header row, then rows with a thumbnail and a few cells. */
export function TableSkeleton({ rows = 6, thumb = true }: { rows?: number; thumb?: boolean }) {
  return (
    <Busy className="card overflow-hidden">
      <div className="flex gap-4 border-b border-line bg-surface-muted/50 px-4 py-3">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="ml-auto h-3 w-16" />
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-12" />
      </div>
      {range(rows).map((i) => (
        <div key={i} className="flex items-center gap-4 border-b border-line px-4 py-3 last:border-0">
          {thumb && <Skeleton className="size-10 shrink-0 rounded-md" />}
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-3/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-5 w-16 rounded-pill" />
          <Skeleton className="h-7 w-14 rounded-md" />
        </div>
      ))}
    </Busy>
  );
}

/** A row of stat tiles plus a table, for admin overviews. */
export function StatsSkeleton({ tiles = 4 }: { tiles?: number }) {
  return (
    <Busy className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {range(tiles).map((i) => (
          <div key={i} className="card flex flex-col gap-2 p-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-14" />
          </div>
        ))}
      </div>
      <TableSkeleton rows={4} thumb={false} />
    </Busy>
  );
}

/** A form card: label + field pairs and a button. */
export function FormSkeleton({ fields = 6, columns = 2 }: { fields?: number; columns?: 1 | 2 }) {
  return (
    <Busy className="card flex flex-col gap-5 p-5 sm:p-6">
      <div className={clsx('grid gap-4', columns === 2 && 'sm:grid-cols-2')}>
        {range(fields).map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
        ))}
      </div>
      <Skeleton className="h-10 w-32 rounded-md" />
    </Busy>
  );
}

/** Page title + whatever body skeleton is passed in. */
export function PageSkeleton({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return (
    <div className={clsx('container-page py-8', narrow && 'max-w-3xl')}>
      <Skeleton className="mb-2 h-8 w-56" />
      <Skeleton className="mb-6 h-4 w-80 max-w-full" />
      {children}
    </div>
  );
}
