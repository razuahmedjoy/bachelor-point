import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticationContext } from '@nestjs/authentication';
import { AuthorizationService } from '@nestjs/authorization';
import type { DeepPartial } from 'typeorm';
import { AreasService } from '../areas/areas.service.js';
import type { Page } from '../common/cursor.js';
import { paginated, skipFor, type Paginated } from '../common/pagination.js';
import { isInsideDhaka, toPoint, type LngLat } from '../common/geo.js';
import type { Env } from '../config/env.js';
import { FileStorage } from '../uploads/storage.js';
import type { ListingEntity } from './listing.entity.js';
import { ListingPolicy } from './listing.policy.js';
import { toDetail, type ListingCard, type ListingDetail, type MapPoint } from './listing.views.js';
import { ListingsRepository, type ResolvedFilters } from './listings.repository.js';
import type {
  CreateListing,
  ListingFilters,
  MapListings,
  SearchListings,
  UpdateListing,
} from './listings.schemas.js';

@Injectable()
export class ListingsService {
  constructor(
    private readonly listings: ListingsRepository,
    private readonly areas: AreasService,
    private readonly authorization: AuthorizationService,
    private readonly context: AuthenticationContext,
    private readonly config: ConfigService<Env, true>,
    private readonly storage: FileStorage,
  ) {}

  private async resolveFilters(f: ListingFilters): Promise<ResolvedFilters> {
    const { area, ...rest } = f;
    if (!area?.length) return rest;
    const areaIds = await this.areas.idsForSlugs(area);
    // Unknown slugs only: match nothing rather than everything.
    return { ...rest, areaIds: areaIds.length ? areaIds : [-1] };
  }

  async search(query: SearchListings): Promise<Page<ListingCard>> {
    const { sort, limit, cursor, ...filters } = query;
    return this.listings.search(await this.resolveFilters(filters), sort, limit, cursor);
  }

  async mapPoints(query: MapListings): Promise<MapPoint[]> {
    const { limit, ...filters } = query;
    return this.listings.mapPoints(await this.resolveFilters(filters), limit);
  }

  async findOne(id: string): Promise<ListingDetail> {
    const listing = await this.listings.findById(id);
    // Hidden listings answer 404, not 403: their existence isn't public.
    if (!listing || !(await this.authorization.can(ListingPolicy, 'view', this.context.user, listing))) {
      throw new NotFoundException('Listing not found');
    }
    return toDetail(listing);
  }

  async mine(page: number, pageSize: number): Promise<Paginated<ListingCard>> {
    const { items, total } = await this.listings.findByOwner(this.context.requireUser().id, skipFor(page, pageSize), pageSize);
    return paginated(items, total, page, pageSize);
  }

  /** User-posted photos must be ours (uploaded and re-encoded): no hotlinked or tracking images. */
  private checkImages(images: string[] | undefined) {
    if (!images?.length) return;
    if (images.some((url) => !this.storage.owns(url))) {
      throw new BadRequestException('Upload photos with the photo uploader');
    }
  }

  async create(body: CreateListing): Promise<ListingDetail> {
    const user = this.context.requireUser();
    this.checkImages(body.images);
    const placement = await this.placement(body.areaId, body.location);
    const isAdmin = user.role === 'admin';
    const requireApproval = this.config.get('LISTINGS_REQUIRE_APPROVAL', { infer: true });

    const { areaId: _areaId, location: _location, ...fields } = body;
    const listing = await this.listings.insert({
      ...fields,
      ...placement,
      ownerId: user.id,
      origin: isAdmin ? 'admin' : 'user',
      status: isAdmin || !requireApproval ? 'active' : 'pending',
      postedAt: new Date(),
    });
    return toDetail(listing);
  }

  async update(id: string, body: UpdateListing): Promise<ListingDetail> {
    const user = this.context.requireUser();
    const listing = await this.listings.findById(id);
    if (!listing) throw new NotFoundException('Listing not found');
    await this.authorization.authorize(ListingPolicy, 'edit', user, listing);

    this.checkImages(body.images);
    if (body.status === 'active' && listing.status !== 'rented' && user.role !== 'admin') {
      throw new BadRequestException('Only a rented listing can be re-opened');
    }

    const { areaId, location, ...fields } = body;
    const changes: DeepPartial<ListingEntity> = { ...fields };
    if (areaId !== undefined || location !== undefined) {
      Object.assign(
        changes,
        await this.placement(areaId ?? listing.areaId ?? undefined, location ?? null),
      );
    }
    const updated = await this.listings.update(id, changes);
    if (!updated) throw new NotFoundException('Listing not found');
    return toDetail(updated);
  }

  async remove(id: string): Promise<void> {
    const user = this.context.requireUser();
    const listing = await this.listings.findById(id);
    if (!listing) throw new NotFoundException('Listing not found');
    await this.authorization.authorize(ListingPolicy, 'edit', user, listing);
    if (!(await this.listings.delete(id))) throw new NotFoundException('Listing not found');
  }

  /**
   * Where the listing goes on the map. An exact pin wins (its area is looked
   * up if not given); otherwise the pin sits on the area's centre and the map
   * shows the area's boundary instead of a precise spot.
   */
  private async placement(
    areaId: number | undefined,
    location: LngLat | null | undefined,
  ): Promise<Pick<ListingEntity, 'areaId' | 'location' | 'locationPrecision'>> {
    if (location) {
      if (!isInsideDhaka(location)) throw new BadRequestException('The pin must be inside Dhaka');
      const resolvedArea = areaId ?? (await this.areas.containing(location));
      return { areaId: resolvedArea, location: toPoint(location), locationPrecision: 'exact' };
    }
    if (areaId === undefined) throw new BadRequestException('Choose an area or drop a pin');
    const area = await this.areas.findRef(areaId);
    if (!area) throw new BadRequestException('Unknown area');
    return { areaId, location: toPoint(area.center), locationPrecision: 'area' };
  }
}
