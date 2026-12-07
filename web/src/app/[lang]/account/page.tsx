import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { AccountNav } from '@/components/account/account-nav';
import type { Locale } from '@/i18n/config';
import { getDictionary, type Dictionary } from '@/i18n/dictionaries';
import { resolveLocale } from '@/i18n/locale';
import { getCurrentUser } from '@/lib/api/server';
import { PasswordForm, ProfileForm } from './account-forms';
import { FormSkeleton } from '@/components/skeletons';

export async function generateMetadata({ params }: PageProps<'/[lang]/account'>): Promise<Metadata> {
  const dict = await getDictionary(await resolveLocale(params));
  return { title: dict.account.profileTitle, robots: { index: false } };
}

export default async function AccountPage({ params }: PageProps<'/[lang]/account'>) {
  const locale = await resolveLocale(params);
  const dict = await getDictionary(locale);
  return (
    <div className="container-page max-w-5xl py-8 sm:py-12">
      <h1 className="mb-4 font-display text-2xl font-bold text-ink">{dict.account.title}</h1>
      <AccountNav locale={locale} active="profile" labels={{ listings: dict.account.tabListings, profile: dict.account.tabProfile }} />
      <Suspense fallback={<div className="mt-6"><FormSkeleton fields={4} /></div>}>
        <Forms locale={locale} dict={dict} />
      </Suspense>
    </div>
  );
}

async function Forms({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login?next=/${locale}/account`);
  return (
    <div className="mt-6 flex flex-col gap-6">
      <ProfileForm user={user} labels={dict.account} />
      <PasswordForm labels={dict.account} />
    </div>
  );
}
