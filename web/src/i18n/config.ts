export const LOCALES = ['bn', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

/** Most visitors read Bangla first; English when their browser prefers it. */
export const DEFAULT_LOCALE: Locale = 'bn';
export const LOCALE_COOKIE = 'bd_locale';

export function hasLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/** Picks a locale from an Accept-Language header ("en-US,en;q=0.9,bn;q=0.8"). */
export function negotiateLocale(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const ranked = acceptLanguage
    .split(',')
    .map((part) => {
      const [tag, q] = part.trim().split(';q=');
      return { lang: tag.toLowerCase().split('-')[0], q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { lang } of ranked) if (hasLocale(lang)) return lang;
  return DEFAULT_LOCALE;
}
