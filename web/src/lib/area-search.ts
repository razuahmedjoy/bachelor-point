import type { AreaSummary } from './api/types';

const BANGLA_DIGITS = '০১২৩৪৫৬৭৮৯';

/** "Mirpur-১০" -> "mirpur 10": lower case, ASCII digits, separators collapsed. */
export function normalizeQuery(text: string): string {
  return text
    .replace(/[০-৯]/g, (d) => String(BANGLA_DIGITS.indexOf(d)))
    .toLowerCase()
    .replace(/[-_/,.|()']+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Same letters without spaces: "mirpur10" matches "mirpur 10". */
const compact = (s: string) => s.replace(/\s+/g, '');

/** Levenshtein distance, capped (stops early once over `max`). */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** All the names an area answers to, normalised. */
function namesOf(area: AreaSummary): string[] {
  return [area.nameEn, area.nameBn, area.slug, ...(area.aliases ?? [])].map(normalizeQuery).filter(Boolean);
}

/**
 * How well a query matches one name (higher is better, 0 = no match):
 * exact > starts with > a word starts with > contains > close typo.
 */
function scoreName(query: string, name: string): number {
  if (name === query || compact(name) === compact(query)) return 100;
  if (name.startsWith(query) || compact(name).startsWith(compact(query))) return 80;
  if (name.split(' ').some((word) => word.startsWith(query))) return 60;
  if (name.includes(query)) return 40;
  // Typos in Latin script ("mohamadpur", "danmondi"): compare with the same-length start of the name.
  if (query.length >= 5 && /^[a-z0-9 ]+$/.test(query)) {
    const allowed = query.length >= 7 ? 2 : 1;
    const head = compact(name).slice(0, compact(query).length);
    if (editDistance(compact(query), head, allowed) <= allowed) return 25;
  }
  return 0;
}

/**
 * Areas matching what the user typed, in English or Bangla, best first.
 * Ties go to areas with more listings, so the busier "Mirpur 10" comes
 * before a broad "Mirpur" when both match equally.
 */
export function searchAreas(areas: AreaSummary[], rawQuery: string, limit = 8): AreaSummary[] {
  const query = normalizeQuery(rawQuery);
  if (!query) {
    return [...areas].sort((a, b) => b.activeListings - a.activeListings).slice(0, limit);
  }
  return areas
    .map((area) => ({ area, score: Math.max(...namesOf(area).map((name) => scoreName(query, name))) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || b.area.activeListings - a.area.activeListings)
    .slice(0, limit)
    .map((r) => r.area);
}
