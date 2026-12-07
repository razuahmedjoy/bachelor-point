import type { MigrationInterface, QueryRunner } from 'typeorm';
import { DHAKA_AREAS_EXTRA, EXTRA_ALIASES } from '../seeds/dhaka-areas.js';

/** More neighbourhoods, parent areas (Mirpur, Gulshan) and extra spellings. */
export class SeedMoreDhakaAreas1765000000002 implements MigrationInterface {
  name = 'SeedMoreDhakaAreas1765000000002';

  async up(q: QueryRunner): Promise<void> {
    const [{ max }]: Array<{ max: number }> = await q.query(`SELECT coalesce(max(sort_order), 0) AS max FROM areas`);
    for (const [index, area] of DHAKA_AREAS_EXTRA.entries()) {
      await q.query(
        `INSERT INTO areas (slug, name_en, name_bn, aliases, center, boundary, boundary_source, sort_order)
         VALUES (
           $1, $2, $3, $4,
           ST_SetSRID(ST_MakePoint($5, $6), 4326),
           ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography, $7, 'quad_segs=8')::geometry),
           'approximate', $8
         )
         ON CONFLICT (slug) DO NOTHING`,
        [area.slug, area.nameEn, area.nameBn, area.aliases, area.lng, area.lat, area.radiusM, Number(max) + index + 1],
      );
    }
    for (const [slug, aliases] of Object.entries(EXTRA_ALIASES)) {
      await q.query(
        `UPDATE areas SET aliases = ARRAY(SELECT DISTINCT unnest(aliases || $2::text[])) WHERE slug = $1`,
        [slug, aliases],
      );
    }
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DELETE FROM areas WHERE slug = ANY($1)`, [DHAKA_AREAS_EXTRA.map((a) => a.slug)]);
    for (const [slug, aliases] of Object.entries(EXTRA_ALIASES)) {
      await q.query(`UPDATE areas SET aliases = ARRAY(SELECT unnest(aliases) EXCEPT SELECT unnest($2::text[])) WHERE slug = $1`, [slug, aliases]);
    }
  }
}
