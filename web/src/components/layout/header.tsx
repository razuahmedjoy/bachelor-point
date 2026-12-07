import { Home, LayoutDashboard, LogOut, Plus, Shield } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';
import { buttonClass } from '@/components/ui/button';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { getCurrentUser } from '@/lib/api/server';
import { logoutAction } from '@/app/[lang]/(auth)/actions';
import { LocaleSwitcher } from './locale-switcher';

export function Header({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <header className="sticky top-0 z-40 h-(--header-height) border-b border-line bg-surface/85 backdrop-blur-md">
      <div className="container-page flex h-full items-center gap-4">
        <Link href={`/${locale}`} className="flex items-center gap-2 font-display text-lg font-bold text-ink">
          <span className="flex size-8 items-center justify-center rounded-md bg-brand-600 text-on-brand">
            <Home className="size-4.5" aria-hidden />
          </span>
          <span className="hidden sm:inline">{dict.meta.siteName}</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <Link href={`/${locale}/search`} className={buttonClass('ghost', 'sm')}>
            {dict.nav.search}
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <Suspense fallback={null}>
            <LocaleSwitcher locale={locale} label={dict.nav.language} />
          </Suspense>
          <Suspense fallback={<div className="h-9 w-24" />}>
            <UserNav locale={locale} dict={dict} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

/** Reads the session, so it streams in after the static shell. */
async function UserNav({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <Link href={`/${locale}/login`} className={buttonClass('ghost', 'sm')}>
          {dict.nav.login}
        </Link>
        <Link href={`/${locale}/listings/new`} className={buttonClass('primary', 'sm')}>
          <Plus className="size-4" aria-hidden />
          <span className="hidden sm:inline">{dict.nav.post}</span>
        </Link>
      </>
    );
  }

  return (
    <>
      {user.role === 'admin' && (
        <Link href={`/${locale}/admin`} className={buttonClass('ghost', 'sm')} title={dict.nav.admin}>
          <Shield className="size-4" aria-hidden />
          <span className="hidden lg:inline">{dict.nav.admin}</span>
        </Link>
      )}
      <Link href={`/${locale}/dashboard`} className={buttonClass('ghost', 'sm')} title={dict.nav.dashboard}>
        <LayoutDashboard className="size-4" aria-hidden />
        <span className="hidden lg:inline">{dict.nav.dashboard}</span>
      </Link>
      <Link href={`/${locale}/listings/new`} className={buttonClass('primary', 'sm')}>
        <Plus className="size-4" aria-hidden />
        <span className="hidden sm:inline">{dict.nav.post}</span>
      </Link>
      <form action={logoutAction.bind(null, locale)}>
        <button type="submit" className={buttonClass('ghost', 'sm')} title={dict.nav.logout} aria-label={dict.nav.logout}>
          <LogOut className="size-4" aria-hidden />
        </button>
      </form>
    </>
  );
}
