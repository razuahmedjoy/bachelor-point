import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Authenticate, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Page } from '../common/cursor.js';
import type { Paginated } from '../common/pagination.js';
import { uuidParam } from '../common/schemas.js';
import { ListingPolicy } from './listing.policy.js';
import type { ListingCard, ListingDetail, MapPoint } from './listing.views.js';
import {
  createListingSchema,
  mapListingsSchema,
  myListingsSchema,
  searchListingsSchema,
  updateListingSchema,
  type CreateListing,
  type MapListings,
  type MyListingsQuery,
  type SearchListings,
  type UpdateListing,
} from './listings.schemas.js';
import { ListingsService } from './listings.service.js';

@ApiTags('listings')
@Controller('listings')
export class ListingsController {
  constructor(private readonly listings: ListingsService) {}

  // Static paths before ':id' (Express matches in declaration order).

  @Get()
  @Public()
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=120')
  search(@Query({ schema: searchListingsSchema }) query: SearchListings): Promise<Page<ListingCard>> {
    return this.listings.search(query);
  }

  /** Lightweight pins for the map: id, rent, type and position only. */
  @Get('map')
  @Public()
  @Header('Cache-Control', 'public, max-age=30, stale-while-revalidate=120')
  map(@Query({ schema: mapListingsSchema }) query: MapListings): Promise<MapPoint[]> {
    return this.listings.mapPoints(query);
  }

  @Get('mine')
  @ApiBearerAuth()
  @Can.Anyone()
  mine(@Query({ schema: myListingsSchema }) query: MyListingsQuery): Promise<Paginated<ListingCard>> {
    return this.listings.mine(query.page, query.pageSize);
  }

  @Get(':id')
  @Authenticate({ optional: true })
  @Can.Anyone()
  findOne(@Param('id', { schema: uuidParam }) id: string): Promise<ListingDetail> {
    return this.listings.findOne(id);
  }

  @Post()
  @ApiBearerAuth()
  @Can(ListingPolicy, 'create')
  create(@Body({ schema: createListingSchema }) body: CreateListing): Promise<ListingDetail> {
    return this.listings.create(body);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @Can.Anyone() // ownership is checked in the service, against the loaded listing
  update(
    @Param('id', { schema: uuidParam }) id: string,
    @Body({ schema: updateListingSchema }) body: UpdateListing,
  ): Promise<ListingDetail> {
    return this.listings.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiBearerAuth()
  @Can.Anyone()
  remove(@Param('id', { schema: uuidParam }) id: string): Promise<void> {
    return this.listings.remove(id);
  }
}
