import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type DeepPartial, type SelectQueryBuilder } from 'typeorm';
import { decodeCursor, encodeCursor, type Page } from '../common/cursor.js';
import type { ListingSort, ListingStatus } from './listing.constants.js';
import { ListingEntity } from './listing.entity.js';
import { toCard, type ListingCard, type MapPoint } from './listing.views.js';
import type { ListingFilters } from './listings.schemas.js';

export interface ResolvedFilters extends Omit<ListingFilters, 'area'> {
  areaIds?: number[];
  status?: ListingStatus;
}

const SORT_COLUMNS: Record<ListingSort, { column: string; dir: 'ASC' | 'DESC' }> = {
  newest: { column: 'l.posted_at', dir: 'DESC' },
  rent_asc: { column: 'l.rent', dir: 'ASC' },
  rent_desc: { column: 'l.rent', dir: 'DESC' },
};

@Injectable()
export class ListingsRepository {
  constructor(@InjectRepository(ListingEntity) private readonly listings: Repository<ListingEntity>) {}

  private applyFilters(qb: SelectQueryBuilder<ListingEntity>, f: ResolvedFilters) {
    qb.where('l.status = :status', { status: f.status ?? 'active' });
    if (f.areaIds?.length) qb.andWhere('l.area_id IN (:...areaIds)', { areaIds: f.areaIds });
    if (f.type) qb.andWhere('l.type = :type', { type: f.type });
    // A listing open to anyone matches a gender filter too.
    if (f.gender && f.gender !== 'any') {
      qb.andWhere(`l.gender_preference IN (:gender, 'any')`, { gender: f.gender });
    }
    if (f.tenant && f.tenant !== 'any') {
      qb.andWhere(`l.tenant_type IN (:tenant, 'any')`, { tenant: f.tenant });
    }
    if (f.minRent !== undefined) qb.andWhere('l.rent >= :minRent', { minRent: f.minRent });
    if (f.maxRent !== undefined) qb.andWhere('l.rent <= :maxRent', { maxRent: f.maxRent });
    if (f.bbox) {
      qb.andWhere(
        'l.location && ST_MakeEnvelope(:minLng, :minLat, :maxLng, :maxLat, 4326)',
        f.bbox,
      );
    }
    if (f.q) {
      qb.andWhere('(l.title ILIKE :q OR l.description ILIKE :q OR l.address ILIKE :q)', {
        q: `%${f.q.replace(/[%_\\]/g, '\\$&')}%`,
      });
    }
    if (f.maxAgeDays) {
      qb.andWhere(`l.posted_at >= now() - make_interval(days => :days)`, { days: f.maxAgeDays });
    }
    return qb;
  }

  async search(
    filters: ResolvedFilters,
    sort: ListingSort,
    limit: number,
    rawCursor?: string,
  ): Promise<Page<ListingCard>> {
    const { column, dir } = SORT_COLUMNS[sort];
    const qb = this.applyFilters(
      this.listings.createQueryBuilder('l').leftJoinAndSelect('l.area', 'a'),
      filters,
    );

    const cursor = decodeCursor(rawCursor);
    if (cursor) {
      // Keyset paging: rows strictly after the last one seen, in sort order.
      const op = dir === 'DESC' ? '<' : '>';
      const value = sort === 'newest' ? new Date(String(cursor.v)) : Number(cursor.v);
      qb.andWhere(`(${column}, l.id) ${op} (:cv, :cid)`, { cv: value, cid: cursor.id });
    }

    const rows = await qb
      .orderBy(column, dir)
      .addOrderBy('l.id', dir)
      .take(limit + 1)
      .getMany();

    const hasMore = rows.length > limit;
    const items = rows.slice(0, limit);
    const last = items.at(-1);
    const nextCursor =
      hasMore && last
        ? encodeCursor({
            v: sort === 'newest' ? last.postedAt.toISOString() : last.rent,
            id: last.id,
          })
        : null;
    return { items: items.map(toCard), nextCursor };
  }

  async mapPoints(filters: ResolvedFilters, limit: number): Promise<MapPoint[]> {
    const qb = this.applyFilters(this.listings.createQueryBuilder('l'), filters)
      .andWhere('l.location IS NOT NULL')
      .select([
        'l.id AS id',
        'l.rent AS rent',
        'l.type AS type',
        'ST_X(l.location) AS lng',
        'ST_Y(l.location) AS lat',
        'l.location_precision AS precision',
        'l.area_id AS "areaId"',
        'l.posted_at AS "postedAt"',
      ])
      .orderBy('l.posted_at', 'DESC')
      .limit(limit);

    const rows: Array<Omit<MapPoint, 'postedAt'> & { postedAt: Date }> = await qb.getRawMany();
    return rows.map((r) => ({
      ...r,
      lng: Number(r.lng),
      lat: Number(r.lat),
      postedAt: new Date(r.postedAt).toISOString(),
    }));
  }

  findById(id: string): Promise<ListingEntity | null> {
    return this.listings.findOne({ where: { id }, relations: { area: true } });
  }

  async findByOwner(ownerId: string, skip: number, take: number): Promise<{ items: ListingCard[]; total: number }> {
    const [rows, total] = await this.listings.findAndCount({
      where: { ownerId },
      relations: { area: true },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip,
      take,
    });
    return { items: rows.map(toCard), total };
  }

  async insert(data: DeepPartial<ListingEntity>): Promise<ListingEntity> {
    const saved = await this.listings.save(this.listings.create(data));
    return (await this.findById(saved.id))!;
  }

  /** One conditional UPDATE: no read-then-save, so a concurrent delete can't be undone. */
  async update(id: string, changes: DeepPartial<ListingEntity>): Promise<ListingEntity | null> {
    const result = await this.listings.update({ id }, changes as never);
    return result.affected ? this.findById(id) : null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.listings.delete({ id });
    return (result.affected ?? 0) > 0;
  }
}
