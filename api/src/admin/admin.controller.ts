import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '../auth/admin.policy.js';
import type { Paginated } from '../common/pagination.js';
import { uuidParam } from '../common/schemas.js';
import type { AdminListingView } from '../listings/listing.views.js';
import type { User } from '../users/user.entity.js';
import {
  adminListingsQuerySchema,
  adminUsersQuerySchema,
  moderateListingSchema,
  updateUserSchema,
  type AdminListingsQuery,
  type AdminUsersQuery,
  type ModerateListing,
  type UpdateUser,
} from './admin.schemas.js';
import { AdminService, type AdminStats } from './admin.service.js';

@ApiTags('admin')
@ApiBearerAuth()
@Can(AdminPolicy, 'access')
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('stats')
  stats(): Promise<AdminStats> {
    return this.admin.stats();
  }

  @Get('listings')
  listings(@Query({ schema: adminListingsQuerySchema }) query: AdminListingsQuery): Promise<Paginated<AdminListingView>> {
    return this.admin.listListings(query);
  }

  @Patch('listings/:id')
  moderate(
    @Param('id', { schema: uuidParam }) id: string,
    @Body({ schema: moderateListingSchema }) body: ModerateListing,
  ): Promise<AdminListingView> {
    return this.admin.moderate(id, body);
  }

  @Delete('listings/:id')
  @HttpCode(204)
  removeListing(@Param('id', { schema: uuidParam }) id: string): Promise<void> {
    return this.admin.removeListing(id);
  }

  @Get('users')
  users(@Query({ schema: adminUsersQuerySchema }) query: AdminUsersQuery): Promise<Paginated<User>> {
    return this.admin.searchUsers(query);
  }

  @Patch('users/:id')
  updateUser(
    @Param('id', { schema: uuidParam }) id: string,
    @Body({ schema: updateUserSchema }) body: UpdateUser,
  ): Promise<User> {
    return this.admin.updateUser(id, body);
  }
}
