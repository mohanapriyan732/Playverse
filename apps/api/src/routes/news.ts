import { and, desc, eq, ilike, isNotNull, or } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { NEWS_CATEGORIES, type NewsListResult } from '@playverse/shared';
import { requireUser } from '../auth/session.js';
import { db } from '../db/index.js';
import { newsArticles, newsBookmarks } from '../db/schema.js';
import { HttpError } from '../lib/errors.js';
import { toNewsArticle } from '../lib/serializers.js';
import { latestFetchTime, refreshNews } from '../news/aggregator.js';

const STALE_AFTER_MS = 6 * 60 * 60 * 1000;

const listQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  category: z.enum(NEWS_CATEGORIES).optional(),
  mediaType: z.enum(['gaming', 'anime']).optional(),
  bookmarked: z.enum(['true']).optional(),
  library: z.enum(['true']).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

export async function newsRoutes(app: FastifyInstance) {
  app.get('/', async (request): Promise<NewsListResult> => {
    const user = await requireUser(request);
    const query = listQuerySchema.parse(request.query);

    const filters = [];
    if (query.q) {
      filters.push(
        or(
          ilike(newsArticles.title, `%${query.q}%`),
          ilike(newsArticles.summary, `%${query.q}%`),
          ilike(newsArticles.relatedGameTitle, `%${query.q}%`),
        ),
      );
    }
    if (query.category) filters.push(eq(newsArticles.category, query.category));
    if (query.mediaType) filters.push(eq(newsArticles.mediaType, query.mediaType));
    if (query.library === 'true') filters.push(isNotNull(newsArticles.relatedGameTitle));

    const rows = await db
      .select({ article: newsArticles, bookmarkUser: newsBookmarks.userId })
      .from(newsArticles)
      .leftJoin(
        newsBookmarks,
        and(eq(newsBookmarks.articleId, newsArticles.id), eq(newsBookmarks.userId, user.id)),
      )
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(desc(newsArticles.publishedAt))
      .limit(query.limit ?? 100);

    const filtered = query.bookmarked === 'true' ? rows.filter((row) => row.bookmarkUser) : rows;
    const fetchedAt = await latestFetchTime();

    return {
      articles: filtered.map((row) => toNewsArticle(row.article, row.bookmarkUser !== null)),
      fetchedAt,
      stale: !fetchedAt || Date.now() - new Date(fetchedAt).getTime() > STALE_AFTER_MS,
      errors: [],
    };
  });

  app.post(
    '/refresh',
    { config: { rateLimit: { max: 4, timeWindow: '1 minute' } } },
    async (request) => {
      const user = await requireUser(request);
      const result = await refreshNews(user.id);
      return result;
    },
  );

  app.post('/:id/bookmark', async (request) => {
    const user = await requireUser(request);
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);

    const article = (
      await db.select({ id: newsArticles.id }).from(newsArticles).where(eq(newsArticles.id, id)).limit(1)
    )[0];
    if (!article) throw new HttpError(404, 'Article not found.');

    const existing = (
      await db
        .select({ articleId: newsBookmarks.articleId })
        .from(newsBookmarks)
        .where(and(eq(newsBookmarks.articleId, id), eq(newsBookmarks.userId, user.id)))
        .limit(1)
    )[0];

    if (existing) {
      await db
        .delete(newsBookmarks)
        .where(and(eq(newsBookmarks.articleId, id), eq(newsBookmarks.userId, user.id)));
      return { bookmarked: false };
    }

    await db.insert(newsBookmarks).values({ userId: user.id, articleId: id });
    return { bookmarked: true };
  });
}
