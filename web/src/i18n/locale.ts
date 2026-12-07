import { lang as rootLang } from 'next/root-params';
import { notFound } from 'next/navigation';
import { hasLocale, type Locale } from './config';

/** The page's locale from its params; unknown locales are a 404. */
export async function resolveLocale(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return lang;
}

/**
 * The locale from the root [lang] segment only. Use it in routes with other
 * dynamic segments ([id]): awaiting the whole `params` there would make the
 * static shell wait for the id.
 */
export async function currentLocale(): Promise<Locale> {
  const value = await rootLang();
  if (!value || !hasLocale(value)) notFound();
  return value;
}
