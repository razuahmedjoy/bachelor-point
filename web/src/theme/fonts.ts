/**
 * Fonts, part of the theme. Self-hosted by next/font at build time
 * (no request to Google from the browser, no layout shift).
 *
 * To change fonts, swap the imports below; tokens.css refers to the
 * CSS variables (--font-latin, --font-bangla), not to font names.
 */
import { Hind_Siliguri, Plus_Jakarta_Sans } from 'next/font/google';

export const latinFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-latin',
  display: 'swap',
});

export const banglaFont = Hind_Siliguri({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-bangla',
  display: 'swap',
});

export const fontVariables = `${latinFont.variable} ${banglaFont.variable}`;
