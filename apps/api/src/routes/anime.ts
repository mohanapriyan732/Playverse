import { and, eq, or } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { ANIME_STATUSES, createAnimeSchema, updateAnimeSchema, type AnimeRecord } from '@playverse/shared';
import { requireUser } from '../auth/session.js';
import { db } from '../db/index.js';
import { anime } from '../db/schema.js';
import { HttpError } from '../lib/errors.js';
import { toAnime } from '../lib/serializers.js';
import { normalizeTitle } from '../lib/text.js';

const listQuery = z.object({
  q: z.string().trim().max(200).optional(),
  status: z.enum(ANIME_STATUSES).optional(),
  favorite: z.enum(['true', 'false']).optional(),
  sort: z.enum(['recent', 'title', 'rating', 'progress']).optional(),
});

const idParams = z.object({ id: z.string().uuid() });

const patchKeys = [
  'title', 'provider', 'providerId', 'coverUrl', 'bannerUrl', 'description', 'genres', 'format',
  'releaseYear', 'studio', 'episodesTotal', 'episodesWatched', 'seasons', 'status', 'startDate',
  'completionDate', 'rewatchCount', 'favorite', 'notes', 'trailerUrl', 'needsReview', 'assetSource',
] as const;

export async function animeRoutes(app: FastifyInstance) {
  app.get('/', async (request) => {
    const user = await requireUser(request);
    const query = listQuery.parse(request.query);
    let list = (await db.select().from(anime).where(eq(anime.userId, user.id))).map(toAnime);

    if (query.q) {
      const term = query.q.toLowerCase();
      list = list.filter(
        (item) =>
          item.title.toLowerCase().includes(term) ||
          (item.studio ?? '').toLowerCase().includes(term) ||
          item.genres.some((genre) => genre.toLowerCase().includes(term)),
      );
    }
    if (query.status) list = list.filter((item) => item.status === query.status);
    if (query.favorite === 'true') list = list.filter((item) => item.favorite);

    switch (query.sort ?? 'recent') {
      case 'title':
        list.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'rating':
        list.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
        break;
      case 'progress':
        list.sort((a, b) => b.episodesWatched - a.episodesWatched);
        break;
      default:
        list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    return { anime: list };
  });

  app.get('/:id', async (request) => {
    const user = await requireUser(request);
    const { id } = idParams.parse(request.params);
    const row = (
      await db.select().from(anime).where(and(eq(anime.id, id), eq(anime.userId, user.id))).limit(1)
    )[0];
    if (!row) throw new HttpError(404, 'Anime not found in your collection.');
    return { anime: toAnime(row) };
  });

  app.post('/', async (request, reply) => {
    const user = await requireUser(request);
    const input = createAnimeSchema.parse(request.body);
    const normalized = normalizeTitle(input.title);

    const duplicate = (
      await db
        .select({ id: anime.id, title: anime.title })
        .from(anime)
        .where(
          and(
            eq(anime.userId, user.id),
            input.providerId
              ? or(
                  eq(anime.normalizedTitle, normalized),
                  and(eq(anime.provider, input.provider ?? ''), eq(anime.providerId, input.providerId)),
                )
              : eq(anime.normalizedTitle, normalized),
          ),
        )
        .limit(1)
    )[0];
    if (duplicate) {
      throw new HttpError(409, `“${duplicate.title}” is already in your anime collection.`, {
        id: duplicate.id,
      });
    }

    const row = (
      await db
        .insert(anime)
        .values({
          id: crypto.randomUUID(),
          userId: user.id,
          title: input.title,
          normalizedTitle: normalized,
          provider: input.provider ?? null,
          providerId: input.providerId ?? null,
          coverUrl: input.coverUrl ?? null,
          bannerUrl: input.bannerUrl ?? null,
          description: input.description ?? null,
          genres: input.genres ?? [],
          format: input.format ?? null,
          releaseYear: input.releaseYear ?? null,
          studio: input.studio ?? null,
          episodesTotal: input.episodesTotal ?? null,
          episodesWatched: input.episodesWatched ?? 0,
          seasons: input.seasons ?? 1,
          status: input.status ?? 'plan',
          startDate: input.startDate ?? null,
          completionDate: input.completionDate ?? null,
          rating: input.rating?.toFixed(1) ?? null,
          rewatchCount: input.rewatchCount ?? 0,
          favorite: input.favorite ?? false,
          notes: input.notes ?? null,
          trailerUrl: input.trailerUrl ?? null,
          needsReview: input.needsReview ?? false,
          assetSource: input.assetSource ?? null,
        })
        .returning()
    )[0]!;
    return reply.status(201).send({ anime: toAnime(row) });
  });

  app.patch('/:id', async (request) => {
    const user = await requireUser(request);
    const { id } = idParams.parse(request.params);
    const input = updateAnimeSchema.parse(request.body);

    const existing = (
      await db.select().from(anime).where(and(eq(anime.id, id), eq(anime.userId, user.id))).limit(1)
    )[0];
    if (!existing) throw new HttpError(404, 'Anime not found in your collection.');

    const patch: Record<string, unknown> = { updatedAt: new Date() };
    for (const key of patchKeys) {
      if (input[key] !== undefined) patch[key] = input[key];
    }
    if (input.rating !== undefined) patch.rating = input.rating === null ? null : input.rating.toFixed(1);

    if (input.title !== undefined) {
      const normalized = normalizeTitle(input.title);
      const duplicate = (
        await db
          .select({ id: anime.id, title: anime.title })
          .from(anime)
          .where(and(eq(anime.userId, user.id), eq(anime.normalizedTitle, normalized)))
          .limit(1)
      )[0];
      if (duplicate && duplicate.id !== id) {
        throw new HttpError(409, `“${duplicate.title}” is already in your anime collection.`);
      }
      patch.normalizedTitle = normalized;
    }

    const row = (await db.update(anime).set(patch).where(eq(anime.id, id)).returning())[0]!;
    return { anime: toAnime(row) as AnimeRecord };
  });

  app.delete('/:id', async (request, reply) => {
    const user = await requireUser(request);
    const { id } = idParams.parse(request.params);
    const removed = await db
      .delete(anime)
      .where(and(eq(anime.id, id), eq(anime.userId, user.id)))
      .returning({ id: anime.id });
    if (removed.length === 0) throw new HttpError(404, 'Anime not found in your collection.');
    return reply.status(204).send();
  });
}
