# PLAYVERSE — Implementation Report

Date: 2026-12-20
Environment: Windows, Node 26.13.0, npm 11.20.0, embedded PostgreSQL (PGlite), no Docker.
Stack: React 19 + Vite + Tailwind + React Three Fiber · Fastify + Drizzle + TypeScript.

---

## Stage 1 — Inspect & plan

**Implemented:** Extracted the supplied Stitch archive (`stitch_source/`): one Home screen
(`code.html`) plus six images. Captured every design token from the Stitch Tailwind config
(colours, type scale, radii, spacing, motion durations/easings). Audited the screen and found:

- Nav links to non-existent `MyUniverse.html` / `GameVault.html`.
- Dead anchors (Next Adventure, Transmission, Trophy Room, My Journey).
- Placeholder Transmission feed, non-functional Steam "Connect" button.
- Hardcoded game array in search and hardcoded telemetry counts.
- Game images were AI-generated atmospheric art, not authentic game artwork.

**Deliverables:** Design-to-page checklist, architecture plan, risk list, and the decisions
requested from you (database, Steam, auth). **Result:** plan approved; PGlite, email/password
auth chosen, Steam deferred.

**Files:** `stitch_source/` (reference only, unchanged).

---

## Stage 2 — Foundation

**Implemented:**
- npm workspaces monorepo: `apps/web`, `apps/api`, `packages/shared`.
- Vite + React 19 + TypeScript + Tailwind 3.4 configured with the exact Stitch theme.
- Design system primitives: buttons, inputs, selects, textareas, modal with focus trap and
  Escape handling, toasts, skeletons, empty/error states, image fallback, status badges.
- App shell matching Stitch: floating capsule nav, neon atmosphere (rain canvas, cursor glow,
  skyline, bloom, flicker, wet-asphalt gradient), mobile dock, global search modal, skip link.
- Fastify foundation: env loading, CORS, cookie signing, rate limiting, central error handler,
  Zod validation, health endpoint.
- Database foundation: Drizzle schema, embedded PostgreSQL client, a real SQL migration
  runner with `schema_migrations`, and two migrations.

**Files (main):** `package.json`, `tsconfig.base.json`, `apps/web/tailwind.config.cjs`,
`apps/web/src/styles.css`, `apps/web/src/components/*`, `apps/api/src/app.ts`,
`apps/api/src/db/*`, `packages/shared/src/index.ts`.

**Tests:** `npm run typecheck` (all workspaces) and the web production build. Migration
`001_init.sql` applied successfully. **Result:** pass.

---

## Stage 3 — Core collection

**Implemented:**
- Session auth: Argon2id hashes, hashed 256-bit session tokens in the database, signed
  httpOnly cookies, login/register/logout/me, protected routes.
- Dashboard endpoint with SQL aggregates and all home sections (currently playing, recently
  updated, recently added, completed, needs confirmation, next adventure, latest news).
- Game Vault API: list with search/status/genre/favorite filters and four sorts, genres list,
  create, read, update, delete, all user-scoped, duplicate rejection by normalised title or
  Steam app id.
- Steam Store metadata provider with caching and graceful failure.
- Seed: 15 records with official Steam metadata and the exact supplied personal history.
- UI: Home dashboard, Vault (grid/list, filters, add-via-catalog, manual form, edit, delete
  confirmation), Details page (hero, cover, media, trailer, news, personal record + editing).

**Seed integrity:** 15 records, 2 confirmed completed, 1 playing (55 h), 12 awaiting
confirmation, total recorded playtime 155 h. Sekiro NG+4/no-prosthetics noted; Where Winds Meet
Level 88/55 h noted; Elden Ring boss notes; RDR2 100+ h and favorite. No invented ratings,
dates or platforms.

**Tests:**
| Test | Result |
| --- | --- |
| Seed run | 15 inserted, re-runnable with conflict preservation |
| Login with demo account | 200 + session cookie |
| Unauthenticated dashboard | 401 |
| Protected route while logged out | redirected to `/login` |
| Add game via Steam catalog (Hades II) | created with real metadata |
| Edit record (43 h, 8.5, favorite, notes) | persisted, verified through API |
| Delete with confirmation | removed, API returns 0 matches |
| Duplicate title create | 409 with existing game id |
| Rating = 99 | 400 with field error |
| Global search → game details | navigated correctly |

**Limitations:** Steam ownership/import deferred; no password reset.

---

## Stage 4 — Signature universe (3D galaxy)

**Implemented:** A genuine React Three Fiber galaxy, lazy-loaded in its own chunk.

First version (verified): planets per game, orbital ring for playing, glow for completed,
starfield, nebula sprites, camera controls, legend, list fallback, reduced-motion handling.

**Redesign delivered after your cinematic/holographic brief:**

| Brief | Implementation |
| --- | --- |
| Deep cinematic galaxy | 12 layered procedural nebula clouds (6 on low power), distant galaxy glows, 5,200 stars (2,400 low power), 700 drifting dust particles, asteroid belts, atmospheric fog, additive bloom layers |
| Planet identity | Seeded procedural surface textures per game (value-noise fBm), bump maps, atmosphere shells, cloud layers, unique sizes/colours; artistic identities for Sekiro (crimson volcanic), RDR2 (earth + clouds), Elden Ring (golden), Ghost of Tsushima (warm red earth), Where Winds Meet (jade ice) |
| Galaxy structure | Genre-based orbital systems (Open Worlds, Storyline, Velocity, Realms & RPG, Frontier) spread across the galaxy, each with its own sun, an individual holographic orbit per planet, asteroid belts, system labels and depth perspective |
| Status without colour alone | Completed = golden double halo; Playing = twin animated rings + orbiting moon; Played/unconfirmed = neutral diamond beacon; Wishlist = dashed violet orbit; Backlog = bare subdued world. Legend explains each |
| Holographic interface | HUD frame, corner brackets, animated scan line, grid, live indicator, sector labels, target-lock panel with artwork/status/playtime/rating/details link, selection wireframe outline, hover name tag |
| Interactions | Hover brighten + outline + label; click selection; damped camera focus on the planet; "Galaxy" button returns the camera to overview while preserving selection; clear-selection control; OrbitControls drag/zoom |
| Responsive & accessible | Automatic list fallback under 768 px or without WebGL, low-power rendering mode, reduced-motion disables autorotation, planet spin, dust drift and HUD scan animations; legend and panel text mirror all visual states |

**Files:** `apps/web/src/universe/GalaxyScene.tsx`, `planetTextures.ts`, `galaxy.ts`,
`apps/web/src/pages/UniversePage.tsx`, `apps/web/src/styles.css`.

**Tests:** Web typecheck, production build, rendered in-browser on both dev and production
preview. Production console: **zero errors** (one upstream Three.js Clock deprecation warning
from drei). Orbit HUD, system labels, rings, halos, diamond beacons, nebulae and asteroid belts
visually verified in screenshots. **Limitation:** canvas pointer interactions (hover/click) can
not be driven by the available browser automation; they were code-reviewed and render-verified,
not clicked by a robot.

**Bundle:** 3D chunk 954 kB raw / 253 kB gzip, loaded only when the galaxy opens; main app
460 kB / 130 kB gzip.

---

## Stage 5 — Integrations

**Implemented:**
- Steam Store catalog search (official key-less API, cached, owned-flag merge, explicit 502
  error when unreachable).
- News aggregation: Steam News API for every library app id + five working RSS feeds
  (PC Gamer, Eurogamer, Rock Paper Shotgun, Gematsu, VG247; IGN was tested and returned 403,
  so it is excluded). XML parsing, HTML/BBCode cleaning, image extraction, category
  heuristics, library-title matching, http(s)-only URL validation, dedupe by external id,
  upsert caching, pruning, in-flight mutex, stale indicator.
- Transmission UI: search, category chips, library/bookmark filters, per-user bookmark
  toggles, refresh with error reporting, and honest empty/loading/error states.

**Tests:** First refresh returned **288 real articles, 0 source errors**. News search for
"Helldivers" returned matching stored articles. Bookmark add/remove verified with toast and
`?bookmarked=true` API count (1 → 0). Stale flag false after refresh.

**Steam account integration:** deferred at your request. No fake connect UI exists. Requires
your Steam Web API key and a public profile when you want it.

---

## Stage 6 — Testing & refinement

**Automated/structural:** `npm run typecheck` passes for shared, API and web. Production web
build succeeds. Drizzle SQL migrations apply and persist across API restarts (data survived
multiple restarts during development).

**Functional (browser + API):** auth, route protection, dashboard, seed, vault CRUD, catalog
search, duplicate/validation handling, global search, news aggregation/search/bookmarking,
logout/login. All passed.

**Visual:** Home, Vault, Details, Transmission and Universe screenshots reviewed; Universe
redesigned against the brief; Home hero overlay rebalanced; high-resolution Steam library hero
art adopted via migration `002_hero_assets.sql`.

**Production console:** no errors on the Universe screen in the built app.

---

## Known limitations

1. Steam account linking/import is deferred (your choice).
2. Local embedded PostgreSQL only; a hosted PostgreSQL driver is not wired.
3. 3D pointer interactions cannot be automated in this harness.
4. Steam artwork is hotlinked from the official CDN and needs internet; fallbacks are shown.
5. No password reset, email verification, notifications page, Trophy Room or My Journey page
   (the latter Stitch concepts are folded into the V1 features rather than faked).
6. Trailers are only embedded when you add a YouTube/Vimeo URL; seeded games show an honest
   empty state with a Steam link.
7. Nothing was deployed or published.

## What is required from you

- **Steam (when you want Feature 5):** a Steam Web API key and a public Steam profile.
- **Deployment (only with your approval):** a hosting target and, if you want a managed
  PostgreSQL server, a connection string.
- Optional: a trailer URL per game, and any corrections to the seeded personal records from the
  Vault edit form.

---

# Update 2 — 2026-12-20

## Collection refresh

**Implemented:** The approved 26-entry completed list (the brief said 27 but listed 26) and the
4 played / 7 wishlist records were applied with a transactional, idempotent script.

- 11 existing records changed to completed (including Where Winds Meet); Resident Evil 4 kept
  its unconfirmed status and received a progress note because it had no notes.
- 22 records added: 12 completed, 3 played-unconfirmed, 7 wishlist.
- Final collection: **37 records** → 26 completed · 4 played-unconfirmed · 7 wishlist.
- A second run reports **0 updates / 0 inserts**, proving idempotency.
- Notes, ratings, dates, metadata and favorites on existing records were never overwritten.
  Nothing was deleted.
- Metadata came from the official Steam Store API for 20 of 22 new records. Uncharted: The
  Lost Legacy has no standalone Steam page (it shares the Legacy of Thieves collection with
  Uncharted 4), so it stores no Steam app id but uses the collection artwork. Grand Theft Auto VI
  has no Steam listing, so it is a clean wishlist record with a designed fallback.
- Need for Speed: Most Wanted resolves to the 2012 Criterion edition, the only one listed on
  Steam; the record is editable if you meant the 2005 original.

**Files:** `apps/api/src/collection-update-data.ts`, `apps/api/src/collection-update.ts`,
`package.json`, `apps/api/package.json`.

## Seasonal atmosphere

**Implemented:**
- Migration `003_user_settings.sql` + Drizzle `userSettings` model.
- `GET/PATCH /api/settings/season` with Zod validation, user scoping and defaults.
- Shared season types, regional presets (northern, southern, tropical monsoon), an editable
  12-month map and a pure `resolveSeason` function.
- `SeasonalProvider` with optimistic, server-persisted updates.
- A single-canvas particle engine for snow, rain, sakura, leaves and summer fireflies, with
  intensity-scaled counts, mobile reduction, DPR cap, hidden-tab pause, static reduced-motion
  frames and no pointer interception.
- Seasonal tint layer, restrained rainy-season lightning, and a header season control plus a
  full settings modal (mode, preview chips, intensity, effects toggle, region calendar).
- Subtle seasonal particles and lighting inside the 3D galaxy, with raycasting disabled.

**Tests:**
| Test | Result |
| --- | --- |
| Settings defaults for a new user | northern auto calendar returned |
| PATCH manual/spring/high | persisted and read back |
| Invalid intensity | 400 with field error |
| Unauthenticated settings | 401 |
| UI winter auto (December) | snow + winter icon |
| UI spring / rainy preview | sakura / rain rendered, persisted |
| Intensity high | persisted |
| Restore automatic + medium | persisted |
| 3D galaxy seasonal particles | rendered; planets and HUD unaffected |
| Typecheck all workspaces / production build | pass |

**Limitations:** Seasons are calendar-based, not weather-based. Browser reduced-motion was
respected in code and CSS but could not be toggled in the test browser. The seasonal settings
design was approved through the conversation because no Stitch screen exists for it.

**Files:** `packages/shared/src/index.ts`, `apps/api/src/db/schema.ts`,
`apps/api/src/db/migrations/003_user_settings.sql`, `apps/api/src/routes/settings.ts`,
`apps/api/src/app.ts`, `apps/web/src/season/*`, `apps/web/src/components/Atmosphere.tsx`,
`AppShell.tsx`, `Navigation.tsx`, `apps/web/src/pages/UniversePage.tsx`,
`apps/web/src/universe/GalaxyScene.tsx`, `SeasonalGalaxyParticles.tsx`, `galaxy.ts`,
`apps/web/src/lib/useMediaQuery.ts`, `styles.css`.

---

# Update 3 — 2026-12-20: Anime & Manga expansion

## Implemented
- **Database:** migration `006_anime_manga.sql` adds `anime`, `manga`, `media_links`,
  `metadata_cache` and a `media_type` column on `news_articles`. Anime and manga are fully
  separate from games. Migration `005_re_requiem_cover.sql` fixed the missing Resident Evil
  Requiem cover (its Steam portrait asset is a 404; the working library hero is used).
- **Metadata:** AniList GraphQL provider for anime and manga with persistent caching,
  rate-limit backoff, aliases for matching, studios, formats, episode/chapter counts, staff
  roles and trailers. Jikan was considered but is not wired yet.
- **Import:** 115 completed anime + 4 plan-to-watch + 5 manga, exact supplied titles
  preserved. After the rate-limit retry/enrichment pass, 106 of 119 anime and all 5 manga have
  metadata; the remaining 13 are flagged for review rather than guessed.
- **Universal media search:** `GET /api/media/search?type=game|anime|manga&q=` and
  `GET /api/media/details` share one response contract; game search reuses the Steam provider.
- **Anime section:** Anime nav item, Anime/Manga switch, search, status filters, favorites,
  statistics, add-via-AniList with preview, manual entry, full edit/remove, details pages,
  progress, ratings, notes, rewatch/volume fields and adaptation links.
- **Anime Universe:** Game/Anime switch inside My Universe. The game galaxy is untouched.
  Anime is grouped into three status orbits with one orbit per planet and genre-coloured
  paths, plus selection, camera focus, zoom, legend counts and a list fallback.
- **Transmission:** three tested anime feeds (Anime News Network, MyAnimeList News, Anime
  Corner), media-type storage and an All / Gaming / Anime filter. Gaming news is preserved.

## Tests
| Test | Result |
| --- | --- |
| Migration + import | 119 anime (115 completed, 4 plan) · 5 manga |
| Idempotent re-run | 0 inserted, 76 metadata enrichments, 13 still flagged |
| Anime list/detail APIs | 200, user-scoped |
| Manga list API | 5 records with authors/chapter counts |
| Shared media search (anime/manga/game) | real AniList/Steam results |
| Add anime through the UI | Frieren added with cover and 28 episodes, then removed |
| Manga tab | Tokyo Revengers, One Piece rendered |
| Game ↔ Anime universe switch | both scenes render, game scene preserved |
| Anime 3D galaxy | 115 completed / 0 watching / 4 plan rendered |
| Transmission All/Gaming/Anime | anime filter shows anime sources; 74 anime + 126 gaming cached |
| Typecheck all workspaces / production build | pass |

## Limitations
- 13 titles flagged for review (ambiguous or not found on AniList).
- Jikan fallback not implemented; metadata refresh from the UI is not implemented.
- Completed anime episodes watched are only filled when the total was known at import time.
- 3D pointer selection was render-verified, not automated.

## Files
`packages/shared/src/index.ts` · `apps/api/src/db/schema.ts` ·
`apps/api/src/db/migrations/005_re_requiem_cover.sql`, `006_anime_manga.sql` ·
`apps/api/src/providers/anilist.ts` · `apps/api/src/anime-import.ts`, `anime-import-data.ts` ·
`apps/api/src/routes/anime.ts`, `manga.ts`, `media.ts`, `news.ts`, `app.ts` ·
`apps/api/src/lib/serializers.ts`, `text.ts` · `apps/api/src/news/aggregator.ts` ·
`apps/web/src/pages/AnimePage.tsx`, `MediaDetailsPage.tsx`, `AnimeUniverse.tsx`,
`UniversePage.tsx`, `TransmissionPage.tsx` · `apps/web/src/components/media/MediaForms.tsx`,
`AddMediaModal.tsx` · `apps/web/src/universe/AnimeGalaxyScene.tsx` · navigation and shell.

---

# Update 4 — 2026-12-20: cross-media Home, journey totals and genre universe

## Implemented
- **Home is cross-media:** multiverse totals (37 games + 119 anime), combined confirmed count,
  cross-media telemetry, anime highlight cards, anime news labelled in Transmission, and a
  combined recent list of games and anime. The empty “NO ACTIVE ORBIT” chip was replaced with
  multiverse counts.
- **Entertainment journey:** your logged totals (Anime ~2,650 h, Games ~516 h*) are stored in
  `user_settings` and shown on Home, with a footnote clarifying that the vault itself records
  155 h of game playtime and 2,096 anime episodes.
- **Completed-anime progress:** migration `007_cross_media_scores.sql` set `episodes_watched`
  to the known episode total for completed anime (2,096 episodes overall).
- **Anime Universe:** rebuilt from status orbits into **genre-based solar systems** (six largest
  primary genres plus “Other Genres”), each with its own sun and an individual orbit per title.
  Each genre system draws a static concentric orbit ring per planet around its sun; orbit lines
  are kept subtle (low opacity, fine stroke) and brighten for the focused planet. Scene
  auto-rotation is off so orbits never appear to spin; planets revolve counter-clockwise at
  individual speeds (inner faster) and spin on their axis with a procedural surface map; focus
  tracking follows the moving planet (reduced-motion keeps them still).
  The old “WATCHING ORBIT / COMPLETED ORBIT” systems are gone; status is still shown by the
  golden halo, cyan rings, dashed violet orbit and review marker, with a status-shape legend.
- **External scores:** AniList average scores for 106 anime and Metacritic (via Steam) for 20
  games, stored in separate `external_score` columns and shown on detail pages. Personal
  ratings are never overwritten.
- **Global search:** now searches anime and manga alongside games, with typed sections.
- **Missing anime artwork:** records without a cover render a designed fallback built from
  their own title (initials + genre gradient) instead of an empty image.

## Tests
| Test | Result |
| --- | --- |
| Migration 007 | applied; 2,096 episodes logged |
| Home dashboard | 156 worlds · 37 games · 119 anime · 141 confirmed · 2,650 h / 516 h |
| Anime genre universe | ACTION, DRAMA, ROMANCE, OTHER GENRES systems rendered |
| Global search “Naruto” | Anime section with the matching record |
| Missing-cover record (Boruto) | title-based fallback + Review badge |
| External scores | 106 anime · 20 games |
| Typecheck all workspaces / production build | pass |

## Limitations
- 13 anime remain unmatched on AniList and use the designed fallback.
- Steam's review endpoint returned HTML, so only Metacritic-covered games received a score.
- External scores are community metrics, not personal ratings.
- 3D pointer selection is render-verified, not automated.

## Files
`packages/shared/src/index.ts` · `apps/api/src/db/schema.ts` ·
`apps/api/src/db/migrations/007_cross_media_scores.sql` · `apps/api/src/routes/dashboard.ts` ·
`apps/api/src/lib/serializers.ts` · `apps/api/src/media-ratings.ts` · `apps/api/src/providers/anilist.ts` ·
`apps/web/src/pages/HomePage.tsx`, `AnimeUniverse.tsx`, `AnimePage.tsx`, `MediaDetailsPage.tsx`,
`GameDetailsPage.tsx` · `apps/web/src/universe/AnimeGalaxyScene.tsx` ·
`apps/web/src/components/SearchModal.tsx`, `ImageWithFallback.tsx`.

---

# Update 5 — 2026-12-21: Anime Universe rebuilt from the Game Universe reference

## Implemented
- **New `universe/animeGalaxy.ts`:** anime equivalents of `galaxy.ts` — `ANIME_STATUS_META`,
  `ANIME_SYSTEMS` (Action & Adventure, Comedy, Drama, Romance, Other Genres with the same
  centers/rings as the game systems), `animeSystemKey` / `systemForAnime`, `animeIdentity`
  (genre-family palettes + named identities for iconic titles) and `buildAnimeGalaxyLayout`
  (one unique orbit per title, status-ranked ordering, per-planet angular and spin speeds).
- **Shared procedural planet engine:** `planetTextures.ts` now accepts any `{ id, title }`
  subject, so anime planets use the same seeded surface map, bump map and cloud textures as
  game planets.
- **`AnimeGalaxyScene.tsx` rewritten on the game scene:** identical nebulae, dust field,
  asteroid belts, pulsing star cores, subtle orbit rings (0.016 wide at 16% opacity, brightening
  to 34% for the focused world), textured planets, atmospheric rim, selection/hover outlines,
  completed double golden halo, watching twin rings + orbiting moon, plan dashed violet orbit,
  review diamond beacon, and the same camera framing (`[0, 12, 26]`, fov 55, focus clamp 4–7.5).
- **Motion:** unlike the game scene's auto-rotating camera, the anime camera stays static so
  orbit lines never appear to spin; planets revolve counter-clockwise around their genre sun at
  individual speeds and spin on their axes. `FocusController` follows a focused planet's live
  position while it orbits.
- **`AnimeUniverse.tsx` rebuilt on the Universe page layout:** HUD frame (grid, scanline, corner
  brackets, status labels), `AnimeInfoPanel` (progress, rating, genre system, Open details,
  Galaxy return), Genre Solar Systems guide with counts, Legend, Collection Signal, selection
  strip and list view. `AnimeStatusPill` and `AnimeListCard` reuse the reference styling.

## Tests
| Test | Result |
| --- | --- |
| Genre buckets | Action & Adventure 30 · Comedy 41 · Drama 26 · Romance 8 · Other Genres 14 |
| 3D render (browser) | 5 genre systems with textured planets, subtle orbit rings, belts and suns |
| HUD + sidebars | ANIME UNIVERSE · 119 WORLDS; guide counts 30/41/26/8/14; Legend + Collection Signal |
| Camera | static overview at `[0, 12, 26]` target `[0, 0, 0]`; autoRotate false |
| Game Universe | untouched; still renders with shared `planetTextures` |
| Typecheck / production build | pass |

## Limitations
- 3D pointer selection and the moving-planet focus camera are code-verified, not automated.
- Planet identity palettes are presentation grouping only; stored genres are unchanged.

## Files
`apps/web/src/universe/animeGalaxy.ts` (new) · `apps/web/src/universe/AnimeGalaxyScene.tsx` ·
`apps/web/src/universe/planetTextures.ts` · `apps/web/src/pages/AnimeUniverse.tsx` ·
`README.md` · `docs/IMPLEMENTATION_REPORT.md`.

---

# Update 6 — 2026-12-21: 3D city Home hero, in-hero seasonal layer, confirmed statistics

## Implemented
- **Fully 3D Home hero:** `apps/web/src/components/HeroCityScene.tsx` (lazy-loaded React Three
  Fiber scene) replaces the static hero artwork with a cyberpunk city: 70-96 towers in a
  receding avenue, one instanced window mesh with per-window colours, instanced rooftop caps
  and neon spines/bands, canvas-drawn neon signs, animated traffic light streaks, street lamps,
  two rooftop searchlights, a distant mega-tower, horizon haze, flickering pink/blue neon
  light pools and pulsing pink/cyan/violet point lights over a reflective street. Camera at
  `[0, 5, 19]` looking at the skyline, with damped pointer parallax and an idle sway.
- **Seasonal particles inside the hero:** the existing `SeasonalParticles` engine is reused
  (no new system) via two new optional props, `contained` (size to the parent hero instead of
  the viewport) and `density` (0.35). The global seasonal atmosphere is unchanged.
- **Confirmed statistics:** the hero and telemetry now lead with the confirmed collection
  (26 completed games · 115 completed anime · 141 confirmed worlds · 0 in progress), all read
  from `/api/dashboard`. The 37-game / 119-anime totals are no longer presented as confirmed.
- **Entertainment hours reviewed:** anime is labelled *logged* (2,650 h) and games *estimated*
  (516 h), with the note "Game hours are an estimate, not measured playtime. Your vault records
  155 h of tracked game playtime." Episode progress reads "2,096+ logged · 12 titles have no
  known episode count" (new `animeStats.episodesUnknownTitles` in the dashboard contract),
  so it is never presented as fully verified.
- **Performance:** the scene is its own lazy chunk, one `InstancedMesh` per repeated detail,
  DPR capped, low-power mobile counts, reduced-motion freezes all animation, and the pointer
  listeners are skipped for coarse pointers or reduced motion.

## Tests
| Test | Result |
| --- | --- |
| Desktop render (1440/1100 layout via iframe) | city, signs, neon spines and windows visible; text readable |
| Mobile render (734 px viewport) | low-power city renders; heading, chips, paragraph and buttons readable |
| Statistics vs database | dashboard returns games 26 completed · anime 115 completed · 141 confirmed |
| Journey values | anime 2,650 h logged · games 516 h estimated · vault 155 h · 2,096+ episodes · 12 unknown |
| Seasonal hero canvas | mounted at hero size (685×378 CSS) with clipped, non-interactive particles |
| Frame rate | ~60 fps on the test viewport |
| Hero navigation | "Enter 3D Galaxy" navigates to /universe |
| Typecheck / production build | pass |

## Limitations
- Windows, signs and traffic are stylised, not a literal city map.
- Pointer parallax is skipped on touch devices and reduced motion.
- The hero 3D scene is render-verified; no automated visual regression test exists.

## Files
`apps/web/src/components/HeroCityScene.tsx` (new) · `apps/web/src/pages/HomePage.tsx` ·
`apps/web/src/season/SeasonalParticles.tsx` · `apps/web/src/styles.css` ·
`packages/shared/src/index.ts` · `apps/api/src/routes/dashboard.ts` · `README.md` ·
`docs/IMPLEMENTATION_REPORT.md`.

---

# Update 7 — 2026-12-21: Google sign-in and Gmail account transfer

## Implemented
- **Google OAuth sign-in:** `GET /api/auth/google` starts the authorization-code flow with a
  signed, httpOnly `pv_google_state` cookie (CSRF check), `openid email profile` scopes and
  `prompt=select_account`; `GET /api/auth/google/callback` verifies the state, exchanges the
  code at `oauth2.googleapis.com`, reads OpenID userinfo, and then:
  - links the Google subject to an existing account when the verified email matches
    (`google_sub` column, migration `008_google_auth.sql`),
  - otherwise creates an account with an unusable random password hash,
  - issues the normal server-side session and redirects to the web app.
  `GET /api/auth/google/status` reports whether credentials are configured.
- **Login UI:** a "Continue with Google" option above an "or" divider on `/login`, with the
  Google mark, a disabled state plus explanation when OAuth is not configured, and inline
  display of `?error=` messages returned by the callback.
- **Gmail account transfer:** `npm run account:transfer -- <email> [name]`
  (`apps/api/src/account-transfer.ts`) renames the collection-owning account to
  `mohanapriyan732@gmail.com` (or merges rows when that account already exists), keeping every
  game, anime, manga record, settings and the active session attached. Executed locally:
  `commander@playverse.local -> mohanapriyan732@gmail.com`.
- **Config:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, optional `GOOGLE_REDIRECT_URI`
  (default `http://localhost:8787/api/auth/google/callback`) in `env.ts` and `.env.example`.

## Tests
| Test | Result |
| --- | --- |
| Account transfer | migration 008 applied; collection intact under the Gmail account (37 games, 119 anime, 115 completed) |
| Session after transfer | `/api/auth/me` returns mohanapriyan732@gmail.com without re-login |
| Password login | signed out, signed back in as the Gmail account with the existing password |
| Google status | `/api/auth/google/status` → `{ enabled: false }` without credentials |
| Google redirect (unconfigured) | `/api/auth/google` redirects to `/login?error=Google sign-in is not configured yet.` |
| Login page | Google option rendered (disabled), explanation shown, layout preserved |
| Single-account UI | registration link removed, `/register` redirects to `/login`, no register page |
| Typecheck all workspaces | pass |

## Limitations
- The live Google handshake (consent screen, code exchange, callback) could not be executed
  without real OAuth credentials; it needs a client ID/secret from Google Cloud Console with
  the redirect URI above. Add them to `.env` and the button activates.
- The Gmail account still uses the previous password until Google sign-in is configured; there
  is no change-password screen yet.

## Files
`apps/api/src/routes/auth.ts` · `apps/api/src/env.ts` · `apps/api/src/db/schema.ts` ·
`apps/api/src/db/migrations/008_google_auth.sql` (new) · `apps/api/src/account-transfer.ts` (new) ·
`apps/web/src/components/GoogleSignIn.tsx` (new) · `apps/web/src/pages/LoginPage.tsx` ·
`.env.example` · `package.json` · `apps/api/package.json` · `README.md` ·
`docs/IMPLEMENTATION_REPORT.md`.

---

# Update 8 — 2026-12-21: Vercel API build fix (`@types/node`)

## Root cause
`apps/api/tsconfig.json` sets `"types": ["node"]`, but `@types/node` was only a
**devDependency** of `@playverse/api`. A production-only install (`npm ci --omit=dev`, as used
by the API deployment) resolves no `@types/node`, so TypeScript fails with
`TS2688: Cannot find type definition file for 'node'`.

## Fix
- Moved `@types/node` from `devDependencies` to `dependencies` in `apps/api/package.json`
  (`^26.6.12`, matching the installed version and the local Node runtime). It is now present
  in production installs.
- Added `"build": "tsc -p tsconfig.json"` to `apps/api` and `"build:api"` to the root scripts,
  so the API build command is deterministic.
- Regenerated `package-lock.json` with `npm install`.
- No `skipLibCheck` changes, no tsconfig `types` removals.

## Tests
| Test | Result |
| --- | --- |
| `npm ls @types/node --omit=dev` | resolves `@types/node` under `@playverse/api` |
| Clean copy + `npm ci --omit=dev` + `tsc -p apps/api` | `@types/node` found, exit 0 |
| `npm run build:api` | pass |
| Full typecheck | pass |

## Limitation
The actual Vercel deployment was not run from here; the production-install condition was
reproduced locally instead.

---

# Update 9 — 2026-12-21: single-user mode (authentication removed)

## Implemented
- **No login:** `/login` and `/register` redirect to Home; the login page, register page, Google
  button, auth context and account menu were deleted. Opening the app goes straight to the
  dashboard.
- **One persistent profile:** `apps/api/src/profile.ts` resolves the collection-owning account
  (most games, then oldest) for every request, and `GET /api/profile` exposes it. All routes
  (`dashboard`, `games`, `anime`, `manga`, `media`, `news`, `catalog`, `settings`) use it
  instead of session middleware. A profile is auto-created only when the database is empty.
- **Google OAuth removed:** auth routes, `GoogleSignIn`, `auth/session.ts`, `auth/password.ts`,
  `account-transfer.ts`, `google_sub`/`sessions` from the Drizzle schema, `@fastify/cookie` and
  `@node-rs/argon2` dependencies, and the `SESSION_SECRET`/`GOOGLE_*` variables from `env.ts`
  and `.env.example`. Local `.env` secrets were left untouched and are now inert.
- **Data preserved:** the local database was inspected before the change: one profile
  (`mohanapriyan732@gmail.com`) owns 37 games, 119 anime and 5 manga, with journey settings
  (2,650 h anime / 516 h games). No ownership was changed and no tables or columns were
  dropped; the `users`, `sessions` and `google_sub` objects remain in the database so nothing
  can be lost. `password_hash` stays because it is a NOT NULL column.
- **Future auth:** every media row is still scoped by `user_id`, so a session layer can be
  re-added without reworking the data model.

## Deployment notes
- There is no `vercel.json` in the repository (deployment settings live in the Vercel
  dashboard). Recommended API project settings: root directory = repository root (or
  `apps/api`), build command `npm run build:api`, install `npm install`, and only
  `PORT`/`WEB_ORIGIN`/`DATA_DIR` as environment variables. No auth secrets are needed.
- **Public access:** without authentication, anyone who can reach the deployment can read and
  change the collection. Protect the deployment itself (Vercel Deployment Protection,
  Cloudflare Access, or Basic Auth at a reverse proxy) or keep it local.

## Tests
| Test | Result |
| --- | --- |
| Pre-change database snapshot | 1 profile · 37 games · 119 anime · 5 manga · journey settings intact |
| Home with no session cookie | loads directly at `/`, no redirect to login |
| `/login` | redirects to `/` |
| API without session | `/api/profile`, `/api/dashboard`, `/api/games` return data (37 games, 119 anime, 26/115 completed) |
| Header | profile chip shows "Mohanapriyan" with no account menu |
| `npm run typecheck` | pass (api, web, shared) |
| `npm run build:api` / web production build | pass |

## Limitations
- A deployed database (if any) could not be inspected from here; consequently no account
  tables or columns were dropped anywhere.
- With no auth, the app must be protected externally if it is exposed publicly.

## Files
`apps/api/src/profile.ts` (new) · `apps/api/src/routes/profile.ts` (new) ·
`apps/api/src/app.ts` · `apps/api/src/env.ts` · `apps/api/src/seed.ts` ·
`apps/api/src/db/schema.ts` · `apps/api/src/routes/{anime,catalog,dashboard,games,manga,media,news,settings}.ts` ·
`apps/web/src/App.tsx` · `apps/web/src/components/Navigation.tsx` ·
`apps/web/src/season/SeasonalProvider.tsx` · `apps/web/src/api/client.ts` ·
`packages/shared/src/index.ts` · `.env.example` · `package.json` · `apps/api/package.json` ·
`README.md` · `docs/IMPLEMENTATION_REPORT.md`.
Deleted: `apps/api/src/routes/auth.ts`, `apps/api/src/auth/`, `apps/api/src/account-transfer.ts`,
`apps/web/src/auth/`, `apps/web/src/pages/{LoginPage,RegisterPage}.tsx`,
`apps/web/src/components/GoogleSignIn.tsx`.

---

# Update 10 — 2026-12-21: Vercel install command and API TypeScript pin

## Investigation
- `apps/api/package.json` declares `@types/node` as a production dependency and
  `package-lock.json` records it as a non-dev entry under the `@playverse/api` workspace, so
  hoisting is not the cause.
- Reproducing Vercel's install (`NODE_ENV=production`, `npm install --prefix=../..` from
  `apps/api`) installed `@types/node` but **omitted TypeScript and tsx** (dev dependencies).
  The `tsc` that produced the error therefore came from Vercel's global install, not from the
  project, so its version was not under the repository's control.
- `apps/api/tsconfig.json` keeps `"types": ["node"]` and the default `typeRoots`; both are
  correct. No `skipLibCheck` or tsconfig workaround was used.

## Changes
- `apps/api/vercel.json` (new): `installCommand` = `npm ci --prefix=../.. --include=dev`,
  `buildCommand` = `npm run build`.
- Added `typescript` `^7.1.2` to `apps/api` devDependencies, matching the root workspace, so
  the API build uses the intended compiler version.
- Added explicit `typeRoots` (`../../node_modules/@types`, `./node_modules/@types`) to
  `apps/api/tsconfig.json` so monorepo type discovery does not depend on ancestor-directory
  walking, and mirrored `@types/node` in the root devDependencies as a second safety net.
- Removed the stale `account:transfer` script from `apps/api/package.json` (its source file was
  deleted in Update 9).
- Regenerated `package-lock.json`.

## Exact Vercel settings (API project)
| Setting | Value |
| --- | --- |
| Root Directory | `apps/api` |
| Install Command | `npm ci --prefix=../.. --include=dev` |
| Build Command | `npm run build` |
| Environment variables | only `PORT`, `WEB_ORIGIN`, `DATA_DIR` if needed |

## Tests
| Test | Result |
| --- | --- |
| Clean copy + `npm ci --prefix=../.. --include=dev` (NODE_ENV=production) | `@types/node` and `typescript` present |
| Repeat clean-copy run with explicit `typeRoots` | 291 packages installed, `@types/node` at the root, API build exit 0, web build exit 0 |
| `tsc --version` in that install | 7.1.2 (project version) |
| `npm run build` in `apps/api` (clean copy) | exit 0 |
| `npm run build -w @playverse/web` (clean copy) | exit 0 |
| Local `npm run typecheck` / `build:api` / web build | pass |
| `npm audit` (reported, not force-fixed) | 5 vulnerabilities: esbuild via drizzle-kit (moderate, dev-only, fix downgrades drizzle-kit) and zod < 4.6.6 (high, fix requires zod 4 major) |

## Limitation
The Vercel deployment itself was not run from here; the exact install/build pipeline was
reproduced in a clean copy instead.

## Files
`apps/api/vercel.json` (new) · `apps/api/package.json` · `package-lock.json` · `README.md` ·
`docs/IMPLEMENTATION_REPORT.md`.

---

# Update 11 — 2026-12-21: production API runtime and frontend API origin

## Root causes found on the live Vercel deployments
- **API 500 (`FUNCTION_INVOCATION_FAILED`):** runtime logs showed
  `ERR_MODULE_NOT_FOUND: Cannot find module '/var/task/node_modules/@playverse/shared/src/index.ts'`.
  `@playverse/shared` exported raw TypeScript source, which the serverless runtime cannot load
  and which the function bundle did not contain.
- **Frontend 404:** the web client always fetched relative `/api`, ignoring the `VITE_API_URL`
  variable that exists in the Vercel frontend project, so requests hit the frontend domain.

## Changes
- `packages/shared/package.json` now points runtime `exports`/`main` at `dist/index.js` while
  the `types` condition keeps resolving the TypeScript source. `tsconfig.build.json` emits
  JS + declarations (`rootDir: src`).
- The API's `dev` and `build` scripts compile `packages/shared` first, so the serverless
  function always has a real JS module to trace. The root `postinstall` was removed: the
  frontend install is scoped to `apps/web` and has no root TypeScript, so installs must never
  depend on compiling shared.
- The Vite frontend bundles the shared TypeScript source through a `resolve.alias`, so the web
  deployment needs neither the shared `dist` build nor the root TypeScript.
- `apps/web/src/api/client.ts` reads `VITE_API_URL` (trailing slashes stripped) and falls back
  to the relative `/api` proxy used in development.

## Tests
| Test | Result |
| --- | --- |
| Plain Node resolution of `@playverse/shared` from `apps/api` | resolves to `packages/shared/dist/index.js` (31 exports) |
| Running API routes after the change | `/api/profile`, `/api/dashboard` (37 games), `/api/games`, `/api/anime`, `/api/settings/season` all 200 |
| Clean copy + `npm ci --prefix=../.. --include=dev` | 291 packages; API build produces shared `dist` |
| Clean copy frontend: `npm install` in `apps/web` (no root TypeScript, no shared dist) | install exit 0; `vite build` exit 0 |
| API build / web build in clean copies | exit 0 / exit 0 |
| `VITE_API_URL` embedding | value present in the built bundle when set |
| Full typecheck | pass |

## Limitations
- The Vercel runtime fix is verified locally; it still needs a redeploy to confirm on Vercel.
- `WEB_ORIGIN` and `VITE_API_URL` values are sensitive/encrypted in Vercel and were not
  decrypted, so their exact values could not be checked.

## Files
`packages/shared/package.json` · `packages/shared/tsconfig.build.json` (new) · `package.json` ·
`apps/web/src/api/client.ts` · `package-lock.json` · `README.md` ·
`docs/IMPLEMENTATION_REPORT.md`.

---

# Update 12 — 2026-12-21: Supabase runtime, single-owner access

## Implemented
- **Dual-mode database:** `apps/api/src/db/index.ts` uses the `pg` pool when `DATABASE_URL` is
  set (Supabase, TLS on, small pool) and embedded PGlite otherwise. Drizzle keeps the same
  PostgreSQL query surface, so no route was rewritten. `db/migrator.ts` applies migrations in
  both modes; `closeDatabase()` replaces direct PGlite shutdowns everywhere.
- **No PGlite filesystem use in hosted mode:** the data directory is only created on the
  embedded branch, which removes the Vercel `EROFS` crash.
- **Single-owner access:** `OWNER_PASSWORD` (server-side, never hardcoded), rate-limited login,
  generic credential errors, server-side sessions in the existing `sessions` table, signed
  httpOnly cookies (`SameSite=Lax` locally, `None; Secure` cross-origin in production), Origin
  check for state-changing requests, and a global guard over every `/api` route except health
  and `/api/auth/*`.
- **Frontend:** minimal login page, `AuthProvider`, protected routes, and the existing profile
  chip now opens a small menu with the profile and Sign out. The API client sends cookies.
- **Supabase data:** Phase 1 copied all records; the app now reads/writes that database when
  `DATABASE_URL` is present.

## Tests
| Test | Result |
| --- | --- |
| API suite, embedded PGlite mode | 22/22 checks pass |
| API suite, hosted Supabase mode | 22/22 checks pass |
| Anonymous read/write to collection | 401 |
| Wrong email / wrong password | 401 |
| Cross-origin write | 403 |
| Owner login → dashboard, games, anime, manga, settings, news | all 200 |
| Create/update/delete a game, count preserved | pass (37 before and after) |
| Logout revokes the session | 401 afterwards |
| Browser: signed-out redirect, login, Home, Vault, Anime, Universe, Transmission, anime detail | all render, no console or network errors |
| Reload keeps the session | pass |
| Typecheck / API build / web build | pass |

## Remaining (needs you)
- Set `OWNER_PASSWORD` in `.env` (and in Vercel) and restart; I used a temporary test value that
  was never written to disk.
- Vercel env vars and deployment require your approval (see README).

## Files
`apps/api/src/{env.ts,app.ts,index.ts,seed.ts,profile.ts}` ·
`apps/api/src/auth/session.ts` · `apps/api/src/routes/auth.ts` · `apps/api/src/db/{index,migrator,schema}.ts` ·
`apps/api/src/{data-import,anime-import,collection-update,media-ratings}.ts` · `apps/api/package.json` ·
`apps/web/src/{App.tsx,api/client.ts}` · `apps/web/src/auth/AuthContext.tsx` ·
`apps/web/src/pages/LoginPage.tsx` · `apps/web/src/components/Navigation.tsx` ·
`.env.example` · `package.json` · `README.md` · `docs/IMPLEMENTATION_REPORT.md`.
