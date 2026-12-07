import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AreaEntity } from '../areas/area.entity.js';
import { ListingEntity } from '../listings/listing.entity.js';
import { BashaVaraAdapter } from './adapters/bashavara.adapter.js';
import { SelectorAdapter } from './adapters/selector.adapter.js';
import { TheToletAdapter } from './adapters/thetolet.adapter.js';
import { ToletBdAdapter } from './adapters/toletbd.adapter.js';
import { SOURCE_ADAPTERS } from './adapters/source-adapter.js';
import { IngestService } from './ingest.service.js';
import { ScrapeSourceEntity } from './scrape-source.entity.js';
import { SCRAPER_QUEUE } from './scraper.constants.js';
import { ScraperController } from './scraper.controller.js';
import { ScraperProcessor } from './scraper.processor.js';
import { ScraperService } from './scraper.service.js';

/** Register new site adapters here. */
const ADAPTERS = [SelectorAdapter, TheToletAdapter, BashaVaraAdapter, ToletBdAdapter];

@Module({
  imports: [
    TypeOrmModule.forFeature([ScrapeSourceEntity, ListingEntity, AreaEntity]),
    BullModule.registerQueue({ name: SCRAPER_QUEUE }),
  ],
  controllers: [ScraperController],
  providers: [
    ...ADAPTERS,
    {
      provide: SOURCE_ADAPTERS,
      useFactory: (...adapters: unknown[]) => adapters,
      inject: ADAPTERS,
    },
    IngestService,
    ScraperService,
    ScraperProcessor,
  ],
})
export class ScraperModule {}
