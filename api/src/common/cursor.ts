import { BadRequestException } from '@nestjs/common';

/** Keyset cursor: the sort value and id of the last row on a page. Opaque to clients. */
export interface Cursor {
  v: string | number;
  id: string;
}

export function encodeCursor(cursor: Cursor): string {
  return Buffer.from(JSON.stringify(cursor)).toString('base64url');
}

export function decodeCursor(raw: string | undefined): Cursor | undefined {
  if (!raw) return undefined;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
    if (
      parsed &&
      typeof parsed === 'object' &&
      'v' in parsed &&
      'id' in parsed &&
      typeof parsed.id === 'string' &&
      (typeof parsed.v === 'string' || typeof parsed.v === 'number')
    ) {
      return { v: parsed.v, id: parsed.id };
    }
  } catch {
    // fall through
  }
  throw new BadRequestException('Invalid cursor');
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}
