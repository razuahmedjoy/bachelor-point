import type { MigrationInterface, QueryRunner } from 'typeorm';
import { DHAKA_AREAS } from '../seeds/dhaka-areas.js';

/** Reference data every environment needs: the Dhaka neighbourhoods. */
export class SeedDhakaAreas1765000000001 implements MigrationInterface {
  name = 'SeedDhakaAreas1765000000001';

  async up(q: QueryRunner): Promise<void> {
    for (const [index, area] of DHAKA_AREAS.entries()) {
      await q.query(
        `INSERT INTO areas (slug, name_en, name_bn, aliases, center, boundary, boundary_source, sort_order)
         VALUES (
           $1, $2, $3, $4,
           ST_SetSRID(ST_MakePoint($5, $6), 4326),
           ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography, $7, 'quad_segs=8')::geometry),
           'approximate', $8
         )
         ON CONFLICT (slug) DO NOTHING`,
        [area.slug, area.nameEn, area.nameBn, area.aliases, area.lng, area.lat, area.radiusM, index],
      );
    }
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DELETE FROM areas WHERE slug = ANY($1)`, [DHAKA_AREAS.map((a) => a.slug)]);
  }
}
