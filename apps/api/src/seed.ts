import { randomBytes } from 'node:crypto';
import { asc, count, eq } from 'drizzle-orm';
import { closeDatabase, db } from './db/index.js';
import { games, users } from './db/schema.js';
import { runMigrations } from './db/migrator.js';
import { seedGames, steamAssetSource } from './seed-data.js';
import { normalizeTitle } from './lib/text.js';

const PROFILE_EMAIL = 'commander@playverse.local';

async function main() {
  await runMigrations();

  let user = (
    await db.select().from(users).orderBy(asc(users.createdAt)).limit(1)
  )[0];

  if (!user) {
    user = (
      await db
        .insert(users)
        .values({
          id: crypto.randomUUID(),
          email: PROFILE_EMAIL,
          displayName: 'Commander',
          // Unusable random value: single-user mode has no password sign-in.
          passwordHash: randomBytes(32).toString('base64url'),
        })
        .returning()
    )[0]!;
    console.log(`Created the local profile ${PROFILE_EMAIL}.`);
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
  await closeDatabase();
}

await main();
