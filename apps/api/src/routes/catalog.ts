import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireUser } from '../auth/session.js';
import { db } from '../db/index.js';
import { games } from '../db/schema.js';
import { HttpError } from '../lib/errors.js';
import { searchSteamCatalog } from '../providers/steamStore.js';
import { eq } from 'drizzle-orm';

const querySchema = z.object({ q: z.string().trim().min(2).max(100) });

export async function catalogRoutes(app: FastifyInstance) {
  app.get(
    '/search',
    { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } },
    async (request) => {
      const user = await requireUser(request);
      const { q } = querySchema.parse(request.query);

      let results;
      try {
        results = await searchSteamCatalog(q);
      } catch (error) {
        request.log.warn({ err: error }, 'Steam catalog search failed');
        throw new HttpError(
          502,
          'The Steam Store could not be reached. Check your connection, or add the game manually.',
        );
      }

      const owned = new Set(
        (await db.select({ steamAppId: games.steamAppId }).from(games).where(eq(games.userId, user.id)))
          .map((row) => row.steamAppId)
          .filter((id): id is number => id !== null),
      );

      return {
        results: results.map((game) => ({ ...game, owned: owned.has(game.steamAppId) })),
        source: 'Steam Store',
      };
    },
  );
}
