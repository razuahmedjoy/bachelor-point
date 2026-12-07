'use client';

import { ArrowDownUp, LayoutGrid, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { TYPE_ICONS } from '@/components/listings/type-icon';
import { buttonClass } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import type { Locale } from '@/i18n/config';
import type { AreaSummary, GenderPreference, ListingSort, ListingType, TenantType } from '@/lib/api/types';
import { GENDERS, LISTING_TYPES, SORTS, TENANTS } from '@/lib/api/types';
import { filtersToQuery, hasActiveFilters, type ListingFilters } from '@/lib/search-params';
import { AreaCombobox } from './area-combobox';
import { useSearchPending } from './search-pending';

export interface FiltersLabels {
  area: string;
  anyArea: string;
  areaPlaceholder: string;
  areaNoMatch: string;
  clearArea: string;
  type: string;
  anyType: string;
  gender: string;
  anyGender: string;
  tenant: string;
  anyTenant: string;
  minRent: string;
  maxRent: string;
  sort: string;
  freshOnly: string;
  filters: string;
  clear: string;
  types: Record<ListingType, string>;
  genders: Record<GenderPreference, string>;
  tenants: Record<TenantType, string>;
  sorts: Record<ListingSort, string>;
}

/** Filters live in the URL: every change is a navigation, so results are shareable and indexable. */
export function FiltersBar({
  locale,
  filters,
  areas,
  labels,
}: {
  locale: Locale;
  filters: ListingFilters;
  areas: AreaSummary[];
  labels: FiltersLabels;
}) {
  const { pending, navigate } = useSearchPending();
  const [open, setOpen] = useState(false);

  function update(changes: Partial<ListingFilters>) {
    const next = { ...filters, ...changes, cursor: undefined };
    // A new area replaces a map-drawn search box.
    if ('area' in changes) next.bbox = undefined;
    navigate(`/${locale}/search${filtersToQuery(next)}`);
  }

  const selectedArea = areas.find((a) => a.slug === filters.area) ?? null;

  return (
    <div aria-busy={pending}>
      <div className="flex flex-wrap items-center gap-2">
        <AreaCombobox
          areas={areas}
          value={selectedArea}
          onChange={(area) => {
            if ((area?.slug ?? undefined) !== filters.area) update({ area: area?.slug });
          }}
          locale={locale}
          labels={{ placeholder: labels.areaPlaceholder, noMatch: labels.areaNoMatch, clear: labels.clearArea }}
          className="min-w-48 flex-1 sm:max-w-xs"
          inputClassName="h-10 py-0 text-sm"
        />

        <Select
          aria-label={labels.type}
          icon={<LayoutGrid />}
          value={filters.type ?? ''}
          onChange={(v) => update({ type: (v || undefined) as ListingType | undefined })}
          options={[
            { value: '', label: labels.anyType, icon: <LayoutGrid /> },
            ...LISTING_TYPES.map((type) => {
              const Icon = TYPE_ICONS[type];
              return { value: type, label: labels.types[type], icon: <Icon /> };
            }),
          ]}
        />

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={buttonClass('secondary', 'md', 'h-10')}
          aria-expanded={open}
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          {labels.filters}
        </button>
      </div>

      {open && (
        <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-line bg-surface p-3 sm:grid-cols-4">
          <div className="text-sm">
            <span className="label">{labels.gender}</span>
            <Select
              aria-label={labels.gender}
              value={filters.gender ?? ''}
              onChange={(v) => update({ gender: (v || undefined) as GenderPreference | undefined })}
              options={[
                { value: '', label: labels.anyGender },
                ...GENDERS.filter((g) => g !== 'any').map((g) => ({ value: g, label: labels.genders[g] })),
              ]}
            />
          </div>
          <div className="text-sm">
            <span className="label">{labels.tenant}</span>
            <Select
              aria-label={labels.tenant}
              value={filters.tenant ?? ''}
              onChange={(v) => update({ tenant: (v || undefined) as TenantType | undefined })}
              options={[
                { value: '', label: labels.anyTenant },
                ...TENANTS.filter((g) => g !== 'any').map((g) => ({ value: g, label: labels.tenants[g] })),
              ]}
            />
          </div>
          <RentInput label={labels.minRent} value={filters.minRent} onCommit={(v) => update({ minRent: v })} />
          <RentInput label={labels.maxRent} value={filters.maxRent} onCommit={(v) => update({ maxRent: v })} />
          <label className="col-span-2 flex items-center gap-2 text-sm text-ink-soft sm:col-span-4">
            <input
              type="checkbox"
              className="size-4 accent-brand-600"
              checked={filters.maxAgeDays === 7}
              onChange={(e) => update({ maxAgeDays: e.target.checked ? 7 : undefined })}
            />
            {labels.freshOnly}
          </label>
        </div>
      )}

      {hasActiveFilters(filters) && (
        <button
          type="button"
          onClick={() => navigate(`/${locale}/search`)}
          className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
        >
          <X className="size-3.5" aria-hidden />
          {labels.clear}
        </button>
      )}
    </div>
  );
}

function RentInput({ label, value, onCommit }: { label: string; value?: number; onCommit: (v?: number) => void }) {
  const [draft, setDraft] = useState(value?.toString() ?? '');
  const commit = () => {
    const n = draft ? Number(draft) : undefined;
    if (n !== value && (n === undefined || Number.isFinite(n))) onCommit(n);
  };
  return (
    <label className="text-sm">
      <span className="label">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        step={500}
        className="field h-10"
        placeholder="৳"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
      />
    </label>
  );
}

/** Sort order; sits on the results-count line, at the right. */
export function SortSelect({
  locale,
  filters,
  labels,
}: {
  locale: Locale;
  filters: ListingFilters;
  labels: Pick<FiltersLabels, 'sort' | 'sorts'>;
}) {
  const { navigate } = useSearchPending();
  return (
    <Select
      aria-label={labels.sort}
      size="sm"
      align="end"
      icon={<ArrowDownUp />}
      value={filters.sort ?? 'newest'}
      onChange={(v) => navigate(`/${locale}/search${filtersToQuery({ ...filters, sort: v as ListingSort, cursor: undefined })}`)}
      options={SORTS.map((s) => ({ value: s, label: labels.sorts[s] }))}
    />
  );
}
