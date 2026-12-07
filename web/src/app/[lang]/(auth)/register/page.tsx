import type { Metadata } from 'next';
import { getDictionary } from '@/i18n/dictionaries';
import { resolveLocale } from '@/i18n/locale';
import { AuthPage } from '../auth-page';

export async function generateMetadata({ params }: PageProps<'/[lang]/register'>): Promise<Metadata> {
  const dict = await getDictionary(await resolveLocale(params));
  return { title: dict.nav.register, robots: { index: false } };
}

export default async function RegisterPage({ params }: PageProps<'/[lang]/register'>) {
  const locale = await resolveLocale(params);
  const dict = await getDictionary(locale);
  return <AuthPage mode="register" locale={locale} dict={dict} />;
}
