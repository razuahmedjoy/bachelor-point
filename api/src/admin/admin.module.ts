import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AreaEntity } from '../areas/area.entity.js';
import { ListingEntity } from '../listings/listing.entity.js';
import { UsersModule } from '../users/users.module.js';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([ListingEntity, AreaEntity]), UsersModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
