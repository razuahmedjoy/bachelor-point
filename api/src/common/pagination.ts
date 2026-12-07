import { z } from 'zod';

/**
 * Numbered pages (?page=2&pageSize=20) with a total count, for admin and
 * account lists: small, moderated datasets where "page 3 of 7" is useful.
 * Public search keeps cursor paging (see cursor.ts), which stays fast at any depth.
 */
export const pageQuery = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(20),
};

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function paginated<T>(items: T[], total: number, page: number, pageSize: number): Paginated<T> {
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export const skipFor = (page: number, pageSize: number) => (page - 1) * pageSize;
