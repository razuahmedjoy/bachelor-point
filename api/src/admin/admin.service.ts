import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AreaEntity } from '../areas/area.entity.js';
import { paginated, skipFor, type Paginated } from '../common/pagination.js';
import { ListingEntity } from '../listings/listing.entity.js';
import { toAdminView, type AdminListingView } from '../listings/listing.views.js';
import type { User } from '../users/user.entity.js';
import { UsersRepository } from '../users/users.repository.js';
import type {
  AdminListingsQuery,
  AdminUsersQuery,
  ModerateListing,
  UpdateUser,
} from './admin.schemas.js';

export interface SourceCount {
  /** Scrape source id; null for posts imported by hand (grouped by website). */
  sourceId: string | null;
  name: string;
  total: number;
  active: number;
  pending: number;
}

export interface AdminStats {
  users: number;
  listingsByStatus: Record<string, number>;
  listingsByOrigin: Record<string, number>;
  newListingsLast7Days: number;
  /** Where scraped and imported listings came from. */
  bySource: SourceCount[];
}

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(ListingEntity) private readonly listings: Repository<ListingEntity>,
    @InjectRepository(AreaEntity) private readonly areas: Repository<AreaEntity>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly users: UsersRepository,
    private readonly context: AuthenticationContext,
  ) {}

  async stats(): Promise<AdminStats> {
    const [byStatus, byOrigin, recent, users, bySource] = await Promise.all([
      this.dataSource.query(`SELECT status, count(*)::int AS n FROM listings GROUP BY status`),
      this.dataSource.query(`SELECT origin, count(*)::int AS n FROM listings GROUP BY origin`),
      this.dataSource.query(
        `SELECT count(*)::int AS n FROM listings WHERE created_at >= now() - interval '7 days'`,
      ),
      this.users.count(),
      this.dataSource.query(`
        SELECT l.source_id AS "sourceId",
               coalesce(s.name, substring(l.source_url from '^https?://([^/]+)'), 'Manual import') AS name,
               count(*)::int AS total,
               count(*) FILTER (WHERE l.status = 'active')::int AS active,
               count(*) FILTER (WHERE l.status = 'pending')::int AS pending
        FROM listings l
        LEFT JOIN scrape_sources s ON s.id = l.source_id
        WHERE l.origin = 'scraped'
        GROUP BY 1, 2
        ORDER BY total DESC`),
    ]);
    return {
      users,
      listingsByStatus: Object.fromEntries(byStatus.map((r: { status: string; n: number }) => [r.status, r.n])),
      listingsByOrigin: Object.fromEntries(byOrigin.map((r: { origin: string; n: number }) => [r.origin, r.n])),
      newListingsLast7Days: recent[0]?.n ?? 0,
      bySource,
    };
  }

  /** Review queue, newest first, numbered pages. */
  async listListings(query: AdminListingsQuery): Promise<Paginated<AdminListingView>> {
    const qb = this.listings
      .createQueryBuilder('l')
      .leftJoinAndSelect('l.area', 'a')
      .leftJoinAndSelect('l.source', 's')
      .where('l.status = :status', { status: query.status });
    if (query.origin) qb.andWhere('l.origin = :origin', { origin: query.origin });
    if (query.source === 'manual') qb.andWhere(`l.origin = 'scraped' AND l.source_id IS NULL`);
    else if (query.source) qb.andWhere('l.source_id = :sourceId', { sourceId: query.source });
    const [rows, total] = await qb
      .orderBy('l.created_at', 'DESC')
      .addOrderBy('l.id', 'DESC')
      .skip(skipFor(query.page, query.pageSize))
      .take(query.pageSize)
      .getManyAndCount();
    return paginated(rows.map(toAdminView), total, query.page, query.pageSize);
  }

  async moderate(id: string, body: ModerateListing): Promise<AdminListingView> {
    const changes: Partial<ListingEntity> = {};
    if (body.status) changes.status = body.status;
    if (body.areaId !== undefined) {
      const area = await this.areas.findOneBy({ id: body.areaId });
      if (!area) throw new BadRequestException('Unknown area');
      changes.areaId = area.id;
      // Re-pin "somewhere in" listings to the new area's centre.
      const current = await this.listings.findOneBy({ id });
      if (current?.locationPrecision === 'area' || !current?.location) {
        changes.location = area.center;
        changes.locationPrecision = 'area';
      }
    }
    if (changes.status === 'active') {
      const current = await this.listings.findOneBy({ id });
      if (current && !current.location && !changes.location) {
        throw new BadRequestException('Set an area before publishing: the listing has no location');
      }
    }
    const result = await this.listings.update({ id }, changes);
    if (!result.affected) throw new NotFoundException('Listing not found');
    const updated = await this.listings.findOne({ where: { id }, relations: { area: true, source: true } });
    return toAdminView(updated!);
  }

  async removeListing(id: string): Promise<void> {
    const result = await this.listings.delete({ id });
    if (!result.affected) throw new NotFoundException('Listing not found');
  }

  async searchUsers(query: AdminUsersQuery): Promise<Paginated<User>> {
    const { items, total } = await this.users.search(query.q, skipFor(query.page, query.pageSize), query.pageSize);
    return paginated(items, total, query.page, query.pageSize);
  }

  async updateUser(id: string, body: UpdateUser): Promise<User> {
    if (id === this.context.requireUser().id && (body.role === 'user' || body.status === 'banned')) {
      throw new BadRequestException('You cannot demote or ban yourself');
    }
    const user = await this.users.updateAdminFields(id, body);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
}
