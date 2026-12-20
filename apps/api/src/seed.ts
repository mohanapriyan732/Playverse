import { asc, count, eq } from 'drizzle-orm';
import { hash } from '@node-rs/argon2';
import { db, pglite } from './db/index.js';
import { games, users } from './db/schema.js';
import { runMigrations } from './db/migrator.js';
import { seedGames, steamAssetSource } from './seed-data.js';
import { normalizeTitle } from './lib/text.js';

const DEMO_EMAIL = 'commander@playverse.local';
const DEMO_PASSWORD = 'playverse123';

async function main() {
  await runMigrations();

  let user = (
    await db.select().from(users).orderBy(asc(users.createdAt)).limit(1)
  )[0];

  if (!user) {
    const passwordHash = await hash(DEMO_PASSWORD);
    user = (
      await db
        .insert(users)
        .values({
          id: crypto.randomUUID(),
          email: DEMO_EMAIL,
          displayName: 'Commander',
          passwordHash,
        })
        .returning()
    )[0]!;
    console.log(`Created demo account ${DEMO_EMAIL} (password: ${DEMO_PASSWORD}).`);
  } else {
    console.log(`Seeding collection for ${user.email}.`);
  }

  let inserted = 0;
  for (const game of seedGames) {
    const rows = await db
      .insert(games)
      .values({
        id: crypto.randomUUID(),
        userId: user.id,
        title: game.title,
        normalizedTitle: normalizeTitle(game.title),
        steamAppId: game.steamAppId,
        source: 'steam-metadata',
        description: game.description,
        coverUrl: game.coverUrl,
        heroUrl: game.heroUrl,
        screenshots: game.screenshots,
        developer: game.developer,
        publisher: game.publisher,
        releaseDate: game.releaseDate,
        genres: game.genres,
        platforms: game.platforms,
        status: game.status,
        playtimeHours:
          game.playtimeHours === null ? null : game.playtimeHours.toFixed(1),
        ngPlusCount: game.ngPlusCount,
        notes: game.notes,
        favorite: game.favorite,
        assetSource: steamAssetSource(game.steamAppId),
      })
      .onConflictDoNothing({ target: [games.userId, games.normalizedTitle] })
      .returning({ id: games.id });
    if (rows.length > 0) inserted += 1;
  }

  const total =
    (await db.select({ value: count() }).from(games).where(eq(games.userId, user.id)))[0]?.value ?? 0;

  console.log(
    `Seed complete: ${inserted} new game(s) inserted, ${total} in the collection (existing records and personal edits preserved).`,
  );
  await pglite.close();
}

await main();
