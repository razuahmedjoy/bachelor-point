'use client';

import { LayoutGrid, Search } from 'lucide-react';
import { useState } from 'react';
import { TYPE_ICONS } from '@/components/listings/type-icon';
import { buttonClass } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import type { Locale } from '@/i18n/config';
import type { AreaSummary, ListingType } from '@/lib/api/types';
import { LISTING_TYPES } from '@/lib/api/types';
import { AreaCombobox, type AreaComboboxLabels } from './area-combobox';

/** Home page search: type an area (English or Bangla), pick a type, go. A GET form to /search. */
export function HeroSearch({
  locale,
  areas,
  labels,
}: {
  locale: Locale;
  areas: AreaSummary[];
  labels: AreaComboboxLabels & { type: string; anyType: string; search: string; types: Record<ListingType, string> };
}) {
  const [area, setArea] = useState<AreaSummary | null>(null);
  return (
    <form action={`/${locale}/search`} className="card relative z-20 mt-8 flex max-w-3xl flex-col gap-2 p-2 sm:flex-row">
      <AreaCombobox
        areas={areas}
        value={area}
        onChange={setArea}
        locale={locale}
        labels={labels}
        name="area"
        className="flex-1"
        inputClassName="h-11 border-transparent bg-transparent text-base shadow-none focus:border-brand-500"
      />
      <Select
        name="type"
        defaultValue=""
        aria-label={labels.type}
        size="lg"
        className="sm:w-48"
        buttonClassName="border-transparent bg-surface-muted hover:border-brand-300"
        icon={<LayoutGrid />}
        options={[
          { value: '', label: labels.anyType, icon: <LayoutGrid /> },
          ...LISTING_TYPES.map((type) => {
            const Icon = TYPE_ICONS[type];
            return { value: type, label: labels.types[type], icon: <Icon /> };
          }),
        ]}
      />
      <button type="submit" className={buttonClass('primary', 'lg', 'h-11')}>
        <Search className="size-4" aria-hidden />
        {labels.search}
      </button>
    </form>
  );
}
