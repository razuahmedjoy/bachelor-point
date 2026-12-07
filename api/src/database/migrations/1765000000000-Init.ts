import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1765000000000 implements MigrationInterface {
  name = 'Init1765000000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE EXTENSION IF NOT EXISTS postgis`);
    await q.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);

    await q.query(`
      CREATE TABLE users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email varchar(254) NOT NULL,
        password_hash text NOT NULL,
        name varchar(100) NOT NULL,
        phone varchar(20),
        role varchar(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
        status varchar(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'banned')),
        preferred_locale varchar(5) NOT NULL DEFAULT 'bn',
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_email" UNIQUE (email)
      )`);

    await q.query(`
      CREATE TABLE areas (
        id serial PRIMARY KEY,
        slug varchar(80) NOT NULL UNIQUE,
        name_en varchar(100) NOT NULL,
        name_bn varchar(100) NOT NULL,
        aliases text[] NOT NULL DEFAULT '{}',
        center geometry(Point, 4326) NOT NULL,
        boundary geometry(MultiPolygon, 4326) NOT NULL,
        boundary_source varchar(20) NOT NULL DEFAULT 'approximate',
        sort_order int NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`CREATE INDEX "IDX_areas_boundary" ON areas USING GIST (boundary)`);

    await q.query(`
      CREATE TABLE scrape_sources (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(100) NOT NULL,
        adapter varchar(40) NOT NULL,
        base_url text NOT NULL,
        config jsonb NOT NULL DEFAULT '{}',
        enabled boolean NOT NULL DEFAULT false,
        auto_publish boolean NOT NULL DEFAULT false,
        last_run_at timestamptz,
        last_run_status varchar(20),
        last_run_stats jsonb,
        last_error text,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);

    await q.query(`
      CREATE TABLE listings (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        title varchar(200) NOT NULL,
        description text NOT NULL DEFAULT '',
        type varchar(20) NOT NULL CHECK (type IN ('seat', 'room', 'flat', 'sublet')),
        gender_preference varchar(10) NOT NULL DEFAULT 'any' CHECK (gender_preference IN ('male', 'female', 'any')),
        tenant_type varchar(20) NOT NULL DEFAULT 'any' CHECK (tenant_type IN ('student', 'job_holder', 'any')),
        rent int NOT NULL CHECK (rent >= 0),
        deposit int CHECK (deposit >= 0),
        available_from date,
        bedrooms smallint,
        bathrooms smallint,
        furnished boolean NOT NULL DEFAULT false,
        amenities text[] NOT NULL DEFAULT '{}',
        images text[] NOT NULL DEFAULT '{}',
        contact_name varchar(100),
        contact_phone varchar(20),
        address text,
        area_id int REFERENCES areas(id) ON DELETE SET NULL,
        location geometry(Point, 4326),
        location_precision varchar(10) NOT NULL DEFAULT 'area' CHECK (location_precision IN ('exact', 'area')),
        status varchar(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'rejected', 'rented', 'expired')),
        origin varchar(20) NOT NULL DEFAULT 'user' CHECK (origin IN ('user', 'scraped', 'admin')),
        owner_id uuid REFERENCES users(id) ON DELETE CASCADE,
        source_id uuid REFERENCES scrape_sources(id) ON DELETE SET NULL,
        external_id varchar(500),
        source_url text,
        posted_at timestamptz NOT NULL DEFAULT now(),
        views int NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`CREATE INDEX "IDX_listings_location" ON listings USING GIST (location)`);
    await q.query(`CREATE INDEX "IDX_listings_status_posted" ON listings (status, posted_at DESC, id DESC)`);
    await q.query(`CREATE INDEX "IDX_listings_status_rent" ON listings (status, rent, id)`);
    await q.query(`CREATE INDEX "IDX_listings_area_status" ON listings (area_id, status)`);
    await q.query(`CREATE INDEX "IDX_listings_owner" ON listings (owner_id, created_at DESC)`);
    await q.query(`CREATE UNIQUE INDEX "UQ_listings_source_external" ON listings (source_id, external_id) WHERE source_id IS NOT NULL`);
    await q.query(`CREATE INDEX "IDX_listings_title_trgm" ON listings USING GIN (title gin_trgm_ops)`);

    await q.query(`
      CREATE TABLE auth_refresh_tokens (
        id varchar(128) PRIMARY KEY,
        family_id varchar(128) NOT NULL,
        user_id varchar(64) NOT NULL,
        created_at timestamptz NOT NULL,
        expires_at timestamptz NOT NULL,
        family_expires_at timestamptz NOT NULL,
        used_at timestamptz,
        claims jsonb
      )`);
    await q.query(`CREATE INDEX "IDX_refresh_family" ON auth_refresh_tokens (family_id)`);
    await q.query(`CREATE INDEX "IDX_refresh_user" ON auth_refresh_tokens (user_id)`);
    await q.query(`CREATE INDEX "IDX_refresh_family_expires" ON auth_refresh_tokens (family_expires_at)`);

    await q.query(`
      CREATE TABLE auth_revoked_families (
        family_id varchar(128) PRIMARY KEY,
        revoked_at timestamptz NOT NULL,
        family_expires_at timestamptz
      )`);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE IF EXISTS auth_revoked_families`);
    await q.query(`DROP TABLE IF EXISTS auth_refresh_tokens`);
    await q.query(`DROP TABLE IF EXISTS listings`);
    await q.query(`DROP TABLE IF EXISTS scrape_sources`);
    await q.query(`DROP TABLE IF EXISTS areas`);
    await q.query(`DROP TABLE IF EXISTS users`);
  }
}
