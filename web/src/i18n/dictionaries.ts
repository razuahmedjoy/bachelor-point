import 'server-only';
import type en from './dictionaries/en.json';
import type { Locale } from './config';

/** English is the reference shape; bn.json must have the same keys. */
export type Dictionary = typeof en;

const loaders: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import('./dictionaries/en.json').then((m) => m.default),
  bn: () => import('./dictionaries/bn.json').then((m) => m.default),
};

/** Loaded on the server only: translations never ship in the JS bundle. */
export function getDictionary(locale: Locale): Promise<Dictionary> {
  return loaders[locale]();
}
