import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';
import { AreaEntity } from '../areas/area.entity.js';
import { RefreshTokenEntity, RevokedFamilyEntity } from '../auth/refresh-token.entity.js';
import { ListingEntity } from '../listings/listing.entity.js';
import { ScrapeSourceEntity } from '../scraper/scrape-source.entity.js';
import { UserEntity } from '../users/user.entity.js';

export const ENTITIES = [
  UserEntity,
  AreaEntity,
  ListingEntity,
  ScrapeSourceEntity,
  RefreshTokenEntity,
  RevokedFamilyEntity,
];

/**
 * Options shared by the Nest app (TypeOrmModule) and the TypeORM CLI
 * (data-source.ts), so both see the same entities and migrations.
 */
export function buildDataSourceOptions(env: {
  DATABASE_URL: string;
  DB_LOGGING?: boolean;
}): DataSourceOptions {
  return {
    type: 'postgres',
    url: env.DATABASE_URL,
    entities: ENTITIES,
    // Compiled migrations next to this file: dist/database/migrations/*.js
    migrations: [join(import.meta.dirname, 'migrations', '*.js')],
    synchronize: false,
    logging: env.DB_LOGGING ? ['query', 'error'] : ['error'],
    extra: { max: 20 },
  };
}
