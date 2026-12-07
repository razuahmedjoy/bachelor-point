import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export interface ScrapeRunStats {
  fetched: number;
  created: number;
  skipped: number;
  failed: number;
}

/** A website the bot collects listings from, configured by an admin. */
@Entity({ name: 'scrape_sources' })
export class ScrapeSourceEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  /** Which adapter reads this site (see scraper/adapters). */
  @Column({ type: 'varchar', length: 40 })
  adapter: string;

  @Column({ name: 'base_url', type: 'text' })
  baseUrl: string;

  /** Adapter-specific settings, e.g. CSS selectors for the 'selector' adapter. */
  @Column({ type: 'jsonb', default: () => "'{}'" })
  config: Record<string, any>;

  @Column({ type: 'boolean', default: false })
  enabled: boolean;

  /** Publish scraped listings immediately instead of queueing them for review. */
  @Column({ name: 'auto_publish', type: 'boolean', default: false })
  autoPublish: boolean;

  @Column({ name: 'last_run_at', type: 'timestamptz', nullable: true })
  lastRunAt: Date | null;

  @Column({ name: 'last_run_status', type: 'varchar', length: 20, nullable: true })
  lastRunStatus: 'success' | 'failed' | 'blocked' | null;

  @Column({ name: 'last_run_stats', type: 'jsonb', nullable: true })
  lastRunStats: ScrapeRunStats | null;

  @Column({ name: 'last_error', type: 'text', nullable: true })
  lastError: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
