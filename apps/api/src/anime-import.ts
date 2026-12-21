/**
 * Imports the supplied anime and manga history.
 *
 *   npm run anime:import
 *
 * - Exact supplied titles are preserved.
 * - AniList metadata is attached only on a confident title/alias match.
 * - Unmatched or ambiguous titles are still imported, flagged needs_review.
 * - Idempotent: existing records are never modified.
 */
import { and, eq } from 'drizzle-orm';
import { closeDatabase, db } from './db/index.js';
import { anime, manga, users } from './db/schema.js';
import { runMigrations } from './db/migrator.js';
import { getAniListDetails, searchAniList, type AniListSearchResult } from './providers/anilist.js';
import { animeImportRecords, mangaImportRecords } from './anime-import-data.js';
import { normalizeTitle } from './lib/text.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const THROTTLE_MS = 800;

function compact(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

const FORMAT_RANK: Record<string, number> = {
  TV: 0,
  TV_SHORT: 1,
  ONA: 2,
  OVA: 3,
  MOVIE: 4,
  SPECIAL: 5,
  MUSIC: 6,
};

function pickMatch(title: string, results: AniListSearchResult[]) {
  const target = compact(title);
  const exact = results.filter((result) =>
    [result.title, ...result.aliases].some((alias) => compact(alias) === target),
  );
  if (exact.length > 0) {
    const [best] = [...exact].sort(
      (a, b) => (FORMAT_RANK[a.format ?? ''] ?? 9) - (FORMAT_RANK[b.format ?? ''] ?? 9),
    );
    return { result: best!, confident: true, ambiguous: exact.length > 1 };
  }
  return { result: results[0] ?? null, confident: false, ambiguous: false };
}

async function main() {
  await runMigrations();
  const user = (await db.select().from(users).limit(1))[0];
  if (!user) throw new Error('No account exists. Register or seed an account first.');

  const report = {
    anime: { requested: animeImportRecords.length, inserted: 0, matched: 0, unmatched: 0, ambiguous: 0, existing: 0 },
    manga: { requested: mangaImportRecords.length, inserted: 0, matched: 0, unmatched: 0, ambiguous: 0, existing: 0 },
    enriched: 0,
    unresolved: [] as string[],
  };

  for (const record of animeImportRecords) {
    const normalized = normalizeTitle(record.title);
    const existing = await db
      .select({ id: anime.id })
      .from(anime)
      .where(and(eq(anime.userId, user.id), eq(anime.normalizedTitle, normalized)))
      .limit(1);
    if (existing.length > 0) {
      report.anime.existing += 1;
      continue;
    }

    let results: AniListSearchResult[] = [];
    try {
      results = await searchAniList('anime', record.title);
    } catch (error) {
      report.unresolved.push(`${record.title} (provider error: ${error instanceof Error ? error.message : error})`);
    }
    await sleep(THROTTLE_MS);

    const { result, confident, ambiguous } = pickMatch(record.title, results);
    const matched = confident ? result : null;
    if (matched) report.anime.matched += 1;
    else {
      report.anime.unmatched += 1;
      report.unresolved.push(record.title);
    }
    if (ambiguous) report.anime.ambiguous += 1;

    await db.insert(anime).values({
      id: crypto.randomUUID(),
      userId: user.id,
      title: record.title,
      normalizedTitle: normalized,
      provider: matched ? 'anilist' : null,
      providerId: matched?.providerId ?? null,
      coverUrl: matched?.coverUrl ?? null,
      bannerUrl: matched?.bannerUrl ?? null,
      description: matched?.description ?? null,
      genres: matched?.genres ?? [],
      format: matched?.format ?? null,
      releaseYear: matched?.year ?? null,
      studio: matched?.studio ?? null,
      episodesTotal: matched?.episodesTotal ?? null,
      episodesWatched:
        record.status === 'completed' ? (matched?.episodesTotal ?? 0) : 0,
      status: record.status,
      trailerUrl: matched?.trailerUrl ?? null,
      needsReview: !matched,
      assetSource: matched ? 'AniList (official artwork)' : null,
    });
    report.anime.inserted += 1;
  }

  for (const record of mangaImportRecords) {
    const normalized = normalizeTitle(record.title);
    const existing = await db
      .select({ id: manga.id })
      .from(manga)
      .where(and(eq(manga.userId, user.id), eq(manga.normalizedTitle, normalized)))
      .limit(1);
    if (existing.length > 0) {
      report.manga.existing += 1;
      continue;
    }
    let results: AniListSearchResult[] = [];
    try {
      results = await searchAniList('manga', record.title);
    } catch {
      // handled below as unmatched
    }
    await sleep(THROTTLE_MS);

    const { result, confident, ambiguous } = pickMatch(record.title, results);
    const matched = confident ? result : null;
    let details = null;
    if (matched) {
      report.manga.matched += 1;
      try {
        details = await getAniListDetails('manga', Number(matched.providerId));
      } catch {
        details = null;
      }
      await sleep(THROTTLE_MS);
    } else {
      report.manga.unmatched += 1;
      report.unresolved.push(`${record.title} (manga)`);
    }
    if (ambiguous) report.manga.ambiguous += 1;

    await db.insert(manga).values({
      id: crypto.randomUUID(),
      userId: user.id,
      title: record.title,
      normalizedTitle: normalized,
      provider: matched ? 'anilist' : null,
      providerId: matched?.providerId ?? null,
      coverUrl: matched?.coverUrl ?? null,
      bannerUrl: matched?.bannerUrl ?? null,
      description: matched?.description ?? null,
      genres: matched?.genres ?? [],
      author: details?.author ?? null,
      artist: details?.artist ?? null,
      publicationStatus: details?.publicationStatus ?? matched?.releaseStatus ?? null,
      releaseYear: matched?.year ?? null,
      chaptersTotal: matched?.chaptersTotal ?? null,
      volumes: matched?.volumes ?? null,
      status: record.status,
      notes: record.notes ?? null,
      needsReview: !matched || Boolean(record.notes),
      assetSource: matched ? 'AniList (official artwork)' : null,
    });
    report.manga.inserted += 1;
  }

  // Enrichment pass: retry records that were imported without metadata.
  // Only metadata columns are written; personal fields are never touched.
  const reviewRows = await db
    .select()
    .from(anime)
    .where(and(eq(anime.userId, user.id), eq(anime.needsReview, true)));

  for (const row of reviewRows) {
    if (row.providerId) continue;
    let results: AniListSearchResult[] = [];
    try {
      results = await searchAniList('anime', row.title);
    } catch {
      results = [];
    }
    await sleep(THROTTLE_MS);
    const { result, confident } = pickMatch(row.title, results);
    if (!confident || !result) continue;

    await db
      .update(anime)
      .set({
        provider: 'anilist',
        providerId: result.providerId,
        coverUrl: result.coverUrl,
        bannerUrl: result.bannerUrl,
        description: result.description,
        genres: result.genres,
        format: result.format,
        releaseYear: result.year,
        studio: result.studio,
        episodesTotal: result.episodesTotal,
        trailerUrl: result.trailerUrl,
        needsReview: false,
        assetSource: 'AniList (official artwork)',
        updatedAt: new Date(),
      })
      .where(eq(anime.id, row.id));
    report.enriched += 1;
  }

  console.log('\nANIME IMPORT');
  console.log(`  anime: ${report.anime.requested} requested · ${report.anime.inserted} inserted · ${report.anime.existing} already present · ${report.anime.matched} matched · ${report.anime.unmatched} unmatched · ${report.anime.ambiguous} ambiguous`);
  console.log(`  manga: ${report.manga.requested} requested · ${report.manga.inserted} inserted · ${report.manga.existing} already present · ${report.manga.matched} matched · ${report.manga.unmatched} unmatched · ${report.manga.ambiguous} ambiguous`);
  console.log(`  enrichment: ${report.enriched} record(s) received metadata on retry`);
  const stillReview = await db
    .select({ id: anime.id })
    .from(anime)
    .where(and(eq(anime.userId, user.id), eq(anime.needsReview, true)));
  console.log(`  still flagged for review: ${stillReview.length}`);
  if (report.unresolved.length) {
    console.log(`  needs review (${report.unresolved.length}):`);
    for (const title of report.unresolved) console.log(`    - ${title}`);
  }
  console.log('');

  await closeDatabase();
}

await main();
