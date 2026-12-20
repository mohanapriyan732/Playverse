import { and, eq, or } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { MANGA_STATUSES, createMangaSchema, updateMangaSchema } from '@playverse/shared';
import { requireUser } from '../auth/session.js';
import { db } from '../db/index.js';
import { manga } from '../db/schema.js';
import { HttpError } from '../lib/errors.js';
import { toManga } from '../lib/serializers.js';
import { normalizeTitle } from '../lib/text.js';

const listQuery = z.object({
  q: z.string().trim().max(200).optional(),
  status: z.enum(MANGA_STATUSES).optional(),
  favorite: z.enum(['true', 'false']).optional(),
  sort: z.enum(['recent', 'title', 'rating', 'progress']).optional(),
});

const idParams = z.object({ id: z.string().uuid() });

const patchKeys = [
  'title', 'provider', 'providerId', 'coverUrl', 'bannerUrl', 'description', 'genres', 'author',
  'artist', 'publicationStatus', 'releaseYear', 'chaptersTotal', 'chaptersRead', 'volumes',
  'status', 'startDate', 'completionDate', 'favorite', 'notes', 'needsReview', 'assetSource',
] as const;

export async function mangaRoutes(app: FastifyInstance) {
  app.get('/', async (request) => {
    const user = await requireUser(request);
    const query = listQuery.parse(request.query);
    let list = (await db.select().from(manga).where(eq(manga.userId, user.id))).map(toManga);

    if (query.q) {
      const term = query.q.toLowerCase();
      list = list.filter(
        (item) =>
          item.title.toLowerCase().includes(term) ||
          (item.author ?? '').toLowerCase().includes(term) ||
          (item.artist ?? '').toLowerCase().includes(term) ||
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
        list.sort((a, b) => b.chaptersRead - a.chaptersRead);
        break;
      default:
        list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    return { manga: list };
  });

  app.get('/:id', async (request) => {
    const user = await requireUser(request);
    const { id } = idParams.parse(request.params);
    const row = (
      await db.select().from(manga).where(and(eq(manga.id, id), eq(manga.userId, user.id))).limit(1)
    )[0];
    if (!row) throw new HttpError(404, 'Manga not found in your collection.');
    return { manga: toManga(row) };
  });

  app.post('/', async (request, reply) => {
    const user = await requireUser(request);
    const input = createMangaSchema.parse(request.body);
    const normalized = normalizeTitle(input.title);

    const duplicate = (
      await db
        .select({ id: manga.id, title: manga.title })
        .from(manga)
        .where(
          and(
            eq(manga.userId, user.id),
            input.providerId
              ? or(
                  eq(manga.normalizedTitle, normalized),
                  and(eq(manga.provider, input.provider ?? ''), eq(manga.providerId, input.providerId)),
                )
              : eq(manga.normalizedTitle, normalized),
          ),
        )
        .limit(1)
    )[0];
    if (duplicate) {
      throw new HttpError(409, `“${duplicate.title}” is already in your manga collection.`, {
        id: duplicate.id,
      });
    }

    const row = (
      await db
        .insert(manga)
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
          author: input.author ?? null,
          artist: input.artist ?? null,
          publicationStatus: input.publicationStatus ?? null,
          releaseYear: input.releaseYear ?? null,
          chaptersTotal: input.chaptersTotal ?? null,
          chaptersRead: input.chaptersRead ?? 0,
          volumes: input.volumes ?? null,
          status: input.status ?? 'plan',
          startDate: input.startDate ?? null,
          completionDate: input.completionDate ?? null,
          rating: input.rating?.toFixed(1) ?? null,
          favorite: input.favorite ?? false,
          notes: input.notes ?? null,
          needsReview: input.needsReview ?? false,
          assetSource: input.assetSource ?? null,
        })
        .returning()
    )[0]!;
    return reply.status(201).send({ manga: toManga(row) });
  });

  app.patch('/:id', async (request) => {
    const user = await requireUser(request);
    const { id } = idParams.parse(request.params);
    const input = updateMangaSchema.parse(request.body);

    const existing = (
      await db.select().from(manga).where(and(eq(manga.id, id), eq(manga.userId, user.id))).limit(1)
    )[0];
    if (!existing) throw new HttpError(404, 'Manga not found in your collection.');

    const patch: Record<string, unknown> = { updatedAt: new Date() };
    for (const key of patchKeys) {
      if (input[key] !== undefined) patch[key] = input[key];
    }
    if (input.rating !== undefined) patch.rating = input.rating === null ? null : input.rating.toFixed(1);

    if (input.title !== undefined) {
      const normalized = normalizeTitle(input.title);
      const duplicate = (
        await db
          .select({ id: manga.id, title: manga.title })
          .from(manga)
          .where(and(eq(manga.userId, user.id), eq(manga.normalizedTitle, normalized)))
          .limit(1)
      )[0];
      if (duplicate && duplicate.id !== id) {
        throw new HttpError(409, `“${duplicate.title}” is already in your manga collection.`);
      }
      patch.normalizedTitle = normalized;
    }

    const row = (await db.update(manga).set(patch).where(eq(manga.id, id)).returning())[0]!;
    return { manga: toManga(row) };
  });

  app.delete('/:id', async (request, reply) => {
    const user = await requireUser(request);
    const { id } = idParams.parse(request.params);
    const removed = await db
      .delete(manga)
      .where(and(eq(manga.id, id), eq(manga.userId, user.id)))
      .returning({ id: manga.id });
    if (removed.length === 0) throw new HttpError(404, 'Manga not found in your collection.');
    return reply.status(204).send();
  });
}
