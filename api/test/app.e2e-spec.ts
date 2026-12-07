import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { existsSync } from 'node:fs';
import request from 'supertest';
import { App } from 'supertest/types.js';

// Needs the docker compose database (and Redis) running, with migrations applied.
if (existsSync('.env')) process.loadEnvFile('.env');
const { AppModule } = await import('./../src/app.module.js');

describe('API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('v1', { exclude: ['health', 'ready'] });
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health answers without touching the database', () =>
    request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' }));

  it('GET /v1/areas lists Dhaka areas publicly', async () => {
    const res = await request(app.getHttpServer()).get('/v1/areas').expect(200);
    expect(res.body.length).toBeGreaterThan(10);
    expect(res.body[0]).toMatchObject({ slug: expect.any(String), nameBn: expect.any(String) });
  });

  it('GET /v1/listings rejects an invalid filter with 400', () =>
    request(app.getHttpServer()).get('/v1/listings?type=castle').expect(400));

  it('admin routes need a signed-in admin', () =>
    request(app.getHttpServer()).get('/v1/admin/stats').expect(401));
});
