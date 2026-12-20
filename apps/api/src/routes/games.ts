import { and, eq, or } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  GAME_STATUSES,
  createGameSchema,
  updateGameSchema,
  type PersonalGame,
} from '@playverse/shared';
import { requireUser } from '../auth/session.js';
import { db } from '../db/index.js';
import { games } from '../db/schema.js';
import { HttpError } from '../lib/errors.js';
import { toPersonalGame } from '../lib/serializers.js';
import { normalizeTitle } from '../lib/text.js';

const listQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  status: z.enum(GAME_STATUSES).optional(),
  genre: z.string().trim().max(60).optional(),
  sort: z.enum(['title', 'playtime', 'rating', 'recent']).optional(),
  favorite: z.enum(['true', 'false']).optional(),
});

const numeric = (value: number | null | undefined): string | null | undefined =>
  value === undefined ? undefined : value === null ? null : value.toFixed(1);

function sortGames(list: PersonalGame[], sort: string): PersonalGame[] {
  const copy = [...list];
  switch (sort) {
    case 'playtime':
      return copy.sort((a, b) => (b.playtimeHours ?? -1) - (a.playtimeHours ?? -1));
    case 'rating':
      return copy.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    case 'recent':
      return copy.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    default:
      return copy.sort((a, b) => a.title.localeCompare(b.title));
  }
}

export async function gameRoutes(app: FastifyInstance) {
  app.get('/', async (request) => {
    const user = await requireUser(request);
    const query = listQuerySchema.parse(request.query);
    const rows = await db.select().from(games).where(eq(games.userId, user.id));
    let list = rows.map(toPersonalGame);

    if (query.q) {
      const term = query.q.toLowerCase();
      list = list.filter(
        (game) =>
          game.title.toLowerCase().includes(term) ||
          (game.developer ?? '').toLowerCase().includes(term) ||
          game.genres.some((genre) => genre.toLowerCase().includes(term)),
      );
    }
    if (query.status) list = list.filter((game) => game.status === query.status);
    if (query.genre) list = list.filter((game) => game.genres.includes(query.genre!));
    if (query.favorite === 'true') list = list.filter((game) => game.favorite);

    return { games: sortGames(list, query.sort ?? 'recent') };
  });

  app.get('/genres', async (request) => {
    const user = await requireUser(request);
    const rows = await db.select({ genres: games.genres }).from(games).where(eq(games.userId, user.id));
    const genres = [...new Set(rows.flatMap((row) => row.genres ?? []))].sort((a, b) => a.localeCompare(b));
    return { genres };
  });

  app.get('/:id', async (request) => {
    const user = await requireUser(request);
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const row = (
      await db
        .select()
        .from(games)
        .where(and(eq(games.id, id), eq(games.userId, user.id)))
        .limit(1)
    )[0];
    if (!row) throw new HttpError(404, 'Game not found in your vault.');
    return { game: toPersonalGame(row) };
  });

  app.post('/', async (request, reply) => {
    const user = await requireUser(request);
    const input = createGameSchema.parse(request.body);
    const normalized = normalizeTitle(input.title);

    const duplicate = (
      await db
        .select({ id: games.id, title: games.title })
        .from(games)
        .where(
          and(
            eq(games.userId, user.id),
            input.steamAppId
              ? or(eq(games.normalizedTitle, normalized), eq(games.steamAppId, input.steamAppId))
              : eq(games.normalizedTitle, normalized),
          ),
        )
        .limit(1)
    )[0];
    if (duplicate) {
      throw new HttpError(409, `“${duplicate.title}” is already in your vault.`, {
        gameId: duplicate.id,
      });
    }

    const row = (
      await db
        .insert(games)
        .values({
          id: crypto.randomUUID(),
          userId: user.id,
          title: input.title,
          normalizedTitle: normalized,
          steamAppId: input.steamAppId ?? null,
          source: input.source ?? 'manual',
          description: input.description ?? null,
          coverUrl: input.coverUrl ?? null,
          heroUrl: input.heroUrl ?? null,
          logoUrl: input.logoUrl ?? null,
          screenshots: input.screenshots ?? [],
          trailerUrl: input.trailerUrl ?? null,
          developer: input.developer ?? null,
          publisher: input.publisher ?? null,
          releaseDate: input.releaseDate ?? null,
          genres: input.genres ?? [],
          platforms: input.platforms ?? [],
          status: input.status ?? 'backlog',
          playtimeHours: numeric(input.playtimeHours) ?? null,
          rating: numeric(input.rating) ?? null,
          completionDate: input.completionDate ?? null,
          difficulty: input.difficulty ?? null,
          ngPlusCount: input.ngPlusCount ?? 0,
          notes: input.notes ?? null,
          favorite: input.favorite ?? false,
          assetSource: input.assetSource ?? null,
        })
        .returning()
    )[0]!;

    return reply.status(201).send({ game: toPersonalGame(row) });
  });

  app.patch('/:id', async (request) => {
    const user = await requireUser(request);
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const input = updateGameSchema.parse(request.body);

    const existing = (
      await db
        .select()
        .from(games)
        .where(and(eq(games.id, id), eq(games.userId, user.id)))
        .limit(1)
    )[0];
    if (!existing) throw new HttpError(404, 'Game not found in your vault.');

    const patch: Record<string, unknown> = { updatedAt: new Date() };
    const fields = [
      'title',
      'description',
      'coverUrl',
      'heroUrl',
      'logoUrl',
      'screenshots',
      'trailerUrl',
      'developer',
      'publisher',
      'releaseDate',
      'genres',
      'platforms',
      'steamAppId',
      'source',
      'status',
      'completionDate',
      'difficulty',
      'ngPlusCount',
      'notes',
      'favorite',
      'assetSource',
    ] as const;
    for (const field of fields) {
      if (input[field] !== undefined) patch[field] = input[field];
    }
    if (input.playtimeHours !== undefined) patch.playtimeHours = numeric(input.playtimeHours);
    if (input.rating !== undefined) patch.rating = numeric(input.rating);

    if (input.title !== undefined) {
      const normalized = normalizeTitle(input.title);
      const duplicate = (
        await db
          .select({ id: games.id, title: games.title })
          .from(games)
          .where(and(eq(games.userId, user.id), eq(games.normalizedTitle, normalized)))
          .limit(1)
      )[0];
      if (duplicate && duplicate.id !== id) {
        throw new HttpError(409, `“${duplicate.title}” is already in your vault.`);
      }
      patch.normalizedTitle = normalized;
    }

    const row = (
      await db.update(games).set(patch).where(eq(games.id, id)).returning()
    )[0]!;
    return { game: toPersonalGame(row) };
  });

  app.delete('/:id', async (request, reply) => {
    const user = await requireUser(request);
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const removed = await db
      .delete(games)
      .where(and(eq(games.id, id), eq(games.userId, user.id)))
      .returning({ id: games.id });
    if (removed.length === 0) throw new HttpError(404, 'Game not found in your vault.');
    return reply.status(204).send();
  });
}
