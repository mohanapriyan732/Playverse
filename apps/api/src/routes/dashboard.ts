import { and, desc, eq, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { DashboardData, DashboardStats } from '@playverse/shared';
import { requireUser } from '../auth/session.js';
import { db } from '../db/index.js';
import { anime, games, newsArticles, userSettings } from '../db/schema.js';
import { toAnime, toNewsArticle, toPersonalGame } from '../lib/serializers.js';

export async function dashboardRoutes(app: FastifyInstance) {
  app.get('/', async (request): Promise<DashboardData> => {
    const user = await requireUser(request);
    const mine = eq(games.userId, user.id);

    const [statsRow] = await db
      .select({
        total: sql<string>`count(*)`,
        completed: sql<string>`count(*) filter (where status = 'completed')`,
        playing: sql<string>`count(*) filter (where status = 'playing')`,
        needsConfirmation: sql<string>`count(*) filter (where status = 'played_unconfirmed')`,
        backlog: sql<string>`count(*) filter (where status = 'backlog')`,
        wishlist: sql<string>`count(*) filter (where status = 'wishlist')`,
        playtime: sql<string>`coalesce(sum(playtime_hours), 0)`,
      })
      .from(games)
      .where(mine);

    const stats: DashboardStats = {
      totalGames: Number(statsRow?.total ?? 0),
      completed: Number(statsRow?.completed ?? 0),
      playing: Number(statsRow?.playing ?? 0),
      needsConfirmation: Number(statsRow?.needsConfirmation ?? 0),
      backlog: Number(statsRow?.backlog ?? 0),
      wishlist: Number(statsRow?.wishlist ?? 0),
      totalPlaytimeHours: Math.round(Number(statsRow?.playtime ?? 0)),
    };

    const [
      currentlyPlaying,
      recentlyPlayed,
      recentlyAdded,
      completedHighlights,
      needsConfirmation,
      wishlist,
      backlog,
      latestNews,
    ] = await Promise.all([
      db
        .select()
        .from(games)
        .where(and(mine, eq(games.status, 'playing')))
        .orderBy(desc(games.updatedAt))
        .limit(4),
      db.select().from(games).where(mine).orderBy(desc(games.updatedAt)).limit(6),
      db.select().from(games).where(mine).orderBy(desc(games.createdAt)).limit(6),
      db
        .select()
        .from(games)
        .where(and(mine, eq(games.status, 'completed')))
        .orderBy(desc(games.updatedAt))
        .limit(3),
      db
        .select()
        .from(games)
        .where(and(mine, eq(games.status, 'played_unconfirmed')))
        .orderBy(desc(games.favorite), desc(games.updatedAt))
        .limit(6),
      db
        .select()
        .from(games)
        .where(and(mine, eq(games.status, 'wishlist')))
        .orderBy(desc(games.updatedAt))
        .limit(1),
      db
        .select()
        .from(games)
        .where(and(mine, eq(games.status, 'backlog')))
        .orderBy(desc(games.updatedAt))
        .limit(1),
      db.select().from(newsArticles).orderBy(desc(newsArticles.publishedAt)).limit(3),
    ]);

    const [animeStatsRow] = await db
      .select({
        total: sql<string>`count(*)`,
        completed: sql<string>`count(*) filter (where status = 'completed')`,
        watching: sql<string>`count(*) filter (where status = 'watching')`,
        plan: sql<string>`count(*) filter (where status = 'plan')`,
        favorites: sql<string>`count(*) filter (where favorite)`,
        episodes: sql<string>`coalesce(sum(episodes_watched), 0)`,
        episodesUnknownTitles: sql<string>`count(*) filter (where status = 'completed' and episodes_total is null)`,
      })
      .from(anime)
      .where(eq(anime.userId, user.id));

    const [animeHighlights, journeyRows] = await Promise.all([
      db
        .select()
        .from(anime)
        .where(eq(anime.userId, user.id))
        .orderBy(desc(anime.updatedAt))
        .limit(4),
      db.select().from(userSettings).where(eq(userSettings.userId, user.id)).limit(1),
    ]);

    const journey = journeyRows[0];
    const episodesWatched = Number(animeStatsRow?.episodes ?? 0);
    const animeHours =
      journey?.animeHoursLogged != null
        ? Number(journey.animeHoursLogged)
        : Math.round((episodesWatched * 24) / 60);
    const gameHours =
      journey?.gameHoursLogged != null ? Number(journey.gameHoursLogged) : stats.totalPlaytimeHours;

    return {
      stats,
      currentlyPlaying: currentlyPlaying.map(toPersonalGame),
      recentlyPlayed: recentlyPlayed.map(toPersonalGame),
      recentlyAdded: recentlyAdded.map(toPersonalGame),
      completedHighlights: completedHighlights.map(toPersonalGame),
      needsConfirmation: needsConfirmation.map(toPersonalGame),
      latestNews: latestNews.map((article) => toNewsArticle(article, false)),
      nextAdventure: (wishlist[0] ?? backlog[0]) ? toPersonalGame((wishlist[0] ?? backlog[0])!) : null,
      animeStats: {
        total: Number(animeStatsRow?.total ?? 0),
        completed: Number(animeStatsRow?.completed ?? 0),
        watching: Number(animeStatsRow?.watching ?? 0),
        plan: Number(animeStatsRow?.plan ?? 0),
        favorites: Number(animeStatsRow?.favorites ?? 0),
        episodesWatched,
        episodesUnknownTitles: Number(animeStatsRow?.episodesUnknownTitles ?? 0),
      },
      animeHighlights: animeHighlights.map(toAnime),
      journey: {
        animeHours: Math.round(animeHours),
        gameHours: Math.round(gameHours),
        gameHoursEstimated: journey?.gameHoursEstimated ?? false,
        animeHoursSource: journey?.animeHoursLogged != null ? 'logged' : 'calculated',
        gameHoursSource: journey?.gameHoursLogged != null ? 'logged' : 'calculated',
        gameHoursInVault: stats.totalPlaytimeHours,
      },
    };
  });
}
