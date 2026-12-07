import type { Metadata, Viewport } from 'next';
import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { LOCALES } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { resolveLocale } from '@/i18n/locale';
import { siteUrl } from '@/lib/site';
import { fontVariables } from '@/theme/fonts';
import '../globals.css';

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const dict = await getDictionary(locale);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${dict.meta.siteName} — ${dict.meta.tagline}`, template: `%s · ${dict.meta.siteName}` },
    description: dict.meta.description,
    alternates: {
      canonical: `/${locale}`,
      languages: { bn: '/bn', en: '/en', 'x-default': '/bn' },
    },
    openGraph: {
      type: 'website',
      siteName: dict.meta.siteName,
      locale: locale === 'bn' ? 'bn_BD' : 'en_US',
      title: dict.meta.siteName,
      description: dict.meta.description,
    },
  };
}

export const viewport: Viewport = {
  themeColor: '#1f7d55',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const locale = await resolveLocale(params);
  const dict = await getDictionary(locale);

  return (
    <html lang={locale} className={fontVariables}>
      <body className="flex min-h-dvh flex-col">
        <Header locale={locale} dict={dict} />
        <main className="flex-1">{children}</main>
        <Footer locale={locale} dict={dict} />
      </body>
    </html>
  );
}
