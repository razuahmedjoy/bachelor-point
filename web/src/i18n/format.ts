import { ageTier, type AgeTier } from '@/theme';
import type { Locale } from './config';

/** "{count} days ago" + { count: 3 } -> "3 days ago" */
export function t(template: string, values: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`));
}

const intlLocale: Record<Locale, string> = { en: 'en-BD', bn: 'bn-BD' };

/** 5500 -> "5,500" or "৫,৫০০" */
export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(intlLocale[locale]).format(value);
}

/** 5500 -> "৳5,500" or "৳৫,৫০০" */
export function formatRent(value: number, locale: Locale): string {
  return `৳${formatNumber(value, locale)}`;
}

/** Compact rent for map pins: 5500 -> "5.5k" / "৫.৫k". */
export function formatRentShort(value: number, locale: Locale): string {
  if (value < 1000) return formatNumber(value, locale);
  const k = Math.round(value / 100) / 10;
  return `${formatNumber(k, locale)}k`;
}

export function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[locale], { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(iso),
  );
}

export function daysSince(iso: string, now: number): number {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 86_400_000));
}

export interface AgeLabel {
  days: number;
  tier: AgeTier;
  label: string;
}

/** "Today" / "3 days ago" / "9 days old" (stale listings say "old" on purpose). */
export function ageLabel(
  iso: string,
  now: number,
  locale: Locale,
  dict: { today: string; yesterday: string; daysAgo: string; daysOld: string },
): AgeLabel {
  const days = daysSince(iso, now);
  const tier = ageTier(days);
  const count = formatNumber(days, locale);
  const label =
    days === 0 ? dict.today : days === 1 ? dict.yesterday : tier === 'stale' ? t(dict.daysOld, { count }) : t(dict.daysAgo, { count });
  return { days, tier, label };
}
