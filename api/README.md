# Bachelor Dhaka API

NestJS 12 REST API for Bachelor Dhaka: listings, Dhaka areas, accounts, admin and the scraper bot. PostgreSQL + PostGIS (TypeORM), Redis (BullMQ). See the [project README](../README.md) for the big picture.

## Run

```bash
docker compose -f ../docker-compose.yml up -d   # Postgres :5433, Redis :6380
cp .env.example .env                             # set JWT_SECRET and ADMIN_PASSWORD
pnpm install
pnpm seed          # migrations + admin + demo listings
pnpm start:dev     # http://localhost:4000, Swagger at /docs
```

| Script | |
| --- | --- |
| `pnpm start:dev` | Watch mode |
| `pnpm build` / `pnpm start:prod` | Compile / run `dist/main.js` |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm test:e2e` | E2E tests against the local database |
| `pnpm lint` | oxlint (type-aware) |
| `pnpm migration:run` / `migration:revert` | Apply / undo migrations |
| `pnpm migration:generate src/database/migrations/Name` | Generate from entity changes |
| `pnpm seed` | Admin account + demo listings (safe to re-run) |

## Layout

```
src/
├── main.ts, app.module.ts     bootstrap, global modules (config, DB, queue, auth, rate limit)
├── config/env.ts              every env variable, validated at startup
├── database/                  TypeORM options, data source (CLI), migrations, seeds (Dhaka areas)
├── auth/                      sign-up/in, JWT provider, refresh-token store (Postgres), AdminPolicy
├── users/                     user entity, repository, /me
├── areas/                     areas + GeoJSON boundaries
├── listings/                  search, map pins, CRUD, ownership policy
├── admin/                     stats, moderation, user management
├── scraper/                   sources, adapters, polite fetcher, normaliser, BullMQ worker, schedule
├── uploads/                   photo upload: sharp re-encode (EXIF stripped), FileStorage (Cloudinary | local disk)
└── health/                    /health (liveness), /ready (database)
```

## API overview (prefix `/v1`)

| Route | Access |
| --- | --- |
| `GET /areas`, `GET /areas/geojson` | public |
| `GET /listings` (filters: `area,type,gender,tenant,minRent,maxRent,bbox,q,maxAgeDays,sort,cursor,limit`) | public |
| `GET /listings/map` (same filters, compact pins) | public |
| `GET /listings/:id` | public (owner/admin for unpublished) |
| `POST /listings`, `PATCH/DELETE /listings/:id`, `GET /listings/mine` | signed in (owner) |
| `POST /auth/register`, `/auth/token`, `/auth/token/refresh`, `/auth/token/revoke` | public |
| `GET/PATCH /me`, `POST /me/password` | signed in |
| `POST /uploads/listing-photo` (multipart `file`, max 10 MB) | signed in |
| `/admin/*`, `/admin/scraper/*` | admin |

Errors use Nest's shape `{ statusCode, message, error }`. Lists use cursor paging (`nextCursor`).

## Conventions

Native ESM (relative imports end in `.js`), one module per feature, controllers only do HTTP, Zod schemas validate every input, services map entities to response types (never return entities), queries are scoped by owner in SQL. See `AGENTS.md` for framework notes.
