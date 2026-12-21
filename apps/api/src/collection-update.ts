/**
 * Applies the approved 2026 collection update safely.
 *
 *   npm run collection:update              (dry run: report only)
 *   npm run collection:update -- --apply   (one transaction)
 *
 * Existing records keep their metadata, notes, ratings and dates. Only the
 * approved status changes and, where a record has no notes, the supplied
 * progress note are written. Re-running is a no-op.
 */
import { eq } from 'drizzle-orm';
import { closeDatabase, db } from './db/index.js';
import { games, users } from './db/schema.js';
import { runMigrations } from './db/migrator.js';
import { collectionRecords, type CollectionRecord } from './collection-update-data.js';
import { normalizeTitle } from './lib/text.js';

const apply = process.argv.includes('--apply');

const steamCover = (appId: number) =>
  `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900.jpg`;
const steamHero = (appId: number) =>
  `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/library_hero.jpg`;

function assetSourceFor(record: CollectionRecord): string | null {
  if (record.steamAppId) {
    return `Steam Store API (official artwork), appid ${record.steamAppId}, retrieved 2026-12-20`;
  }
  if (record.artAppId) {
    return `Steam Store API (artwork from the containing collection), appid ${record.artAppId}, retrieved 2026-12-20`;
  }
  return null;
}

async function main() {
  await runMigrations();

  const user = (await db.select().from(users).limit(1))[0];
  if (!user) throw new Error('No account exists. Register or seed an account first.');

  const existing = await db.select().from(games).where(eq(games.userId, user.id));
  const byTitle = new Map(existing.map((game) => [game.normalizedTitle, game]));
  const bySteam = new Map(
    existing.filter((game) => game.steamAppId !== null).map((game) => [game.steamAppId!, game]),
  );

  interface PlannedUpdate {
    id: string;
    title: string;
    patch: Record<string, unknown>;
    reasons: string[];
  }

  const updates: PlannedUpdate[] = [];
  const inserts: CollectionRecord[] = [];
  const skipped: string[] = [];

  for (const record of collectionRecords) {
    const match =
      byTitle.get(normalizeTitle(record.title)) ??
      (record.steamAppId ? bySteam.get(record.steamAppId) : undefined);

    if (!match) {
      inserts.push(record);
      continue;
    }

    const patch: Record<string, unknown> = {};
    const reasons: string[] = [];

    if (match.status !== record.status) {
      patch.status = record.status;
      reasons.push(`status ${match.status} → ${record.status}`);
    }
    if (record.notesFill && !match.notes) {
      patch.notes = record.notesFill;
      reasons.push('progress note added (no existing notes)');
    }
    if (record.ngPlusCount !== undefined && match.ngPlusCount === 0 && record.ngPlusCount > 0) {
      patch.ngPlusCount = record.ngPlusCount;
      reasons.push(`NG+ ${record.ngPlusCount}`);
    }
    if (record.favorite && !match.favorite) {
      patch.favorite = true;
      reasons.push('favorite');
    }
    if (record.playtimeHours != null && match.playtimeHours == null) {
      patch.playtimeHours = record.playtimeHours.toFixed(1);
      reasons.push(`playtime ${record.playtimeHours} h`);
    }

    if (Object.keys(patch).length > 0) {
      updates.push({ id: match.id, title: match.title, patch, reasons });
    } else {
      skipped.push(match.title);
    }
  }

  const insertCounts = inserts.reduce<Record<string, number>>((acc, record) => {
    acc[record.status] = (acc[record.status] ?? 0) + 1;
    return acc;
  }, {});

  console.log(`\nPLAYVERSE collection update ${apply ? '' : '(dry run) '}for ${user.email}`);
  console.log(`Existing records: ${existing.length}`);
  console.log(`Planned updates: ${updates.length}`);
  for (const update of updates) console.log(`  • ${update.title}: ${update.reasons.join(', ')}`);
  console.log(`Planned inserts: ${inserts.length}`);
  for (const [status, count] of Object.entries(insertCounts)) console.log(`  • ${status}: ${count}`);
  console.log(`Already up to date: ${skipped.length}`);

  if (!apply) {
    console.log('\nNo changes written. Re-run with --apply to commit.\n');
    await closeDatabase();
    return;
  }

  await db.transaction(async (tx) => {
    for (const update of updates) {
      await tx
        .update(games)
        .set({ ...update.patch, updatedAt: new Date() })
        .where(eq(games.id, update.id));
    }

    for (const record of inserts) {
      const artAppId = record.artAppId ?? record.steamAppId ?? null;
      await tx
        .insert(games)
        .values({
          id: crypto.randomUUID(),
          userId: user.id,
          title: record.title,
          normalizedTitle: normalizeTitle(record.title),
          steamAppId: record.steamAppId ?? null,
          source: record.steamAppId ? 'steam-metadata' : 'manual',
          description: record.description ?? null,
          coverUrl: record.coverUrl ?? (artAppId ? steamCover(artAppId) : null),
          heroUrl: record.heroUrl ?? (artAppId ? steamHero(artAppId) : null),
          screenshots: record.screenshots ?? [],
          developer: record.developer ?? null,
          publisher: record.publisher ?? null,
          releaseDate: record.releaseDate ?? null,
          genres: record.genres ?? [],
          platforms: record.platforms ?? [],
          status: record.status,
          playtimeHours: record.playtimeHours == null ? null : record.playtimeHours.toFixed(1),
          ngPlusCount: record.ngPlusCount ?? 0,
          notes: record.notesFill ?? null,
          favorite: record.favorite ?? false,
          assetSource: assetSourceFor(record),
        })
        .onConflictDoNothing({ target: [games.userId, games.normalizedTitle] });
    }
  });

  const final = await db.select({ status: games.status }).from(games).where(eq(games.userId, user.id));
  const counts = final.reduce<Record<string, number>>((acc, row) => {
    acc[row.status] = (acc[row.status] ?? 0) + 1;
    return acc;
  }, {});
  console.log(`\nApplied in one transaction. Collection now ${final.length} records.`);
  console.log(Object.entries(counts).map(([status, count]) => `${status}: ${count}`).join(' · '));
  console.log('');

  await closeDatabase();
}

await main();
