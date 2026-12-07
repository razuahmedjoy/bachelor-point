import { toletBdTitle } from './toletbd.adapter.js';

describe('toletBdTitle', () => {
  it('drops the site boilerplate and falls back to type + place', () => {
    const desc = 'লোকেশন: বাসাবো কদমতলা অন্যান্য তথ্য: Rent for Sublet লোকেশন: বাসাবো কদমতলা অন্যান্য তথ্য: November 2026 ভাড়া: 2,500 টাকা';
    expect(toletBdTitle(desc, 'বাসাবো কদমতলা', 'sublet')).toBe('সাবলেট ভাড়া — বাসাবো কদমতলা');
  });

  it("keeps the owner's own headline", () => {
    const desc = 'লোকেশন: Uttara Sector: 6, Road:1, House:49 অন্যান্য তথ্য: 🏠 সিঙ্গেল রুম ভাড়া (রুমমেট প্রয়োজন) কে থাকতে পারবেন: চাকরিজীবী';
    expect(toletBdTitle(desc, 'Uttara Sector: 6, Road:1, House:49', 'bachelor')).toBe('সিঙ্গেল রুম ভাড়া — Uttara Sector: 6, Road:1');
  });

  it('handles a missing location', () => {
    expect(toletBdTitle('অন্যান্য তথ্য: Rent for Bachelor December 2026', null, 'bachelor')).toBe('ব্যাচেলর রুম/সিট ভাড়া');
  });
});
