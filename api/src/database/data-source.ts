/**
 * Entry point for the TypeORM CLI (migrations), run on the compiled output:
 *   pnpm migration:run      -> typeorm migration:run -d dist/database/data-source.js
 *   pnpm migration:generate src/database/migrations/AddSomething
 * Reads DATABASE_URL from the environment (`node --env-file=.env`).
 */
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from './typeorm.options.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');

export default new DataSource(buildDataSourceOptions({ DATABASE_URL: url }));
