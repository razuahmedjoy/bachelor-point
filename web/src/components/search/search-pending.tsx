'use client';

import { useRouter } from 'next/navigation';
import { createContext, use, useTransition, type ReactNode } from 'react';
import { ListingListSkeleton } from '@/components/skeletons';

interface SearchPending {
  pending: boolean;
  navigate: (url: string) => void;
}

const SearchPendingContext = createContext<SearchPending | null>(null);

/**
 * Search navigations (filters, sort, "search this area") run in a transition so
 * the filters and map stay put; this shares that pending state so the results
 * list can show a skeleton instead of stale cards while new ones load.
 */
export function SearchPendingProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const navigate = (url: string) => startTransition(() => router.push(url, { scroll: false }));
  return <SearchPendingContext value={{ pending, navigate }}>{children}</SearchPendingContext>;
}

export function useSearchPending(): SearchPending {
  const ctx = use(SearchPendingContext);
  if (!ctx) throw new Error('useSearchPending must be used inside <SearchPendingProvider>');
  return ctx;
}

/** The results list, swapped for a skeleton while a search navigation is pending. */
export function PendingResults({ children }: { children: ReactNode }) {
  const { pending } = useSearchPending();
  return pending ? <ListingListSkeleton count={5} /> : children;
}
