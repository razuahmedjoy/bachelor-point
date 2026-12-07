# Bachelor Dhaka Web

Next.js 16 website for Bachelor Dhaka: map search, listing pages, posting, accounts and the admin panel, in Bangla (`/bn`) and English (`/en`). See the [project README](../README.md) for the big picture.

## Run

```bash
cp .env.example .env.local    # API URL, site URL, default map look (dark | detailed | light)
pnpm install
pnpm dev                      # http://localhost:3000 (needs the API on :4000)
```

| Script | |
| --- | --- |
| `pnpm dev` | Dev server |
| `pnpm build` / `pnpm start` | Production build / server |
| `pnpm lint` / `pnpm typecheck` | ESLint / TypeScript |

`predev`/`prebuild` copy MapLibre's web worker into `public/vendor/` (MapLibre v6 builds its worker URL at runtime, which bundlers can't follow).

## Layout

```
src/
├── theme/                  ← change the look here: tokens.css (colors, radii, shadows), fonts.ts, index.ts
├── i18n/                   locales, bn/en dictionaries, number/date/age formatting
├── proxy.ts                locale redirect, silent token refresh, sign-in gate for private pages
├── app/
│   ├── [lang]/             every page, per language
│   │   ├── page.tsx        home
│   │   ├── search/         list + map
│   │   ├── listings/[id]/  listing page (JSON-LD)
│   │   ├── listings/new/   post a room (map pin picker)
│   │   ├── dashboard/      my account: listings table
│   │   ├── account/        my account: profile and password
│   │   ├── admin/          admin panel
│   │   └── (auth)/         login, register, server actions
│   ├── api/uploads/        photo upload relay (adds the session token, forwards to the API)
│   ├── sitemap.ts, robots.ts
├── components/             layout, listings, map (MapLibre), search, ui
└── lib/                    API client (public + authenticated server-side), URL filters, session cookies
```

## How data flows

- Public data (areas, listings) is fetched on the server for SEO; map pins are fetched by the browser straight from the API as the map moves.
- Signed-in calls go through Server Actions and Server Components, which read the access token from an httpOnly cookie. The browser never holds tokens.
- Filters live in the URL (`/en/search?area=mirpur-10&type=seat`), so every search is shareable and indexable.
- With Cache Components, pages are prerendered as a static shell; listing data streams in fresh per request (ages must be current), the area list is cached for minutes.
