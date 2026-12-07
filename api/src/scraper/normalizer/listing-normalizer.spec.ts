import {
  createAreaMatcher,
  isFamilyOnly,
  isWantedAd,
  redactPhones,
  detectGender,
  detectTenantType,
  detectType,
  extractPhone,
  extractRent,
  normalizeListingText,
  toAsciiDigits,
} from './listing-normalizer.js';

const matchArea = createAreaMatcher([
  { id: 1, names: ['Mirpur', 'মিরপুর'] },
  { id: 2, names: ['Mirpur 10', 'মিরপুর ১০', 'mirpur-10'] },
  { id: 3, names: ['Badda', 'বাড্ডা'] },
  { id: 4, names: ['Merul Badda', 'মেরুল বাড্ডা'] },
  { id: 5, names: ['Dhanmondi', 'ধানমন্ডি'] },
]);

describe('listing normalizer', () => {
  it('converts Bangla digits', () => {
    expect(toAsciiDigits('ভাড়া ৫৫০০')).toBe('ভাড়া 5500');
  });

  it.each([
    ['ভাড়া ৫,৫০০ টাকা', 5500],
    ['Rent: 12k per month', 12000],
    ['৳4500 only', 4500],
    ['সিট ভাড়া ৩৫০০ টাকা, যোগাযোগ 01712345678', 3500],
    ['Call 01812345678. Rent 8000', 8000],
    ['মাসিক ভাড়া ৭ হাজার', 7000],
  ])('extracts rent from %s', (text, rent) => {
    expect(extractRent(text)).toBe(rent);
  });

  it('ignores a phone number when there is no rent', () => {
    expect(extractRent('যোগাযোগ: 01712345678')).toBeNull();
  });

  it.each([
    ['Sublet available for 2 months', 'sublet'],
    ['মেসে সিট খালি আছে', 'seat'],
    ['2 bed flat for bachelor', 'flat'],
    ['একটি রুম ভাড়া হবে', 'room'],
  ])('detects type in %s', (text, type) => {
    expect(detectType(text)).toBe(type);
  });

  it('detects female before male (ছাত্রী contains ছাত্র)', () => {
    expect(detectGender('ছাত্রী মেস')).toBe('female');
    expect(detectGender('ছাত্র মেস')).toBe('male');
    expect(detectGender('Room for rent')).toBe('any');
  });

  it('detects tenant type', () => {
    expect(detectTenantType('for students only')).toBe('student');
    expect(detectTenantType('চাকরিজীবী ব্যাচেলর')).toBe('job_holder');
  });

  it('normalises phone numbers', () => {
    expect(extractPhone('call +88017-1234-5678')).toBe('01712345678');
    expect(extractPhone('০১৯১২৩৪৫৬৭৮')).toBe('01912345678');
  });

  it('prefers the most specific area', () => {
    expect(matchArea('Seat available at Mirpur-10, near metro')).toBe(2);
    expect(matchArea('মিরপুর ১০ এ সিট')).toBe(2);
    expect(matchArea('Mirpur 2')).toBe(1);
    expect(matchArea('Merul Badda flat')).toBe(4);
    expect(matchArea('Somewhere in Gulshan')).toBeNull();
  });

  it('normalises a whole Bangla post', () => {
    const result = normalizeListingText(
      { text: 'ধানমন্ডিতে ছাত্রদের জন্য সিট খালি\nভাড়া ৪০০০ টাকা\nযোগাযোগ ০১৭১২৩৪৫৬৭৮' },
      matchArea,
    );
    expect(result).toMatchObject({
      type: 'seat',
      rent: 4000,
      genderPreference: 'male',
      tenantType: 'student',
      contactPhone: '01712345678',
      areaId: 5,
    });
    expect(result.title).toBe('ধানমন্ডিতে ছাত্রদের জন্য সিট খালি');
  });

  it('spots "looking for a room" posts', () => {
    expect(isWantedAd('ব্যাচেলর১ রুমের বাসা খুঁজছি')).toBe(true);
    expect(isWantedAd('Looking for a seat near Mirpur')).toBe(true);
    expect(isWantedAd('সিট ভাড়া হবে, রুমমেট প্রয়োজন')).toBe(false);
  });

  it('hides phone numbers in descriptions', () => {
    expect(redactPhones('যোগাযোগ: 01712-345678 অথবা ০১৮১২৩৪৫৬৭৮')).toBe('যোগাযোগ: [phone hidden] অথবা [phone hidden]');
    expect(redactPhones('Rent 5000, floor 3')).toBe('Rent 5000, floor 3');
  });

  it('does not read a year as the rent', () => {
    expect(extractRent('Single Room Sublet in Mirpur 1 — 2026')).toBeNull();
    expect(extractRent('January 2027 থেকে, ভাড়া ৬,৫০০ টাকা')).toBe(6500);
  });

  it('spots family-only posts', () => {
    expect(isFamilyOnly('সাবলেট ভাড়া হবে – স্বামী স্ত্রী (ছোট ফ্যামিলি)')).toBe(true);
    expect(isFamilyOnly('Sublet in Khilkhet | Family')).toBe(true);
    expect(isFamilyOnly('Seat for bachelor, no family')).toBe(false);
  });
});
