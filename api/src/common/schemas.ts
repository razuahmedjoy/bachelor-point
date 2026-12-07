import { z } from 'zod';

export const uuidParam = z.uuid();
export const intParam = z.coerce.number().int().positive();

/** Postgres unique violation, as surfaced by TypeORM's QueryFailedError. */
export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'driverError' in error &&
    (error as { driverError?: { code?: string } }).driverError?.code === '23505'
  );
}
