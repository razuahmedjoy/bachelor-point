import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '../auth/admin.policy.js';
import { uuidParam } from '../common/schemas.js';
import type { ScrapeSourceEntity } from './scrape-source.entity.js';
import {
  createSourceSchema,
  importTextSchema,
  updateSourceSchema,
  type CreateSource,
  type ImportText,
  type UpdateSource,
} from './scraper.schemas.js';
import { ScraperService } from './scraper.service.js';

@ApiTags('admin / scraper')
@ApiBearerAuth()
@Can(AdminPolicy, 'access')
@Controller('admin/scraper')
export class ScraperController {
  constructor(private readonly scraper: ScraperService) {}

  @Get('adapters')
  adapters(): string[] {
    return this.scraper.adapterKeys();
  }

  @Get('sources')
  list() {
    return this.scraper.list();
  }

  @Post('sources')
  create(@Body({ schema: createSourceSchema }) body: CreateSource): Promise<ScrapeSourceEntity> {
    return this.scraper.create(body);
  }

  @Patch('sources/:id')
  update(
    @Param('id', { schema: uuidParam }) id: string,
    @Body({ schema: updateSourceSchema }) body: UpdateSource,
  ): Promise<ScrapeSourceEntity> {
    return this.scraper.update(id, body);
  }

  @Delete('sources/:id')
  @HttpCode(204)
  remove(@Param('id', { schema: uuidParam }) id: string): Promise<void> {
    return this.scraper.remove(id);
  }

  @Post('sources/:id/run')
  @HttpCode(202)
  run(@Param('id', { schema: uuidParam }) id: string): Promise<{ jobId: string }> {
    return this.scraper.runNow(id);
  }

  @Post('import-text')
  importText(@Body({ schema: importTextSchema }) body: ImportText) {
    return this.scraper.importText(body);
  }
}
