import { Bot, LayoutGrid, ListChecks, Users } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { getDictionary } from '@/i18n/dictionaries';
import { resolveLocale } from '@/i18n/locale';
import { getCurrentUser } from '@/lib/api/server';
import { StatsSkeleton } from '@/components/skeletons';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children, params }: LayoutProps<'/[lang]/admin'>) {
  const locale = await resolveLocale(params);
  const dict = await getDictionary(locale);
  const tabs = [
    { href: `/${locale}/admin`, label: dict.admin.overview, icon: LayoutGrid },
    { href: `/${locale}/admin/listings`, label: dict.admin.listings, icon: ListChecks },
    { href: `/${locale}/admin/users`, label: dict.admin.users, icon: Users },
    { href: `/${locale}/admin/scraper`, label: dict.admin.scraper, icon: Bot },
  ];

  return (
    <div className="container-page py-6 sm:py-10">
      <h1 className="font-display text-2xl font-bold text-ink">{dict.admin.title}</h1>
      <div className="mt-5 grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {tabs.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-ink-soft hover:bg-brand-50 hover:text-brand-700"
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
        <Suspense fallback={<StatsSkeleton />}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </div>
    </div>
  );
}

/** Non-admins see a 404: the panel's existence isn't advertised. The API enforces this too. */
async function AdminGate({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (user?.role !== 'admin') notFound();
  return <div className="min-w-0">{children}</div>;
}
