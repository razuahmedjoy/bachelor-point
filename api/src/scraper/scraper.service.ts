import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import type { Queue } from 'bullmq';
import { createHash } from 'node:crypto';
import { Repository } from 'typeorm';
import type { Env } from '../config/env.js';
import { SOURCE_ADAPTERS, type SourceAdapter } from './adapters/source-adapter.js';
import { IngestService, type IngestResult } from './ingest.service.js';
import { ScrapeSourceEntity } from './scrape-source.entity.js';
import { SCRAPER_QUEUE, type ScrapeJobData } from './scraper.constants.js';
import type { CreateSource, ImportText, UpdateSource } from './scraper.schemas.js';

const SIX_HOURS = 6 * 60 * 60 * 1000;

@Injectable()
export class ScraperService {
  private readonly logger = new Logger(ScraperService.name);

  constructor(
    @InjectRepository(ScrapeSourceEntity) private readonly sources: Repository<ScrapeSourceEntity>,
    @InjectQueue(SCRAPER_QUEUE) private readonly queue: Queue<ScrapeJobData>,
    @Inject(SOURCE_ADAPTERS) private readonly adapters: SourceAdapter[],
    private readonly ingest: IngestService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  adapterKeys(): string[] {
    return this.adapters.map((a) => a.key);
  }

  /** Sources with how many listings each has produced (admin "where did this come from" view). */
  async list(): Promise<Array<ScrapeSourceEntity & { listings: { total: number; active: number; pending: number } }>> {
    const [sources, counts] = await Promise.all([
      this.sources.find({ order: { createdAt: 'DESC' } }),
      this.sources.query(`
        SELECT source_id AS id, count(*)::int AS total,
               count(*) FILTER (WHERE status = 'active')::int AS active,
               count(*) FILTER (WHERE status = 'pending')::int AS pending
        FROM listings WHERE source_id IS NOT NULL GROUP BY source_id`) as Promise<
        Array<{ id: string; total: number; active: number; pending: number }>
      >,
    ]);
    const byId = new Map(counts.map((c) => [c.id, c]));
    return sources.map((s) => {
      const c = byId.get(s.id);
      return Object.assign(s, { listings: { total: c?.total ?? 0, active: c?.active ?? 0, pending: c?.pending ?? 0 } });
    });
  }

  async create(body: CreateSource): Promise<ScrapeSourceEntity> {
    this.checkAdapterConfig(body.adapter, body.config);
    return this.sources.save(this.sources.create(body));
  }

  async update(id: string, body: UpdateSource): Promise<ScrapeSourceEntity> {
    const current = await this.sources.findOneBy({ id });
    if (!current) throw new NotFoundException('Source not found');
    if (body.adapter !== undefined || body.config !== undefined) {
      this.checkAdapterConfig(body.adapter ?? current.adapter, body.config ?? current.config);
    }
    await this.sources.update({ id }, body);
    return (await this.sources.findOneBy({ id }))!;
  }

  async remove(id: string): Promise<void> {
    const result = await this.sources.delete({ id });
    if (!result.affected) throw new NotFoundException('Source not found');
  }

  /** Queue a run now. The job id stops the same source being queued twice within a minute. */
  async runNow(id: string): Promise<{ jobId: string }> {
    if (!(await this.sources.existsBy({ id }))) throw new NotFoundException('Source not found');
    const job = await this.queue.add(
      'scrape',
      { sourceId: id },
      { jobId: `scrape-${id}-manual-${Math.floor(Date.now() / 60_000)}`, ...this.jobOptions() },
    );
    return { jobId: job.id! };
  }

  /** Every 6 hours, queue every enabled source. Job ids make this safe with several API instances. */
  @Cron(CronExpression.EVERY_6_HOURS, { name: 'scrape-all', timeZone: 'Asia/Dhaka' })
  async scheduleAll(): Promise<void> {
    if (!this.config.get('SCRAPER_ENABLED', { infer: true })) return;
    const sources = await this.sources.find({ where: { enabled: true }, select: { id: true } });
    const slot = Math.floor(Date.now() / SIX_HOURS);
    await this.queue.addBulk(
      sources.map((s) => ({
        name: 'scrape',
        data: { sourceId: s.id },
        opts: { jobId: `scrape-${s.id}-${slot}`, ...this.jobOptions() },
      })),
    );
    this.logger.log('Queued scheduled scrapes', { count: sources.length });
  }

  async importText(body: ImportText): Promise<{ result: IngestResult }> {
    const ctx = await this.ingest.areaContext();
    const result = await this.ingest.ingest(
      {
        externalId: body.sourceUrl ?? createHash('sha256').update(body.text).digest('hex').slice(0, 40),
        url: body.sourceUrl ?? null,
        title: null,
        text: body.text,
        priceText: null,
        locationText: null,
        postedAt: body.postedAt ? new Date(body.postedAt) : null,
        images: [],
      },
      { sourceId: null, autoPublish: false, fromBot: false },
      ctx,
    );
    return { result };
  }

  private jobOptions() {
    return {
      attempts: 3,
      backoff: { type: 'exponential' as const, delay: 60_000 },
      removeOnComplete: 100,
      removeOnFail: 200,
    };
  }

  private checkAdapterConfig(key: string, config: Record<string, unknown>) {
    const adapter = this.adapters.find((a) => a.key === key);
    if (!adapter) {
      throw new BadRequestException(`Unknown adapter "${key}". Available: ${this.adapterKeys().join(', ')}`);
    }
    try {
      adapter.validateConfig(config);
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }
  }
}
