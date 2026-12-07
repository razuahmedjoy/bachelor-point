import type { Metadata } from 'next';
import { getDictionary } from '@/i18n/dictionaries';
import { resolveLocale } from '@/i18n/locale';
import { AuthPage } from '../auth-page';

export async function generateMetadata({ params }: PageProps<'/[lang]/login'>): Promise<Metadata> {
  const dict = await getDictionary(await resolveLocale(params));
  return { title: dict.nav.login, robots: { index: false } };
}

export default async function LoginPage({ params }: PageProps<'/[lang]/login'>) {
  const locale = await resolveLocale(params);
  const dict = await getDictionary(locale);
  return <AuthPage mode="login" locale={locale} dict={dict} />;
}
