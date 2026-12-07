import { Inject, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import type { Job } from 'bullmq';
import { DataSource, Repository } from 'typeorm';
import type { Env } from '../config/env.js';
import { SOURCE_ADAPTERS, type SourceAdapter } from './adapters/source-adapter.js';
import { IngestService } from './ingest.service.js';
import { PoliteFetcher, RobotsDisallowedError } from './polite-fetcher.js';
import { ScrapeSourceEntity, type ScrapeRunStats } from './scrape-source.entity.js';
import { SCRAPER_QUEUE, type ScrapeJobData } from './scraper.constants.js';

/** Runs one scrape of one source. Concurrency 1: be gentle with source sites. */
@Processor(SCRAPER_QUEUE, { concurrency: 1 })
export class ScraperProcessor extends WorkerHost {
  private readonly logger = new Logger(ScraperProcessor.name);

  constructor(
    @InjectRepository(ScrapeSourceEntity) private readonly sources: Repository<ScrapeSourceEntity>,
    @Inject(SOURCE_ADAPTERS) private readonly adapters: SourceAdapter[],
    private readonly ingest: IngestService,
    private readonly config: ConfigService<Env, true>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {
    super();
  }

  /** External ids already stored for a source, so adapters skip their detail pages. */
  private async knownIds(sourceId: string): Promise<Set<string>> {
    const rows: Array<{ external_id: string }> = await this.dataSource.query(
      `SELECT external_id FROM listings WHERE source_id = $1 AND external_id IS NOT NULL`,
      [sourceId],
    );
    return new Set(rows.map((r) => r.external_id));
  }

  async process(job: Job<ScrapeJobData>): Promise<ScrapeRunStats> {
    const source = await this.sources.findOneBy({ id: job.data.sourceId });
    if (!source) {
      this.logger.warn('Scrape source no longer exists', { sourceId: job.data.sourceId });
      return { fetched: 0, created: 0, skipped: 0, failed: 0 };
    }
    const adapter = this.adapters.find((a) => a.key === source.adapter);
    const stats: ScrapeRunStats = { fetched: 0, created: 0, skipped: 0, failed: 0 };

    try {
      if (!adapter) throw new Error(`No adapter named "${source.adapter}"`);
      const fetcher = new PoliteFetcher(
        this.config.get('SCRAPER_USER_AGENT', { infer: true }),
        this.config.get('SCRAPER_REQUEST_DELAY_MS', { infer: true }),
      );
      const ctx = await this.ingest.areaContext();
      const known = await this.knownIds(source.id);

      for await (const raw of adapter.fetchListings(source, fetcher.fetch, { isKnown: (id) => known.has(id) })) {
        stats.fetched++;
        try {
          const result = await this.ingest.ingest(
            raw,
            {
              sourceId: source.id,
              autoPublish: source.autoPublish,
              fromBot: true,
              // Only recent ads: source.config.maxAgeDays, default 45 days.
              maxAgeDays: typeof source.config.maxAgeDays === 'number' ? source.config.maxAgeDays : 45,
            },
            ctx,
          );
          if (result === 'created') stats.created++;
          else stats.skipped++;
        } catch (error) {
          stats.failed++;
          this.logger.warn('Could not store a scraped listing', {
            sourceId: source.id,
            externalId: raw.externalId,
            error: (error as Error).message,
          });
        }
      }

      await this.sources.update(
        { id: source.id },
        { lastRunAt: new Date(), lastRunStatus: 'success', lastRunStats: stats, lastError: null },
      );
      this.logger.log('Scrape finished', { sourceId: source.id, ...stats });
      return stats;
    } catch (error) {
      const blocked = error instanceof RobotsDisallowedError;
      await this.sources.update(
        { id: source.id },
        {
          lastRunAt: new Date(),
          lastRunStatus: blocked ? 'blocked' : 'failed',
          lastRunStats: stats,
          lastError: (error as Error).message.slice(0, 1000),
        },
      );
      // robots.txt said no: retrying won't change that.
      if (blocked) return stats;
      throw error;
    }
  }
}
