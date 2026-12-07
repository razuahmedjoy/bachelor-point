import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import type { Locale } from '@/i18n/config';
import { getDictionary, type Dictionary } from '@/i18n/dictionaries';
import { resolveLocale } from '@/i18n/locale';
import { getAreas } from '@/lib/api/public';
import { getCurrentUser } from '@/lib/api/server';
import { ListingForm } from './listing-form';
import { FormSkeleton } from '@/components/skeletons';

export async function generateMetadata({ params }: PageProps<'/[lang]/listings/new'>): Promise<Metadata> {
  const dict = await getDictionary(await resolveLocale(params));
  return { title: dict.form.title, robots: { index: false } };
}

export default async function NewListingPage({ params }: PageProps<'/[lang]/listings/new'>) {
  const locale = await resolveLocale(params);
  const dict = await getDictionary(locale);
  return (
    <div className="container-page max-w-3xl py-8 sm:py-12">
      <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{dict.form.title}</h1>
      <p className="mb-6 mt-1 text-ink-muted">{dict.form.subtitle}</p>
      <Suspense fallback={<FormSkeleton fields={8} />}>
        <FormForUser locale={locale} dict={dict} />
      </Suspense>
    </div>
  );
}

async function FormForUser({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const [user, areas] = await Promise.all([getCurrentUser(), getAreas()]);
  if (!user) redirect(`/${locale}/login?next=/${locale}/listings/new`);
  return (
    <ListingForm
      locale={locale}
      areas={areas}
      defaults={{ contactName: user.name, contactPhone: user.phone ?? '' }}
      labels={{ form: dict.form, types: dict.types, genders: dict.genders, tenants: dict.tenants, amenities: dict.amenities, photos: dict.photos, area: { placeholder: dict.filters.areaPlaceholder, noMatch: dict.filters.areaNoMatch, clear: dict.filters.clearArea } }}
    />
  );
}
