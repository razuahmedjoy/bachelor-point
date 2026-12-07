'use client';

import { Languages } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { Locale } from '@/i18n/config';
import { LOCALE_COOKIE } from '@/i18n/config';

/** Same page, other language. Remembers the choice in a cookie. */
export function LocaleSwitcher({ locale, label }: { locale: Locale; label: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const other: Locale = locale === 'bn' ? 'en' : 'bn';
  const rest = pathname.replace(/^\/(bn|en)(?=\/|$)/, '');
  const query = searchParams.toString();

  return (
    <Link
      href={`/${other}${rest}${query ? `?${query}` : ''}`}
      onClick={() => {
        document.cookie = `${LOCALE_COOKIE}=${other}; path=/; max-age=31536000; samesite=lax`;
      }}
      className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-ink-soft hover:bg-brand-50 hover:text-brand-700"
      hrefLang={other}
    >
      <Languages className="size-4" aria-hidden />
      {label}
    </Link>
  );
}
