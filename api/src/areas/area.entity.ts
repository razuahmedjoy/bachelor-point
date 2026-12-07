import type { MultiPolygon, Point } from 'typeorm';
import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/**
 * A neighbourhood of Dhaka (Mirpur 10, Dhanmondi, ...).
 * Listings without an exact address are pinned to their area's centre and
 * the map shows the boundary ("somewhere in this area").
 */
@Entity({ name: 'areas' })
export class AreaEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 80, unique: true })
  slug: string;

  @Column({ name: 'name_en', type: 'varchar', length: 100 })
  nameEn: string;

  @Column({ name: 'name_bn', type: 'varchar', length: 100 })
  nameBn: string;

  /** Other spellings, in English and Bangla, used to detect the area in scraped text. */
  @Column({ type: 'text', array: true, default: () => "'{}'" })
  aliases: string[];

  @Column({ type: 'geometry', spatialFeatureType: 'Point', srid: 4326 })
  center: Point;

  @Index({ spatial: true })
  @Column({ type: 'geometry', spatialFeatureType: 'MultiPolygon', srid: 4326 })
  boundary: MultiPolygon;

  /** 'approximate' (a circle around the centre) until replaced by an OSM boundary ('osm'). */
  @Column({ name: 'boundary_source', type: 'varchar', length: 20, default: 'approximate' })
  boundarySource: string;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
