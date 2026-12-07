'use client';

import clsx from 'clsx';
import { MapPin, X } from 'lucide-react';
import { useId, useMemo, useRef, useState } from 'react';
import type { Locale } from '@/i18n/config';
import { formatNumber } from '@/i18n/format';
import type { AreaSummary } from '@/lib/api/types';
import { searchAreas } from '@/lib/area-search';

export interface AreaComboboxLabels {
  placeholder: string;
  noMatch: string;
  clear: string;
}

/**
 * Type-ahead area picker: suggestions appear as you type, in English or
 * Bangla ("mirpur 10", "মিরপুর ১০", "mirpur10" all find Mirpur 10), with small
 * typos tolerated. Keyboard: ↑ ↓ to move, Enter to pick, Esc to close.
 * Follows the WAI-ARIA combobox pattern.
 *
 * With `name`, a hidden input carries the chosen area's slug (or id with
 * `valueKind="id"`), so plain HTML forms work.
 */
export function AreaCombobox({
  areas,
  value,
  onChange,
  locale,
  labels,
  name,
  valueKind = 'slug',
  required,
  id,
  className,
  inputClassName,
  showCounts = true,
}: {
  areas: AreaSummary[];
  /** The chosen area (controlled), or null. */
  value: AreaSummary | null;
  onChange: (area: AreaSummary | null) => void;
  locale: Locale;
  labels: AreaComboboxLabels;
  name?: string;
  valueKind?: 'slug' | 'id';
  required?: boolean;
  id?: string;
  className?: string;
  inputClassName?: string;
  showCounts?: boolean;
}) {
  const autoId = useId();
  const inputId = id ?? `${autoId}-input`;
  const listId = `${autoId}-list`;
  const display = (a: AreaSummary) => (locale === 'bn' ? a.nameBn : a.nameEn);
  const other = (a: AreaSummary) => (locale === 'bn' ? a.nameEn : a.nameBn);

  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => searchAreas(areas, query, 8), [areas, query]);
  const shown = editing ? query : value ? display(value) : '';

  function choose(area: AreaSummary | null) {
    onChange(area);
    setQuery('');
    setEditing(false);
    setOpen(false);
  }

  return (
    <div className={clsx('relative', className)}>
      {name && <input type="hidden" name={name} value={value ? String(valueKind === 'id' ? value.id : value.slug) : ''} />}
      <div className="relative flex items-center">
        <MapPin className="pointer-events-none absolute left-3 size-4 text-brand-500" aria-hidden />
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && results[active] ? `${listId}-${results[active].id}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={labels.placeholder}
          required={required && !value}
          value={shown}
          className={clsx('field pl-9 pr-8', inputClassName)}
          onFocus={(e) => {
            setOpen(true);
            setActive(0);
            e.currentTarget.select();
          }}
          onChange={(e) => {
            setEditing(true);
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
            if (!e.target.value) onChange(null);
          }}
          onBlur={() => {
            // Typed text that wasn't picked: take the best match, if any, else keep the old value.
            window.setTimeout(() => {
              setOpen(false);
              if (editing) {
                if (query.trim() && results[0]) onChange(results[0]);
                setEditing(false);
                setQuery('');
              }
            }, 120);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setOpen(true);
              setActive((i) => Math.min(i + 1, results.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
            } else if (e.key === 'Enter' && open && results[active]) {
              e.preventDefault();
              choose(results[active]);
            } else if (e.key === 'Escape') {
              setOpen(false);
              setEditing(false);
              setQuery('');
            }
          }}
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              choose(null);
              inputRef.current?.focus();
            }}
            aria-label={labels.clear}
            className="absolute right-2 rounded p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-80 overflow-auto rounded-lg border border-line bg-surface py-1 text-ink shadow-raised"
        >
          {results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-ink-muted">{labels.noMatch}</li>
          ) : (
            results.map((area, index) => (
              <li
                key={area.id}
                id={`${listId}-${area.id}`}
                role="option"
                aria-selected={index === active}
                onMouseDown={(e) => e.preventDefault()} // keep focus so blur doesn't fire first
                onClick={() => choose(area)}
                onMouseEnter={() => setActive(index)}
                className={clsx(
                  'flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm',
                  index === active ? 'bg-brand-50 text-brand-800' : 'text-ink',
                )}
              >
                <span className="min-w-0">
                  <span className="font-medium">{display(area)}</span>
                  <span className="ml-2 text-xs text-ink-muted">{other(area)}</span>
                </span>
                {showCounts && (
                  <span className="shrink-0 text-xs text-ink-muted">{formatNumber(area.activeListings, locale)}</span>
                )}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
