# Bachelor Dhaka · ব্যাচেলর ঢাকা

Helping bachelors (students and job holders) who move to Dhaka find a place to live: seats, rooms, sublets and flats on a map, in Bangla and English. Housing is the first problem it tackles; the structure is meant to grow into other everyday problems bachelors face.

```
bachelor-dhaka/
├── api/                 NestJS 12 REST API  (its own repo)
├── web/                 Next.js 16 website  (its own repo)
└── docker-compose.yml   PostgreSQL 17 + PostGIS, Redis (local development)
```

`api/` and `web/` are independent projects (each has its own `package.json`, lockfile and README) so they can live in separate repositories. They talk only over HTTP.

## Quick start

Requirements: Node 22+, pnpm, Docker.

```bash
# 1. Database (PostGIS) on :5433 and Redis on :6380
docker compose up -d

# 2. API on :4000
cd api
cp .env.example .env          # set JWT_SECRET (openssl rand -base64 32), ADMIN_PASSWORD, CLOUDINARY_* keys
pnpm install
pnpm seed                     # migrations + Dhaka areas + admin account + 160 demo listings
pnpm start:dev                # Swagger UI: http://localhost:4000/docs

# 3. Website on :3000
cd ../web
cp .env.example .env.local
pnpm install
pnpm dev                      # http://localhost:3000
```

Sign in at `/en/login` with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `api/.env` to reach the admin panel (`/en/admin`).

## Stack and why

| Concern | Choice | Why |
| --- | --- | --- |
| Website | **Next.js 16** (App Router, Cache Components) | Pages are server-rendered and prerendered as a static shell, with live data streamed in: good for SEO and fast on slow mobile networks. Translations and most UI never ship as JavaScript. |
| Map | **MapLibre GL** + **OpenFreeMap** vector tiles (OpenStreetMap data) | Free, no API key, no usage fees. Three looks: **Dark** (default), **Detailed** (buildings, bus stops, schools, shops) and **Light**; visitors switch on the map and the choice is remembered. Vector tiles stay sharp at every zoom and can be restyled; Leaflet would mean raster tiles (blurrier, fixed look) and DOM markers that slow down with hundreds of pins. The map code loads only when a map is on screen. |
| Photos | **Cloudinary** (signed uploads) + **sharp** | Every photo is re-encoded on our server first: rotated, resized to 1600 px WebP and **stripped of EXIF/GPS** (phone photos carry the owner's home location). Cloudinary stores it and generates thumbnails on the fly from the URL (smart crop, AVIF/WebP per browser). Falls back to local disk when the Cloudinary keys aren't set. |
| API | **NestJS 12** (ESM, Zod validation, first-party auth/authorization, throttling, Swagger, health checks) | Modular, typed, industry-standard structure that grows feature by feature. |
| Database | **PostgreSQL + PostGIS** (TypeORM, hand-written migrations) | Geospatial queries are the core of the product: pins inside the visible map, point-in-area lookups, area boundaries. PostGIS does these with indexes; MongoDB's geo support is narrower and relational data (users, listings, areas, moderation, later bookings/payments/reviews) fits Postgres better. JSONB is there for flexible data. |
| Background jobs | **BullMQ** on Redis + `@nestjs/schedule` | The scraper bot runs as queued, retried, rate-limited jobs. |

## How the main features work

- **Map search.** `GET /v1/listings/map?bbox=…` returns tiny pins (id, rent, type, position) for the visible box, refetched as the map moves. Pins are price pills with the property-type icon (bed = seat, door = room, house = flat, key = sublet); nearby ones cluster.
- **Exact location vs "somewhere in this area".** A listing with an exact pin shows a solid green pill. A listing with only an area (most scraped ads) is placed at the area's centre, drawn as a hollow `~` pill, and hovering or opening it outlines the whole area instead of pretending to know the spot.
- **Dhaka area filters.** 43 neighbourhoods seeded with English and Bangla names and alternate spellings (`api/src/database/seeds/dhaka-areas.ts`). Boundaries start as approximate circles; replace them with real OpenStreetMap boundaries later without changing any code.
- **Listing age.** Up to 2 days: green "Today/Yesterday". Up to 7 days: neutral "N days ago". Older than 7 days: amber "N days old", faded card and grey pin, so fresh listings get the attention. Thresholds are in `web/src/theme/index.ts`.
- **Bangla and English.** Every page exists at `/bn/…` and `/en/…` (Bangla is the default, chosen from the browser otherwise), with `hreflang` alternates. Numbers and rents render in Bangla digits on Bangla pages. Text lives in `web/src/i18n/dictionaries/{bn,en}.json`.
- **Anyone can post.** Sign up, post a room with photos (drag & drop, up to 10, first is the cover) and an optional map pin. Posting without a photo asks once, since listings with photos get far more calls. Listings without photos show a placeholder for their type. With `LISTINGS_REQUIRE_APPROVAL=true` (default) posts wait for an admin.
- **Account.** "My account" has a compact table of your listings (mark rented, re-open, delete) and a profile tab (name, phone, language, password; changing the password signs out other devices).
- **Listing page.** Photo gallery, and in the sidebar a map card (exact pin or area outline) with "Open in Google Maps"/OpenStreetMap links, above the price and contact card.
- **Admin panel** (`/{lang}/admin`): overview stats, review queue (approve, reject, set area, delete), users (make admin, ban), bot sources and post import. Only admins get past the API's `AdminPolicy`; others see a 404.
- **Source tracking (admin only).** Every scraped or imported listing records where it came from: the bot source, or the website of a pasted post (e.g. facebook.com). The overview lists listings per source, the queue can be filtered by source, and each bot source shows how many listings it produced. The public API and pages never reveal the source.

## The scraper bot

`api/src/scraper/` collects listings from configured sources every 6 hours (when `SCRAPER_ENABLED=true` in `api/.env`) or on demand from the admin panel ("Run now"). Only new ads are fetched: the bot skips detail pages of ads it already has.

- **Adapters** read one kind of site. Built in:
  - `bashavara`: basha-vara.com through its public WordPress API (one request per run).
  - `thetolet`: thetolet.com's Dhaka list (`/bd/property-list/dhaka`), bachelor and sublet categories.
  - `toletbd`: toletbd.app's bachelor and sublet lists (schema.org data on each page).
  - `selector`: any server-rendered site, configured with CSS selectors from the admin panel (no code).
- **What the bot keeps** (`IngestOptions.fromBot`): only ads in a known Dhaka area (58 areas, including broad "Mirpur" and "Gulshan"), posted in the last 45 days (`maxAgeDays` in a source's config), with a rent, and not family-only or "looking for a room" posts. It never stores phone numbers (two of these sites keep owners' contacts behind their own login, and phone numbers in descriptions are masked) and never copies photos (they belong to the landlords).
- **Polite by design**: identifies itself with a User-Agent, obeys `robots.txt` and its `Crawl-delay`, waits between requests, runs one job at a time, and never re-imports the same ad.
- **Normaliser** (`scraper/normalizer/`, unit-tested) reads free text in Bangla and English: rent (`ভাড়া ৫,৫০০ টাকা`, `12k`), type (seat/room/flat/sublet), who it's for, phone number and area.
- Scraped ads go to the review queue unless the source is set to publish automatically.

**Facebook:** scraping Facebook groups breaks Meta's terms and gets accounts blocked, so the bot does not do it. Instead, the admin panel's **Import a post** box takes the text of a Facebook/WhatsApp ad and runs it through the same normaliser into the review queue. Only add sources whose terms allow automated collection.

## Theming: one place to change the look

`web/src/theme/` holds the whole design:

- `tokens.css`: every color (brand greens, surfaces, text, age labels, map pins), radius and shadow. Tailwind utilities (`bg-brand-600`, `text-ink`, …) and the map both read from here.
- `fonts.ts`: Plus Jakarta Sans (Latin) + Hind Siliguri (Bangla), self-hosted at build time.
- `index.ts`: age thresholds, map style URL, Dhaka bounds.

## Security notes

- Passwords hashed with scrypt; sign-in takes the same time for unknown emails (no account enumeration).
- 15-minute access tokens + rotating refresh tokens stored hashed in Postgres; reusing a refresh token revokes the whole session family.
- Tokens live in **httpOnly cookies** set by the website's server, never in browser JavaScript. Next's proxy renews them silently.
- Rate limiting (per user when signed in, per IP otherwise; sign-in endpoints tighter), Helmet headers, strict CORS, request validation on every endpoint.

## Deployment and CI/CD

- **API**: your own server: pm2 behind nginx (HTTPS via Let's Encrypt), PostgreSQL + PostGIS and Redis; see [deploy/README.md](deploy/README.md).
- **Website**: Vercel, project root `web/`.
- **Flow**: work on a branch → open a pull request → CI runs (lint, typecheck, tests, builds) and Vercel posts a preview link → merge to `main` → Vercel deploys the site and, once CI is green, GitHub Actions builds the API and releases it on the server (migrations, health check, automatic rollback).

## Still to do

- Real area boundaries from OpenStreetMap.
- Phone/email verification, reporting fake listings, auto-expiring old listings.
- Rate-limit storage in Redis when running several API instances.
- Self-host map tiles or use a paid tile plan if traffic grows (OpenFreeMap is free but best-effort).
