import type {
  GenderPreference,
  ListingType,
  TenantType,
} from '../../listings/listing.constants.js';

/**
 * Turns free text from a rental ad (English, Bangla or both, as people
 * actually write them in Dhaka) into structured fields. Pure functions, no
 * I/O: easy to test and to improve with real examples.
 */

const BANGLA_DIGITS = '০১২৩৪৫৬৭৮৯';

export function toAsciiDigits(text: string): string {
  return text.replace(/[০-৯]/g, (d) => String(BANGLA_DIGITS.indexOf(d)));
}

/** Lower-cased, ASCII digits, separators collapsed: "Mirpur-১০" -> "mirpur 10". */
export function normalizeText(text: string): string {
  return toAsciiDigits(text)
    .toLowerCase()
    .replace(/[-_/,.|()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const RENT_CONTEXT =
  /(?:rent|vara|vhara|bhara|ভাড়া|ভারা|tk\.?|taka|টাকা|৳|bdt|per month|মাসিক)/i;

/**
 * Monthly rent in BDT, or null. Prefers numbers next to a rent word
 * ("ভাড়া ৫,৫০০ টাকা", "Rent: 12k", "৳4500"), then any plausible amount.
 */
export function extractRent(text: string): number | null {
  const t = toAsciiDigits(text);
  const amount = /(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|হাজার)?/gi;
  const candidates: Array<{ value: number; nearRentWord: boolean }> = [];

  for (const match of t.matchAll(amount)) {
    let value = Number(match[1].replace(/,/g, ''));
    if (match[2]) value *= 1000;
    if (!Number.isFinite(value) || value < 1000 || value > 300_000) continue;
    const start = match.index ?? 0;
    const around = t.slice(Math.max(0, start - 25), start + match[0].length + 15);
    // Skip phone numbers.
    if (/01[3-9]\d{8}/.test(t.slice(Math.max(0, start - 3), start + 12))) continue;
    const nearRentWord = RENT_CONTEXT.test(around);
    // Skip years ("— 2026", "January 2027"): a 4-digit year counts only with a currency
    // marker attached ("৳2026", "2026 টাকা"), not just a rent word somewhere nearby.
    if (/^(19|20)\d\d$/.test(match[1]) && !match[2]) {
      const before = t.slice(Math.max(0, start - 2), start);
      const after = t.slice(start + match[0].length, start + match[0].length + 6);
      if (!/৳\s*$/.test(before) && !/^\s*(tk|taka|টাকা|৳|bdt)/i.test(after)) continue;
    }
    candidates.push({ value, nearRentWord });
  }

  return (candidates.find((c) => c.nearRentWord) ?? candidates[0])?.value ?? null;
}

const TYPE_RULES: Array<[ListingType, RegExp]> = [
  ['sublet', /sub\s*-?\s*let|সাবলেট|সাবলেট/i],
  ['seat', /\bseats?\b|সিট|ছিট|bed\s*space/i],
  ['flat', /\bflat\b|apartment|ফ্ল্যাট|ফ্লাট|ফ্লাট|\b\d\s*(?:bed|br)\b/i],
  ['room', /\brooms?\b|রুম|কক্ষ|ঘর/i],
];

export function detectType(text: string): ListingType | null {
  for (const [type, pattern] of TYPE_RULES) if (pattern.test(text)) return type;
  return null;
}

export function detectGender(text: string): GenderPreference {
  // Female words first: "ছাত্রী" contains "ছাত্র".
  if (/\b(?:female|girls?|ladies|women)\b|মহিলা|ছাত্রী|মেয়ে|মেয়েদের/i.test(text)) return 'female';
  if (/\b(?:male|boys?|gents|men)\b|পুরুষ|ছাত্র|ছেলে/i.test(text)) return 'male';
  return 'any';
}

export function detectTenantType(text: string): TenantType {
  if (/\bstudents?\b|ছাত্র|শিক্ষার্থী/i.test(text)) return 'student';
  if (/job\s*holders?|service\s*holders?|চাকরিজীবী|চাকুরীজীবী/i.test(text)) return 'job_holder';
  return 'any';
}

/** "Looking for a room" posts: requests, not offers. */
export function isWantedAd(text: string): boolean {
  return /খুঁজছি|খুজছি|খুঁজতেছি|looking\s+for\s+(?:a\s+)?(?:room|seat|flat|house|sublet|basa)|\bwanted\b|need\s+(?:a\s+)?(?:room|seat|flat)/i.test(text);
}

/** Posts for families or couples only (not bachelors). */
export function isFamilyOnly(text: string): boolean {
  const family = /ফ্যামিলি|ফ্যামেলি|পরিবার|স্বামী[\s-]*স্ত্রী|\bfamily\b|\bcouple\b/i.test(text);
  const bachelor = /ব্যাচেলর|ব্যাচেলার|ব্যাচলর|bachelor|ছাত্র|শিক্ষার্থী|student|\bseat\b|সিট|মেস|\bmess\b|চাকরিজীবী/i.test(text);
  return family && !bachelor;
}

/** Masks Bangladeshi mobile numbers in free text (Bangla or ASCII digits). */
export function redactPhones(text: string): string {
  return text.replace(/(?:\+?(?:88|৮৮))?[0০][1১][3-9৩-৯][\d০-৯\s-]{7,12}[\d০-৯]/g, (m) =>
    toAsciiDigits(m).replace(/\D/g, '').length >= 11 ? '[phone hidden]' : m,
  );
}

/** Bangladeshi mobile number, normalised to 01XXXXXXXXX. */
export function extractPhone(text: string): string | null {
  const t = toAsciiDigits(text).replace(/[\s-]/g, '');
  const match = t.match(/(?:\+?88)?(01[3-9]\d{8})/);
  return match ? match[1] : null;
}

export interface AreaMatcherEntry {
  id: number;
  names: string[];
}

/**
 * Finds the area named in a text. Longest names are tried first, so
 * "Mirpur 10" wins over "Mirpur" and "Merul Badda" over "Badda".
 */
export function createAreaMatcher(areas: AreaMatcherEntry[]) {
  const needles = areas
    .flatMap((area) => area.names.map((name) => ({ id: area.id, name: normalizeText(name) })))
    .filter((n) => n.name.length >= 3)
    .sort((a, b) => b.name.length - a.name.length);

  return (text: string): number | null => {
    const haystack = ` ${normalizeText(text)} `;
    for (const needle of needles) {
      // Word boundaries for Latin names; Bangla has no \b, so plain inclusion.
      const isLatin = /^[a-z0-9 ]+$/.test(needle.name);
      const found = isLatin
        ? new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(needle.name)}(?:[^a-z0-9]|$)`).test(haystack)
        : haystack.includes(needle.name);
      if (found) return needle.id;
    }
    return null;
  };
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface NormalizedListing {
  title: string;
  description: string;
  type: ListingType | null;
  rent: number | null;
  genderPreference: GenderPreference;
  tenantType: TenantType;
  contactPhone: string | null;
  areaId: number | null;
}

export function normalizeListingText(
  input: { title?: string | null; text: string; locationText?: string | null; priceText?: string | null },
  matchArea: (text: string) => number | null,
): NormalizedListing {
  const all = [input.title, input.text, input.locationText, input.priceText].filter(Boolean).join('\n');
  const firstLine = input.text.split('\n').map((l) => l.trim()).find(Boolean) ?? '';
  const title = (input.title?.trim() || firstLine).replace(/\s+/g, ' ').slice(0, 200);
  // Location and title together: the longest (most specific) area name wins,
  // so "Mirpur 11" beats a "mirpur" from a link. The body text is the fallback.
  const placeText = [input.locationText, input.title].filter(Boolean).join(' \n ');

  return {
    title: title.length >= 5 ? title : `${title} — rental`.slice(0, 200),
    description: input.text.trim().slice(0, 5000),
    type: detectType(all),
    rent: (input.priceText && extractRent(input.priceText)) || extractRent(all),
    genderPreference: detectGender(all),
    tenantType: detectTenantType(all),
    contactPhone: extractPhone(all),
    areaId: (placeText && matchArea(placeText)) || matchArea(all),
  };
}
