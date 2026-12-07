import { Controller, Get, Header } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiTags } from '@nestjs/swagger';
import { AreasService, type AreaSummary } from './areas.service.js';

@ApiTags('areas')
@Public()
@Controller('areas')
export class AreasController {
  constructor(private readonly areas: AreasService) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  list(): Promise<AreaSummary[]> {
    return this.areas.list();
  }

  /** Boundaries change rarely: cache for an hour. */
  @Get('geojson')
  @Header('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400')
  geojson(): Promise<unknown> {
    return this.areas.boundariesGeoJson();
  }
}
