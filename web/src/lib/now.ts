import 'server-only';
import { cache } from 'react';

/**
 * One "now" per request, shared by every component that renders listing
 * ages, so all labels on a page agree. Call it only after uncached data has
 * been read (pages with listings do), as Cache Components requires.
 */
export const requestNow = cache((): number => Date.now());
