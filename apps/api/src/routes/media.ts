import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { MediaSearchResponse, MediaSearchResult } from '@playverse/shared';
import { requireUser } from '../auth/session.js';
import { db } from '../db/index.js';
import { anime, games, manga } from '../db/schema.js';
import { HttpError } from '../lib/errors.js';
import { getAniListDetails, searchAniList } from '../providers/anilist.js';
import { searchSteamCatalog } from '../providers/steamStore.js';

/**
 * One search contract for every media type. Providers stay separate; the
 * shape returned to the Add Title dialog is shared.
 */

const searchSchema = z.object({
  type: z.enum(['game', 'anime', 'manga']),
  q: z.string().trim().min(2).max(100),
});

const detailsSchema = z.object({
  type: z.enum(['anime', 'manga']),
  id: z.coerce.number().int().positive(),
});

async function ownedProviderIds(
  userId: string,
  type: 'game' | 'anime' | 'manga',
): Promise<Set<string>> {
  if (type === 'game') {
    const rows = await db.select({ id: games.steamAppId }).from(games).where(eq(games.userId, userId));
    return new Set(rows.flatMap((row) => (row.id === null ? [] : [String(row.id)])));
  }
  if (type === 'anime') {
    const rows = await db.select({ id: anime.providerId }).from(anime).where(eq(anime.userId, userId));
    return new Set(rows.flatMap((row) => (row.id ? [row.id] : [])));
  }
  const rows = await db.select({ id: manga.providerId }).from(manga).where(eq(manga.userId, userId));
  return new Set(rows.flatMap((row) => (row.id ? [row.id] : [])));
}

export async function mediaRoutes(app: FastifyInstance) {
  app.get(
    '/search',
    { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } },
    async (request): Promise<MediaSearchResponse> => {
      const user = await requireUser(request);
      const { type, q } = searchSchema.parse(request.query);
      const owned = await ownedProviderIds(user.id, type);

      try {
        if (type === 'game') {
          const results = await searchSteamCatalog(q);
          const mapped: MediaSearchResult[] = results.map((game) => ({
            mediaType: 'game',
            provider: 'steam',
            providerId: String(game.steamAppId),
            title: game.title,
            subtitle:
              [game.developer, game.releaseDate].filter(Boolean).join(' · ') || null,
            coverUrl: game.coverUrl,
            bannerUrl: game.heroUrl,
            description: game.description,
            year: null,
            format: 'Game',
            genres: game.genres,
            owned: owned.has(String(game.steamAppId)),
          }));
          return { source: 'Steam Store', results: mapped };
        }

        const results = await searchAniList(type, q);
        return {
          source: 'AniList',
          results: results.map(({ aliases: _aliases, ...result }) => ({
            ...result,
            owned: owned.has(result.providerId),
          })),
        };
      } catch (error) {
        request.log.warn({ err: error }, 'Metadata search failed');
        throw new HttpError(
          502,
          'The metadata provider could not be reached. You can still add the title manually.',
        );
      }
    },
  );

  app.get('/details', async (request) => {
    await requireUser(request);
    const { type, id } = detailsSchema.parse(request.query);
    try {
      const details = await getAniListDetails(type, id);
      if (!details) throw new HttpError(404, 'Title not found at the metadata provider.');
      return { details };
    } catch (error) {
      if (error instanceof HttpError) throw error;
      throw new HttpError(502, 'The metadata provider could not be reached.');
    }
  });
}
