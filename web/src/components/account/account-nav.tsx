import clsx from 'clsx';
import { LayoutList, UserRound } from 'lucide-react';
import Link from 'next/link';
import type { Locale } from '@/i18n/config';

/** Tabs shared by the account pages. */
export function AccountNav({
  locale,
  active,
  labels,
}: {
  locale: Locale;
  active: 'listings' | 'profile';
  labels: { listings: string; profile: string };
}) {
  const tabs = [
    { key: 'listings', href: `/${locale}/dashboard`, label: labels.listings, icon: LayoutList },
    { key: 'profile', href: `/${locale}/account`, label: labels.profile, icon: UserRound },
  ] as const;
  return (
    <nav className="flex gap-1 border-b border-line" aria-label="Account">
      {tabs.map(({ key, href, label, icon: Icon }) => (
        <Link
          key={key}
          href={href}
          aria-current={active === key ? 'page' : undefined}
          className={clsx(
            '-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-semibold transition',
            active === key
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-ink-muted hover:border-line-strong hover:text-ink',
          )}
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}
