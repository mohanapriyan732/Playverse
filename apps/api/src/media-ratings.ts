/**
 * Backfills external (community) scores without touching personal ratings.
 *
 *   npm run media:ratings
 *
 * - Games: Steam review summary, stored as % positive (0–100).
 * - Anime: AniList average score (0–100).
 *
 * Run with the API stopped (it owns the embedded database).
 */
import { eq, isNotNull } from 'drizzle-orm';
import { closeDatabase, db } from './db/index.js';
import { anime, games } from './db/schema.js';
import { runMigrations } from './db/migrator.js';
import { getAniListDetails } from './providers/anilist.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function metacriticScore(appId: number): Promise<number | null> {
  const response = await fetch(
    `https://store.steampowered.com/api/appdetails?appids=${appId}&cc=us&l=en`,
    { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(12_000) },
  );
  if (!response.ok) return null;
  const json = (await response.json()) as Record<
    string,
    { data?: { metacritic?: { score?: number } } }
  >;
  const score = json[String(appId)]?.data?.metacritic?.score;
  return typeof score === 'number' ? score : null;
}

async function main() {
  await runMigrations();
  const refresh = process.argv.includes('--refresh');

  let gamesUpdated = 0;
  const gameRows = await db.select().from(games);
  for (const game of gameRows) {
    if (!game.steamAppId) continue;
    if (!refresh && game.externalScore !== null) continue;
    const score = await metacriticScore(game.steamAppId).catch(() => null);
    if (score === null) continue;
    await db
      .update(games)
      .set({ externalScore: score.toFixed(1), externalScoreSource: 'Metacritic (via Steam)' })
      .where(eq(games.id, game.id));
    gamesUpdated += 1;
  }

  let animeUpdated = 0;
  let animeFailed = 0;
  const animeRows = await db.select().from(anime).where(isNotNull(anime.providerId));
  for (const row of animeRows) {
    if (!refresh && row.externalScore !== null) continue;
    try {
      const details = await getAniListDetails('anime', Number(row.providerId));
      if (details?.averageScore != null) {
        await db
          .update(anime)
          .set({
            externalScore: details.averageScore.toFixed(1),
            externalScoreSource: 'AniList average score',
          })
          .where(eq(anime.id, row.id));
        animeUpdated += 1;
      }
    } catch {
      animeFailed += 1;
    }
    await sleep(800);
  }

  console.log(`\nExternal scores`);
  console.log(`  games: ${gamesUpdated} updated from Metacritic (via Steam)`);
  console.log(`  anime: ${animeUpdated} updated from AniList${animeFailed ? ` · ${animeFailed} failed` : ''}`);
  console.log('');

  await closeDatabase();
}

await main();
