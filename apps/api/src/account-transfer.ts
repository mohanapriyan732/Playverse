import { eq } from 'drizzle-orm';
import { db } from './db/index.js';
import { runMigrations } from './db/migrator.js';
import {
  anime,
  games,
  manga,
  mediaLinks,
  newsBookmarks,
  sessions,
  userSettings,
  users,
} from './db/schema.js';

/**
 * Moves the existing collection onto a Gmail account so Google sign-in lands
 * in the same universe.
 *
 *   npm run account:transfer -- mohanapriyan732@gmail.com "Mohanapriyan"
 *
 * When the Gmail account does not exist yet, the account that owns the
 * collection is simply renamed (ids, sessions and settings stay intact).
 * When it already exists, the collection rows are merged into it.
 */
const TARGET_EMAIL = (process.argv[2] ?? 'mohanapriyan732@gmail.com').trim().toLowerCase();
const TARGET_NAME = (process.argv[3] ?? 'Mohanapriyan').trim();

async function main() {
  const applied = await runMigrations();
  if (applied.length > 0) console.log(`Applied migrations: ${applied.join(', ')}`);

  const allUsers = await db.select().from(users);
  if (allUsers.length === 0) throw new Error('No accounts exist yet.');

  const target = allUsers.find((user) => user.email === TARGET_EMAIL);

  // The account that owns the collection: most games, then oldest account.
  const gameOwners = await db.select({ userId: games.userId }).from(games);
  const tally = new Map<string, number>();
  for (const row of gameOwners) tally.set(row.userId, (tally.get(row.userId) ?? 0) + 1);
  const owner = [...allUsers].sort(
    (a, b) =>
      (tally.get(b.id) ?? 0) - (tally.get(a.id) ?? 0) || a.createdAt.getTime() - b.createdAt.getTime(),
  )[0]!;

  if (target) {
    if (target.id === owner.id) {
      console.log(`${TARGET_EMAIL} already owns the collection. Nothing to do.`);
      return;
    }
    await db.update(games).set({ userId: target.id }).where(eq(games.userId, owner.id));
    await db.update(anime).set({ userId: target.id }).where(eq(anime.userId, owner.id));
    await db.update(manga).set({ userId: target.id }).where(eq(manga.userId, owner.id));
    await db.update(newsBookmarks).set({ userId: target.id }).where(eq(newsBookmarks.userId, owner.id));
    await db.update(mediaLinks).set({ userId: target.id }).where(eq(mediaLinks.userId, owner.id));

    const [targetSettings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, target.id))
      .limit(1);
    if (targetSettings) {
      await db.delete(userSettings).where(eq(userSettings.userId, owner.id));
    } else {
      await db.update(userSettings).set({ userId: target.id }).where(eq(userSettings.userId, owner.id));
    }
    // Keep the current browser signed in as the Gmail account.
    await db.update(sessions).set({ userId: target.id }).where(eq(sessions.userId, owner.id));

    console.log(`Merged ${owner.email} into ${TARGET_EMAIL} (${target.id}).`);
    return;
  }

  await db
    .update(users)
    .set({ email: TARGET_EMAIL, displayName: TARGET_NAME })
    .where(eq(users.id, owner.id));
  console.log(`Renamed ${owner.email} -> ${TARGET_EMAIL} (${owner.id}).`);
  console.log('Games, anime, manga, settings and the current session stayed attached.');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
