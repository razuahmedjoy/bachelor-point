import Link from 'next/link';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';

export function Footer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="container-page flex flex-col gap-4 py-8 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display font-semibold text-ink">{dict.meta.siteName}</p>
          <p>{dict.footer.about}</p>
        </div>
        <nav className="flex gap-4">
          <Link href={`/${locale}/search`} className="hover:text-brand-700">
            {dict.nav.search}
          </Link>
          <Link href={`/${locale}/listings/new`} className="hover:text-brand-700">
            {dict.nav.post}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
