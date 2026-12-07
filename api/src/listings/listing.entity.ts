import type { Point } from 'typeorm';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AreaEntity } from '../areas/area.entity.js';
import { ScrapeSourceEntity } from '../scraper/scrape-source.entity.js';
import { UserEntity } from '../users/user.entity.js';
import type {
  GenderPreference,
  ListingOrigin,
  ListingStatus,
  ListingType,
  LocationPrecision,
  TenantType,
} from './listing.constants.js';

@Entity({ name: 'listings' })
export class ListingEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ type: 'varchar', length: 20 })
  type: ListingType;

  @Column({ name: 'gender_preference', type: 'varchar', length: 10, default: 'any' })
  genderPreference: GenderPreference;

  @Column({ name: 'tenant_type', type: 'varchar', length: 20, default: 'any' })
  tenantType: TenantType;

  /** Monthly rent in BDT. */
  @Column({ type: 'int' })
  rent: number;

  @Column({ type: 'int', nullable: true })
  deposit: number | null;

  @Column({ name: 'available_from', type: 'date', nullable: true })
  availableFrom: string | null;

  @Column({ type: 'smallint', nullable: true })
  bedrooms: number | null;

  @Column({ type: 'smallint', nullable: true })
  bathrooms: number | null;

  @Column({ type: 'boolean', default: false })
  furnished: boolean;

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  amenities: string[];

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  images: string[];

  @Column({ name: 'contact_name', type: 'varchar', length: 100, nullable: true })
  contactName: string | null;

  @Column({ name: 'contact_phone', type: 'varchar', length: 20, nullable: true })
  contactPhone: string | null;

  @Column({ type: 'text', nullable: true })
  address: string | null;

  @Column({ name: 'area_id', type: 'int', nullable: true })
  areaId: number | null;

  @ManyToOne(() => AreaEntity, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'area_id' })
  area?: AreaEntity | null;

  /** The pin on the map: exact, or the area's centre when precision is 'area'. */
  @Index({ spatial: true })
  @Column({ type: 'geometry', spatialFeatureType: 'Point', srid: 4326, nullable: true })
  location: Point | null;

  @Column({ name: 'location_precision', type: 'varchar', length: 10, default: 'area' })
  locationPrecision: LocationPrecision;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: ListingStatus;

  @Column({ type: 'varchar', length: 20, default: 'user' })
  origin: ListingOrigin;

  @Column({ name: 'owner_id', type: 'uuid', nullable: true })
  ownerId: string | null;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner?: UserEntity | null;

  @Column({ name: 'source_id', type: 'uuid', nullable: true })
  sourceId: string | null;

  @ManyToOne(() => ScrapeSourceEntity, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'source_id' })
  source?: ScrapeSourceEntity | null;

  /** The listing's id (or URL) on the site it was scraped from. */
  @Column({ name: 'external_id', type: 'varchar', length: 500, nullable: true })
  externalId: string | null;

  @Column({ name: 'source_url', type: 'text', nullable: true })
  sourceUrl: string | null;

  /** When the ad was first posted (on the source site for scraped listings). Drives the "N days old" label. */
  @Column({ name: 'posted_at', type: 'timestamptz' })
  postedAt: Date;

  @Column({ type: 'int', default: 0 })
  views: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
