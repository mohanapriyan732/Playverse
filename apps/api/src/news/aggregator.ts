import { XMLParser } from 'fast-xml-parser';
import { count, desc, eq, inArray, sql } from 'drizzle-orm';
import type { NewsCategory } from '@playverse/shared';
import { db } from '../db/index.js';
import { anime, games, newsArticles } from '../db/schema.js';
import { normalizeTitle, stripHtml, truncate } from '../lib/text.js';

/**
 * Gaming news aggregation.
 * Sources: official Steam news for games in the library (public API, no key)
 * and public RSS feeds from established outlets. Nothing is generated: every
 * article keeps its real title, link, source and publication date.
 */

const RSS_SOURCES = [
  { slug: 'pcgamer', name: 'PC Gamer', url: 'https://www.pcgamer.com/rss/', mediaType: 'gaming' as const },
  { slug: 'eurogamer', name: 'Eurogamer', url: 'https://www.eurogamer.net/feed', mediaType: 'gaming' as const },
  { slug: 'rps', name: 'Rock Paper Shotgun', url: 'https://www.rockpapershotgun.com/feed', mediaType: 'gaming' as const },
  { slug: 'gematsu', name: 'Gematsu', url: 'https://www.gematsu.com/feed', mediaType: 'gaming' as const },
  { slug: 'vg247', name: 'VG247', url: 'https://www.vg247.com/feed', mediaType: 'gaming' as const },
  { slug: 'ann', name: 'Anime News Network', url: 'https://www.animenewsnetwork.com/all/rss.xml', mediaType: 'anime' as const },
  { slug: 'mal-news', name: 'MyAnimeList News', url: 'https://myanimelist.net/rss/news.xml', mediaType: 'anime' as const },
  { slug: 'anime-corner', name: 'Anime Corner', url: 'https://animecorner.me/feed/', mediaType: 'anime' as const },
];

const MAX_ITEMS_PER_SOURCE = 30;
const KEEP_ARTICLES = 800;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  cdataPropName: '__cdata',
  trimValues: true,
});

function textOf(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) return textOf(value[0]);
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return textOf(record['#text'] ?? record.__cdata ?? '');
  }
  return '';
}

function firstUrl(...candidates: unknown[]): string | null {
  for (const candidate of candidates) {
    const list = Array.isArray(candidate) ? candidate : [candidate];
    for (const entry of list) {
      const url =
        typeof entry === 'string'
          ? entry
          : entry && typeof entry === 'object'
            ? textOf((entry as Record<string, unknown>)['@_url'])
            : '';
      if (url && /^https?:\/\//i.test(url)) return url;
    }
  }
  return null;
}

function safeUrl(value: string): string | null {
  return /^https?:\/\//i.test(value) ? value : null;
}

function cleanSummary(raw: string): string {
  const withoutBbcode = raw.replace(/\[[^\]]*\]/g, ' ');
  return truncate(stripHtml(withoutBbcode), 260);
}

export function categorize(text: string, fallback: NewsCategory = 'general'): NewsCategory {
  const value = text.toLowerCase();
  if (/\b(dlc|expansion pass|season pass|expansion)\b/.test(value)) return 'dlc';
  if (/\b(patch|hotfix|update|updated|balance changes|buff|nerf)\b/.test(value)) return 'update';
  if (/\b(release|released|launches|launch|out now|available now|release date)\b/.test(value))
    return 'release';
  if (/\b(announce|announced|reveal|unveil|delayed|delay)\b/.test(value)) return 'announcement';
  if (/\b(studio|developer|layoff|acquisition|hiring)\b/.test(value)) return 'developer';
  return fallback;
}

function matchLibraryGame(text: string, library: { title: string }[]): string | null {
  const normalized = ` ${normalizeTitle(text)} `;
  for (const game of library) {
    const title = normalizeTitle(game.title);
    if (title.length >= 6 && normalized.includes(` ${title} `)) return game.title;
  }
  return null;
}

interface ArticleCandidate {
  externalId: string;
  title: string;
  url: string;
  imageUrl: string | null;
  source: string;
  category: NewsCategory;
  mediaType: 'gaming' | 'anime';
  summary: string | null;
  publishedAt: Date;
  relatedGameTitle: string | null;
  steamAppId: number | null;
}

interface Libraries {
  games: { title: string }[];
  anime: { title: string }[];
}

async function fetchRssSource(
  source: (typeof RSS_SOURCES)[number],
  libraries: Libraries,
): Promise<ArticleCandidate[]> {
  const response = await fetch(source.url, {
    headers: { accept: 'application/rss+xml, application/xml, text/xml', 'user-agent': 'Playverse/1.0 (news reader)' },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`${source.name} feed responded HTTP ${response.status}`);
  const xml = await response.text();
  const parsed = parser.parse(xml) as Record<string, any>;
  const rawItems = parsed?.rss?.channel?.item ?? parsed?.feed?.entry ?? [];
  const items = (Array.isArray(rawItems) ? rawItems : [rawItems]).slice(0, MAX_ITEMS_PER_SOURCE);
  const library = source.mediaType === 'anime' ? libraries.anime : libraries.games;

  const results: ArticleCandidate[] = [];
  for (const item of items) {
    const title = stripHtml(textOf(item.title));
    const link = safeUrl(
      textOf(item.link) ||
        (typeof item.link === 'object' && item.link ? textOf(item.link['@_href']) : '') ||
        textOf(item.guid),
    );
    const publishedRaw = textOf(item.pubDate) || textOf(item.published) || textOf(item.updated);
    const publishedAt = new Date(publishedRaw);
    if (!title || !link || Number.isNaN(publishedAt.getTime())) continue;

    const content = [textOf(item['content:encoded']), textOf(item.description), textOf(item.summary)]
      .filter(Boolean)
      .join(' ');
    const imageMatch = /<img[^>]+src=["']([^"']+)["']/i.exec(content);
    const imageUrl =
      firstUrl(item['media:content'], item['media:thumbnail'], item.enclosure, imageMatch?.[1]) ?? null;
    const summary = cleanSummary(content) || null;
    const related = matchLibraryGame(`${title} ${summary ?? ''}`, library);

    results.push({
      externalId: `rss:${source.slug}:${link}`,
      title,
      url: link,
      imageUrl,
      source: source.name,
      category: categorize(`${title} ${summary ?? ''}`, related ? 'library' : 'general'),
      mediaType: source.mediaType,
      summary,
      publishedAt,
      relatedGameTitle: related,
      steamAppId: null,
    });
  }
  return results;
}

async function fetchSteamNews(
  game: { title: string; steamAppId: number | null },
): Promise<ArticleCandidate[]> {
  if (!game.steamAppId) return [];
  const response = await fetch(
    `https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${game.steamAppId}&count=10&maxlength=600&format=json`,
    { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(12_000) },
  );
  if (!response.ok) throw new Error(`Steam news for ${game.title} responded HTTP ${response.status}`);
  const payload = (await response.json()) as {
    appnews?: { newsitems?: { gid: string; title: string; url?: string; contents: string; date: number; feedname?: string }[] };
  };
  const items = payload.appnews?.newsitems ?? [];
  return items.flatMap((item) => {
    const url = safeUrl(item.url ?? '');
    if (!url || !item.title) return [];
    const summary = cleanSummary(item.contents) || null;
    return [
      {
        externalId: `steam:${game.steamAppId}:${item.gid}`,
        title: item.title,
        url,
        imageUrl: null,
        source: item.feedname ? `Steam · ${item.feedname}` : 'Steam',
        category: categorize(`${item.title} ${summary ?? ''}`, 'library'),
        mediaType: 'gaming',
        summary,
        publishedAt: new Date(item.date * 1000),
        relatedGameTitle: game.title,
        steamAppId: game.steamAppId,
      },
    ];
  });
}

let refreshInFlight: Promise<RefreshResult> | null = null;

export interface RefreshResult {
  added: number;
  total: number;
  errors: string[];
}

export async function refreshNews(userId: string): Promise<RefreshResult> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const [library, animeLibrary] = await Promise.all([
      db
        .select({ title: games.title, steamAppId: games.steamAppId })
        .from(games)
        .where(eq(games.userId, userId)),
      db.select({ title: anime.title }).from(anime).where(eq(anime.userId, userId)),
    ]);

    const [before] = await db.select({ value: count() }).from(newsArticles);

    const settled = await Promise.allSettled([
      ...RSS_SOURCES.map((source) => fetchRssSource(source, { games: library, anime: animeLibrary })),
      ...library.map((game) => fetchSteamNews(game)),
    ]);

    const errors: string[] = [];
    const candidates = new Map<string, ArticleCandidate>();
    for (const result of settled) {
      if (result.status === 'rejected') {
        errors.push(String(result.reason?.message ?? result.reason));
        continue;
      }
      for (const article of result.value) candidates.set(article.externalId, article);
    }

    const rows = [...candidates.values()]
      .filter((article) => !Number.isNaN(article.publishedAt.getTime()))
      .map((article) => ({
        id: crypto.randomUUID(),
        externalId: article.externalId,
        title: article.title.slice(0, 500),
        url: article.url,
        imageUrl: article.imageUrl,
        source: article.source.slice(0, 120),
        category: article.category,
        mediaType: article.mediaType,
        summary: article.summary,
        publishedAt: article.publishedAt,
        relatedGameTitle: article.relatedGameTitle,
        steamAppId: article.steamAppId,
        fetchedAt: new Date(),
      }));

    if (rows.length > 0) {
      await db
        .insert(newsArticles)
        .values(rows)
        .onConflictDoUpdate({
          target: newsArticles.externalId,
          set: {
            title: sql`excluded.title`,
            summary: sql`excluded.summary`,
            imageUrl: sql`excluded.image_url`,
            category: sql`excluded.category`,
            mediaType: sql`excluded.media_type`,
            relatedGameTitle: sql`excluded.related_game_title`,
            publishedAt: sql`excluded.published_at`,
            fetchedAt: sql`excluded.fetched_at`,
          },
        });
    }

    const [after] = await db.select({ value: count() }).from(newsArticles);
    const total = Number(after?.value ?? 0);
    const added = Math.max(0, total - Number(before?.value ?? 0));

    // Prune the oldest cached articles.
    const keepIds = await db
      .select({ id: newsArticles.id })
      .from(newsArticles)
      .orderBy(desc(newsArticles.publishedAt))
      .limit(KEEP_ARTICLES);
    const keep = new Set(keepIds.map((row) => row.id));
    const all = await db.select({ id: newsArticles.id }).from(newsArticles);
    const stale = all.filter((row) => !keep.has(row.id)).map((row) => row.id);
    if (stale.length) await db.delete(newsArticles).where(inArray(newsArticles.id, stale));

    return { added, total, errors };
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

export async function latestFetchTime(): Promise<string | null> {
  const [row] = await db
    .select({ fetchedAt: newsArticles.fetchedAt })
    .from(newsArticles)
    .orderBy(desc(newsArticles.fetchedAt))
    .limit(1);
  return row?.fetchedAt.toISOString() ?? null;
}
