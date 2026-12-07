import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { fromPoint, type LngLat } from '../common/geo.js';
import { AreaEntity } from './area.entity.js';

export interface AreaSummary {
  id: number;
  slug: string;
  nameEn: string;
  nameBn: string;
  /** Other spellings (English and Bangla), for type-ahead search. */
  aliases: string[];
  center: LngLat;
  activeListings: number;
}

export interface AreaRef {
  id: number;
  slug: string;
  nameEn: string;
  nameBn: string;
  center: LngLat;
  aliases: string[];
}

@Injectable()
export class AreasService {
  constructor(
    @InjectRepository(AreaEntity) private readonly areas: Repository<AreaEntity>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  /** Every area with its number of live listings, for filters and the home page. */
  async list(): Promise<AreaSummary[]> {
    const rows: Array<{
      id: number;
      slug: string;
      name_en: string;
      name_bn: string;
      aliases: string[];
      lng: number;
      lat: number;
      active: string;
    }> = await this.dataSource.query(`
      SELECT a.id, a.slug, a.name_en, a.name_bn, a.aliases,
             ST_X(a.center) AS lng, ST_Y(a.center) AS lat,
             count(l.id) AS active
      FROM areas a
      LEFT JOIN listings l ON l.area_id = a.id AND l.status = 'active'
      GROUP BY a.id
      ORDER BY a.sort_order, a.name_en`);
    return rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      nameEn: r.name_en,
      nameBn: r.name_bn,
      aliases: r.aliases,
      center: [Number(r.lng), Number(r.lat)],
      activeListings: Number(r.active),
    }));
  }

  /**
   * Area boundaries as a GeoJSON FeatureCollection, simplified for the map.
   * The client loads it once and draws "somewhere in this area" highlights from it.
   */
  async boundariesGeoJson(): Promise<unknown> {
    const [row]: Array<{ fc: unknown }> = await this.dataSource.query(`
      SELECT json_build_object(
        'type', 'FeatureCollection',
        'features', coalesce(json_agg(json_build_object(
          'type', 'Feature',
          'id', a.id,
          'geometry', ST_AsGeoJSON(ST_SimplifyPreserveTopology(a.boundary, 0.0002), 5)::json,
          'properties', json_build_object('id', a.id, 'slug', a.slug, 'nameEn', a.name_en, 'nameBn', a.name_bn)
        )), '[]'::json)
      ) AS fc
      FROM areas a`);
    return row.fc;
  }

  async findRefs(ids?: number[]): Promise<AreaRef[]> {
    const rows = await this.areas.find({
      where: ids ? { id: In(ids) } : {},
      order: { sortOrder: 'ASC' },
    });
    return rows.map((a) => ({
      id: a.id,
      slug: a.slug,
      nameEn: a.nameEn,
      nameBn: a.nameBn,
      center: fromPoint(a.center)!,
      aliases: a.aliases,
    }));
  }

  async findRef(id: number): Promise<AreaRef | null> {
    const [ref] = await this.findRefs([id]);
    return ref ?? null;
  }

  async idsForSlugs(slugs: string[]): Promise<number[]> {
    if (slugs.length === 0) return [];
    const rows = await this.areas.find({ where: { slug: In(slugs) }, select: { id: true } });
    return rows.map((r) => r.id);
  }

  /** The area containing a point, if any. */
  async containing([lng, lat]: LngLat): Promise<number | null> {
    const [row]: Array<{ id: number }> = await this.dataSource.query(
      `SELECT id FROM areas
       WHERE ST_Contains(boundary, ST_SetSRID(ST_MakePoint($1, $2), 4326))
       -- Approximate boundaries overlap: the nearest centre wins.
       ORDER BY center <-> ST_SetSRID(ST_MakePoint($1, $2), 4326) LIMIT 1`,
      [lng, lat],
    );
    return row?.id ?? null;
  }
}
