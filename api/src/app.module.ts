import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { TerminusModule } from '@nestjs/terminus';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminModule } from './admin/admin.module.js';
import { AreasModule } from './areas/areas.module.js';
import { AuthModule } from './auth/auth.module.js';
import { validateEnv, type Env } from './config/env.js';
import { buildDataSourceOptions } from './database/typeorm.options.js';
import { HealthController } from './health/health.controller.js';
import { ListingsModule } from './listings/listings.module.js';
import { ObserveModule } from './observe.js';
import { RateLimitModule } from './rate-limit.module.js';
import { ScraperModule } from './scraper/scraper.module.js';
import { UploadsModule } from './uploads/uploads.module.js';
import { UsersModule } from './users/users.module.js';

function redisConnection(url: string) {
  const u = new URL(url);
  return {
    host: u.hostname,
    port: Number(u.port || 6379),
    username: u.username || undefined,
    password: u.password ? decodeURIComponent(u.password) : undefined,
    db: u.pathname.length > 1 ? Number(u.pathname.slice(1)) : 0,
    tls: u.protocol === 'rediss:' ? {} : undefined,
  };
}

@Module({
  imports: [
    // Observe first, so jobs still running at shutdown are reported. Off outside production.
    ObserveModule.forRoot({
      enabled: process.env.NODE_ENV === 'production' && !!process.env.OBSERVE_APP_KEY,
      appKey: process.env.OBSERVE_APP_KEY ?? '',
      appSecret: process.env.OBSERVE_APP_SECRET ?? '',
      serviceId: 'bachelor-dhaka-api',
      http: { ignore: ['/health', '/ready'] },
    }),
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        ...buildDataSourceOptions({
          DATABASE_URL: config.get('DATABASE_URL', { infer: true }),
          DB_LOGGING: config.get('DB_LOGGING', { infer: true }),
        }),
        migrationsRun: config.get('DB_MIGRATIONS_RUN', { infer: true }),
      }),
    }),

    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        connection: redisConnection(config.get('REDIS_URL', { infer: true })),
        prefix: 'bd',
      }),
    }),
    ScheduleModule.forRoot(),

    // Authentication before authorization: its guard sets the user that policies read.
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        accessToken: {
          key: config.get('JWT_SECRET', { infer: true }),
          ttl: config.get('ACCESS_TOKEN_TTL', { infer: true }),
          issuer: 'bachelor-dhaka',
        },
        refreshToken: {
          ttl: config.get('REFRESH_TOKEN_TTL', { infer: true }),
          absoluteTtl: '90d',
        },
      }),
    }),
    AuthorizationModule.forRoot(),
    RateLimitModule,
    TerminusModule.forRoot({ gracefulShutdownTimeoutMs: 1000 }),

    UsersModule,
    AuthModule,
    AreasModule,
    ListingsModule,
    AdminModule,
    ScraperModule,
    UploadsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
