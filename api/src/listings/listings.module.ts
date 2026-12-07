import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AreasModule } from '../areas/areas.module.js';
import { UploadsModule } from '../uploads/uploads.module.js';
import { ListingEntity } from './listing.entity.js';
import { ListingPolicy } from './listing.policy.js';
import { ListingsController } from './listings.controller.js';
import { ListingsRepository } from './listings.repository.js';
import { ListingsService } from './listings.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([ListingEntity]), AreasModule, UploadsModule],
  controllers: [ListingsController],
  providers: [ListingsService, ListingsRepository, ListingPolicy],
  exports: [ListingsRepository],
})
export class ListingsModule {}
