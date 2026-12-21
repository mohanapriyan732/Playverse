# PLAYVERSE

Your games. Your universe.

PLAYVERSE is a personal gaming command centre: a real collection manager, an interactive
3D galaxy where every game is a planet, a game detail archive, and a live gaming news feed.
The visual language follows the supplied Google Stitch screen: Vice City neon on midnight
glass, Space Grotesk headlines, Inter interface text.

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS 3.4 |
| 3D universe | Three.js, React Three Fiber, drei |
| Backend | Fastify 5, TypeScript, Zod validation, CORS, rate limiting |
| Database | PostgreSQL-compatible embedded database (PGlite) with Drizzle ORM and SQL migrations |
| Auth | Single-owner email + password (`OWNER_PASSWORD`), server-side sessions in httpOnly signed cookies |
| Metadata | Steam Store API (official, key-less) |
| News | Steam News API + public RSS feeds from established outlets |

## Repository layout

```
apps/
  web/                React frontend
    src/components/   design system, shell, cards, modals, feedback states
    src/pages/        Home, My Universe, Game Vault, Game Details, Transmission
    src/universe/     R3F galaxy scene, planet texture generator, layout model
    src/api/          typed fetch client
  api/                Fastify backend
    src/db/           Drizzle schema, client, SQL migrations, migration runner
    src/routes/       profile, dashboard, games, catalog, news
    src/providers/    Steam Store metadata provider
    src/news/         news aggregation and caching
    src/lib/          validation helpers, serializers, errors
packages/
  shared/             Zod schemas and typed API contracts shared by web + api
```

## Quick start

Requirements: Node.js 20+ (tested on Node 26) and npm.

```powershell
npm install
Copy-Item .env.example .env      # then set SESSION_SECRET and OWNER_PASSWORD
npm run db:migrate
npm run db:seed
npm run dev
```

- Web app: http://localhost:5173
- API: http://localhost:8787 (health check at `/api/health`)

PLAYVERSE is a **single-owner application**: there is no registration and no multi-user UI.
The login screen accepts only the one profile's email plus the `OWNER_PASSWORD` you chose.
The API resolves that persistent personal profile (the account that owns the collection) and
guards every collection route behind a session. The seed creates the profile plus the 15-game
starter collection on a fresh database; existing records are never reassigned or deleted.

The collection lives in the embedded database at `apps/api/.data` by default, or in Supabase
PostgreSQL when `DATABASE_URL` is set. To move local data, copy the directory or set `DATA_DIR`.

### Resetting local data

Stop the API, delete `apps/api/.data`, then run `npm run db:migrate` and `npm run db:seed`.
This permanently deletes all local records.

## Environment variables

| Name | Required | Default | Purpose |
| --- | --- | --- | --- |
| `OWNER_PASSWORD` | Yes | – | The single owner password you choose; collection routes stay locked without it |
| `SESSION_SECRET` | Yes in production | insecure dev fallback | Signs session cookies |
| `DATABASE_URL` | Hosted use | – | Supabase pooled PostgreSQL URI; empty means embedded PGlite |
| `DIRECT_URL` | Migrations/import only | – | Supabase direct PostgreSQL URI for `db:migrate` and `data:import` |
| `PORT` | No | `8787` | API port |
| `WEB_ORIGIN` | No | `http://localhost:5173` | Allowed CORS origin (the frontend origin) |
| `DATA_DIR` | No | `apps/api/.data` | Embedded database directory |
| `STEAM_API_KEY` | Later | – | Reserved for the deferred Steam integration; always server-side |

`.env` is gitignored and secrets never reach the browser.

### Deploying to Vercel

The API is its own Vercel project. Use **Root Directory** `apps/api` with:

- **Install Command:** `npm ci --prefix=../.. --include=dev`
- **Build Command:** `npm run build`

These are committed in `apps/api/vercel.json`. The install must include dev dependencies because the API's TypeScript compiler lives in the workspace's dev dependencies; `@types/node` itself is a production dependency of `@playverse/api` so type resolution never depends on hoisting.

The frontend is a separate Vite project (**Root Directory** `apps/web`, Build Command `npm run build`, Output Directory `dist`). Set `VITE_API_URL` to the API origin (for example `https://playverse-api-eight.vercel.app`, no trailing slash) in its Production environment; without it the client falls back to a relative `/api`, which only works behind the local Vite proxy. Set the API's `WEB_ORIGIN` to the frontend origin so CORS and the CSRF origin check allow it.

Required API environment variables in Vercel: `DATABASE_URL` (Supabase pooled URI), `WEB_ORIGIN`, `OWNER_PASSWORD` and `SESSION_SECRET`. `DIRECT_URL` is only needed locally for migrations and the data import. Do not add `DATA_DIR` in production when `DATABASE_URL` is set.

`@playverse/shared` is consumed two ways: the Vite frontend bundles its TypeScript source through a `resolve.alias`, while the API imports the compiled `packages/shared/dist` build, which the API's `dev` and `build` scripts generate first (`tsconfig.build.json`). TypeScript itself resolves the source through the package's `types` export.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs API and web together |
| `npm run dev:api` / `npm run dev:web` | Runs one side |
| `npm run db:migrate` | Applies pending SQL migrations |
| `npm run db:seed` | Seeds the account/collection, preserving existing edits |
| `npm run collection:update` | Dry-run the approved collection update (`-- --apply` to commit) |
| `npm run anime:import` | Import/enrich the anime and manga history from AniList |
| `npm run media:ratings` | Backfill external scores (AniList / Metacritic via Steam) |
| `npm run typecheck` | TypeScript across every workspace |
| `npm run build` | Production build of the web app |
| `npm run build:api` | Type-check/build the API with `tsc` |

## Features

### 1. Home dashboard
Counts (total, completed, playing, needs confirmation, backlog, wishlist), total recorded
playtime, currently playing, recently added, recently in your orbit, completed highlights,
next adventure and the latest news. Every number comes from stored data, not hardcoded values.

Home mixes both media: confirmed-world telemetry (26 completed games, 115 completed anime,
141 confirmed worlds), a cross-media telemetry card, your entertainment hours (anime logged,
game hours explicitly marked as estimated), anime highlights, anime news and a combined recent
list. External community scores (AniList for anime, Metacritic via Steam for games) are stored
separately from your personal ratings.

The hero is a fully 3D cyberpunk city (lazy-loaded React Three Fiber scene): a receding avenue
of towers with instanced lit windows, neon signage, animated traffic, sweeping searchlights,
street lamps, pink/blue neon lights that flicker like failing tubes, and pulsing point lights,
with pointer parallax. It replaces the static city artwork while keeping the rounded neon
container, heading, buttons and gradients.
The existing seasonal effect also falls inside the hero (clipped, non-interactive) on top of
the global seasonal layer.

### 2. My Universe (interactive 3D galaxy)
A genuine React Three Fiber scene, lazy-loaded into its own chunk:

- Genre-based orbital systems (Open Worlds, Storyline, Velocity, Realms & RPG, Frontier) spread
  across the galaxy, each with its own sun and an individual holographic orbit per planet,
  plus asteroid belts and system labels.
- Layered procedural nebulae, distant galaxy glows, thousands of stars, drifting cosmic dust.
- Every game gets its own planet: seeded procedural surface texture, bump map, atmosphere
  shell, optional cloud layer, unique size and colour identity derived from the game.
- Status is encoded by shape as well as colour: golden double halo (completed), twin animated
  rings + moon (playing), neutral diamond beacon (played, unconfirmed), dashed violet orbit
  (wishlist), bare subdued world (backlog).
- Hover outline and label, click to select, smooth camera focus with damped orbit controls,
  "Galaxy" return transition, and a target-lock information panel with artwork, status,
  playtime, rating and a link to the full details page.
- Holographic HUD: corner brackets, scan line, grid, live indicator, sector legend.
- Mobile/low-power mode (fewer particles, lower DPR), automatic list fallback on small
  screens or without WebGL, and reduced-motion support.

### 3. Game Vault
Search, status/genre filters, favorites, sorting (recent, A–Z, playtime, rating), grid/list
views, add via Steam metadata search or manual entry, full editing, deletion with
confirmation, and duplicate prevention (normalised title or Steam app id).

Statuses: Playing, Completed, Played — completion to confirm, Backlog, Wishlist.
Personal fields: playtime, rating, completion date, difficulty, NG+ count, notes, favorite.

### 4. Game Details
Hero art, cover, description, developer, publisher, release date, genres, platforms,
screenshot gallery with lightbox, official trailer embed when a YouTube/Vimeo URL is added
(or an honest empty state with a Steam link), matching game news, and the full personal
record with inline editing.

### 5. Steam integration (deferred)
Per your choice, Steam import is not implemented in this build. No fake Steam controls are
shown. "View on Steam" links open the official store page. When you are ready, the planned
implementation is OpenID 2.0 verification on the server, Steam Web API calls with a
server-side key, an import preview, duplicate merging and preservation of personal edits.
You will need a Steam Web API key and a public profile at that point.

### 6. Transmission
Real aggregated news from Steam's official news API for every game in your library plus
public RSS feeds (PC Gamer, Eurogamer, Rock Paper Shotgun, Gematsu, VG247). Search, category
filters, "From your library" and bookmark filters, per-user bookmarks, cached with a
deduplication key, stale-feed indication, and clear source/date/original links. Nothing is
generated or invented.

### Anime & Manga
A separate Anime section (nav + mobile dock) with an Anime/Manga switch, search, status filters,
favorites, full add/edit/remove, cover and banner artwork, details pages, progress bars, ratings,
notes and statistics. Anime statuses are Completed, Currently Watching and Plan to Watch; manga
statuses are Completed, Currently Reading, Plan to Read and Caught Up. Anime and manga data live
in their own tables, fully separate from games.

The supplied history is imported: 115 completed anime, 4 plan-to-watch and 5 manga records.
Exact titles are preserved; AniList metadata is attached only on confident matches, and titles
that could not be resolved confidently are flagged for review instead of guessed.

### Anime Universe
Inside My Universe, a Game Universe / Anime Universe switch keeps the game galaxy unchanged and
adds a second interactive 3D galaxy built on the same engine and visual system as the game
universe. Anime is grouped into five genre solar systems — Action & Adventure (30), Comedy (41),
Drama (26), Romance (8) and Other Genres (14) — at the same system positions, with the same
pulsing sun, soft glow, asteroid belt, nebula clouds, dust field and starfield. Every title has
an individual orbit ring and a planet rendered with the same procedural engine as games
(per-world seeded surface map, bump map, drifting clouds, atmospheric rim and selected/hover
outlines) using anime-specific genre palettes and named identities (e.g. Naruto, One Piece,
Attack on Titan, Demon Slayer, Steins;Gate, Your Name). Status uses the same shape language:
golden double halo (completed), twin rings + orbiting moon (watching), dashed violet orbit
(plan to watch) and a neutral diamond beacon for titles flagged for review. Orbit lines are
thin and subtle like the game galaxy, the camera stays static so the rings never appear to
spin, and the orbiting planets revolve counter-clockwise around their genre sun at individual
speeds while spinning on their own axes; the camera follows a focused planet. The page mirrors
the game layout: HUD frame, target-lock panel, view toggle, Genre Solar Systems guide, Legend,
Collection Signal and a list view for keyboard/mobile use.

### Seasonal atmosphere
A per-user seasonal atmosphere runs across the app: snowfall (winter), rainfall with wet neon
tints and restrained lightning (rainy), sakura petals (spring), falling leaves (autumn) and
warm fireflies (summer). It uses one non-interactive canvas with capped particle counts, and
the 3D galaxy receives subtle seasonal particles and light. Settings are stored in PostgreSQL
(`user_settings`), resolved from an editable regional month calendar, and controllable from
the season icon in the header: automatic or manual mode, effects on/off, low/medium/high
intensity, and northern/southern/tropical presets. Reduced motion freezes the particles and
mobile devices halve the counts.

## Initial collection

The collection was updated on 2026-12-20 from your latest records: **37 games** in total
(26 completed, 4 played with completion to confirm, 7 wishlist). Your special records are
preserved: Sekiro NG+4 without prosthetic tools or healing pills; Red Dead Redemption 2 at
100+ hours and favorite; Elden Ring's defeated bosses; Where Winds Meet's Level 88 / 55 hour
history (now marked completed). No ratings, completion dates or other playtime values were
invented, and every record remains editable.

The update is transactional and idempotent:

```powershell
npm run collection:update             # dry-run report only
npm run collection:update -- --apply  # commit in one transaction
```

## Data and assets

- Game metadata and official artwork come from the Steam Store API and Steam's CDN
  (`library_600x900`, `library_hero`, screenshots). Each record stores its asset source.
- Artwork is hotlinked from the official CDN rather than rehosted; if it fails, a designed
  fallback is shown.
- News keeps the publisher's own title, link, source and publication date. Videos are never
  downloaded or rehosted; trailers are embedded or linked.
- The `stitch_source/` folder holds the original supplied Stitch export for reference.
- The Home hero uses PLAYVERSE's neon-city artwork from the supplied Stitch design, exported as
  responsive JPEG variants (1376×768 at ~292 KB and 1024×576 at ~144 KB) with a slow cinematic
  drift that respects reduced motion.

## API surface

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| POST | `/api/auth/login`, `/api/auth/logout` | Single-owner session |
| GET | `/api/auth/me`, `/api/auth/status` | Session state / whether a password is configured |
| GET | `/api/profile` | The single personal profile (requires sign-in) |
| GET | `/api/dashboard` | Aggregated home data |
| GET/POST | `/api/games` | List (filter/sort) or create |
| GET/PATCH/DELETE | `/api/games/:id` | Read, edit, remove one record |
| GET | `/api/games/genres` | Distinct genres in the collection |
| GET | `/api/catalog/search?q=` | Steam catalog metadata search |
| GET | `/api/news` | Cached articles (search/category/bookmark/library filters) |
| POST | `/api/news/refresh` | Aggregate sources and cache |
| POST | `/api/news/:id/bookmark` | Toggle a bookmark |
| GET/PATCH | `/api/settings/season` | Seasonal atmosphere preferences |
| GET/POST | `/api/anime`, `/api/manga` | List or create anime / manga records |
| GET/PATCH/DELETE | `/api/anime/:id`, `/api/manga/:id` | One anime or manga record |
| GET | `/api/media/search?type=game\|anime\|manga&q=` | Shared metadata search |
| GET | `/api/media/details?type=anime\|manga&id=` | Full provider metadata |

## Security and access

- **Single-owner access.** One profile, one password (`OWNER_PASSWORD`, chosen by you and kept
  server-side). There is no public registration and no multi-user UI. Every `/api` route except
  health and `/api/auth/*` requires a valid session.
- Sessions are random 256-bit tokens stored hashed in PostgreSQL and delivered in httpOnly,
  signed cookies (`SameSite=Lax` locally, `SameSite=None; Secure` for the cross-origin
  production setup), expiring after 30 days. Logout deletes the row.
- Login is rate-limited and returns one generic error for a wrong email or password. A simple
  Origin check blocks cross-origin state-changing requests.
- If `OWNER_PASSWORD` is unset, login is disabled (503) and every collection route stays
  locked; there is no default password. Recovery is done by changing `OWNER_PASSWORD` and
  redeploying.
- Zod validation on inputs, Fastify rate limits, CORS restricted to the web origin,
  parameterised ORM queries, http(s)-only external URLs, no secrets in the frontend.
- API keys (when Steam is added) stay server-side in `.env`.

## Testing and known limitations

See [docs/IMPLEMENTATION_REPORT.md](docs/IMPLEMENTATION_REPORT.md) for the full stage-by-stage
report and test log. Highlights and limitations:

- Verified: seed integrity, dashboard aggregates, vault CRUD,
  duplicate rejection (409), validation errors (400), catalog search, news aggregation
  (288 real articles), news search, bookmarks, production build with no console errors.
- Verified after the 2026-12-20 update: the collection update (37 records, 26/4/7, idempotent
  on re-run), seasonal settings persistence/validation, all five season
  previews, intensity switching, and seasonal particles in both the page atmosphere and the 3D galaxy.
- Verified after the anime expansion: 119 anime (115/4) and 5 manga imported from AniList with
  exact titles retained, anime/manga CRUD through the UI, the shared media search and details
  endpoints, the Game/Anime universe switch, the anime 3D galaxy, and Transmission's
  All/Gaming/Anime filter (74 anime and 126 gaming stories in the latest cached page).
- Steam import is deferred, as agreed.
- The database runs embedded locally (PGlite, PostgreSQL dialect). The Drizzle schema and SQL
  migrations are standard PostgreSQL; pointing at a hosted PostgreSQL server requires adding
  a `pg` driver connection, which is not wired in this build.
- 3D pointer interactions cannot be automated with the available browser tooling; rendering,
  layout, status shapes and production console were verified visually and via code review.
- 13 anime titles are flagged for review because their AniList match was ambiguous or absent
  (e.g. Boruto, Pokémon, SteinsGate); their exact names are kept, they are editable, and their
  cards show a designed title-based fallback instead of fake artwork.
- External scores are available for 106 anime (AniList) and 20 games (Metacritic via Steam);
  the rest have no public score at those sources.
- Anime metadata providers: AniList is implemented; Jikan is not wired as a fallback yet.
- Metadata refresh from the UI is not implemented; metadata can be corrected through the edit
  forms.
- No password reset or email verification, no deployment (awaiting your approval), and the
  Stitch "Trophy Room" / "My Journey" / notifications concepts are folded into the six V1
  features rather than shipped as fake pages.
