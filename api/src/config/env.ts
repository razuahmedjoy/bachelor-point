import { z } from 'zod';

/**
 * Every environment variable the API reads, validated once at startup.
 * A missing or malformed value stops the app at boot, not at the first request.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),

  DATABASE_URL: z.string().url(),
  /** Apply pending migrations at startup. Keep true locally; in production run them as a release step. */
  DB_MIGRATIONS_RUN: z.stringbool().default(true),
  DB_LOGGING: z.stringbool().default(false),

  REDIS_URL: z.string().url().default('redis://localhost:6380'),

  /** HS256 secret, at least 32 bytes: `openssl rand -base64 32`. */
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL: z.string().default('30d'),

  /** Comma-separated list of browser origins allowed to call the API. */
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  THROTTLE_LIMIT: z.coerce.number().int().positive().default(120),

  /** When true, listings posted by users wait for an admin before they go live. */
  LISTINGS_REQUIRE_APPROVAL: z.stringbool().default(true),

  /** 'cloudinary' or 'local'. Default: cloudinary when its three values are set, else local. */
  STORAGE_DRIVER: z.enum(['local', 'cloudinary']).optional(),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  /** Folder (prefix) for this app's photos in the Cloudinary account. */
  CLOUDINARY_FOLDER: z.string().default('bachelor-dhaka'),

  /** Where uploaded photos are written (local disk driver). */
  UPLOADS_DIR: z.string().default('uploads'),
  /** Public base URL the photos are served from; listings only accept images under it. */
  PUBLIC_UPLOADS_URL: z.string().url().default('http://localhost:4000/uploads'),

  SCRAPER_ENABLED: z.stringbool().default(false),
  SCRAPER_USER_AGENT: z
    .string()
    .default('BachelorDhakaBot/0.1 (+https://bachelordhaka.com/bot)'),
  /** Delay between two requests to the same site, in milliseconds. */
  SCRAPER_REQUEST_DELAY_MS: z.coerce.number().int().min(500).default(2000),

  OBSERVE_APP_KEY: z.string().optional(),
  OBSERVE_APP_SECRET: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function storageDriver(env: Env): 'local' | 'cloudinary' {
  if (env.STORAGE_DRIVER) return env.STORAGE_DRIVER;
  return env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET ? 'cloudinary' : 'local';
}

export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  const env = parsed.data;
  if (
    storageDriver(env) === 'cloudinary' &&
    !(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET)
  ) {
    throw new Error('STORAGE_DRIVER=cloudinary needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET');
  }
  return env;
}
