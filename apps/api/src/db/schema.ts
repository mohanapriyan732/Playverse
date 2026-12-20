import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').primaryKey(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  passwordHash: text('password_hash').notNull(),
  avatarUrl: text('avatar_url'),
  /** Google's stable subject id, set after "Continue with Google". */
  googleSub: text('google_sub'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('sessions_user_idx').on(table.userId)],
);

export const games = pgTable(
  'games',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    normalizedTitle: text('normalized_title').notNull(),
    steamAppId: integer('steam_app_id'),
    source: text('source').notNull().default('manual'),
    description: text('description'),
    coverUrl: text('cover_url'),
    heroUrl: text('hero_url'),
    logoUrl: text('logo_url'),
    screenshots: jsonb('screenshots').$type<string[]>().notNull().default([]),
    trailerUrl: text('trailer_url'),
    developer: text('developer'),
    publisher: text('publisher'),
    releaseDate: text('release_date'),
    genres: jsonb('genres').$type<string[]>().notNull().default([]),
    platforms: jsonb('platforms').$type<string[]>().notNull().default([]),
    status: text('status').notNull().default('backlog'),
    playtimeHours: numeric('playtime_hours', { precision: 8, scale: 1 }),
    rating: numeric('rating', { precision: 3, scale: 1 }),
    completionDate: date('completion_date'),
    difficulty: text('difficulty'),
    ngPlusCount: integer('ng_plus_count').notNull().default(0),
    notes: text('notes'),
    favorite: boolean('favorite').notNull().default(false),
    assetSource: text('asset_source'),
    externalScore: numeric('external_score', { precision: 5, scale: 1 }),
    externalScoreSource: text('external_score_source'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('games_user_status_idx').on(table.userId, table.status),
    uniqueIndex('games_user_title_unique').on(table.userId, table.normalizedTitle),
  ],
);

export const newsArticles = pgTable(
  'news_articles',
  {
    id: uuid('id').primaryKey(),
    externalId: text('external_id').notNull().unique(),
    title: text('title').notNull(),
    url: text('url').notNull(),
    imageUrl: text('image_url'),
    source: text('source').notNull(),
    category: text('category').notNull().default('general'),
    mediaType: text('media_type').notNull().default('gaming'),
    summary: text('summary'),
    publishedAt: timestamp('published_at', { withTimezone: true }).notNull(),
    relatedGameTitle: text('related_game_title'),
    steamAppId: integer('steam_app_id'),
    fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('news_published_idx').on(table.publishedAt)],
);

export const newsBookmarks = pgTable(
  'news_bookmarks',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    articleId: uuid('article_id')
      .notNull()
      .references(() => newsArticles.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('news_bookmarks_unique').on(table.userId, table.articleId)],
);

export const schemaMigrations = pgTable('schema_migrations', {
  id: text('id').primaryKey(),
  appliedAt: timestamp('applied_at', { withTimezone: true }).notNull().defaultNow(),
});

export const userSettings = pgTable('user_settings', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  seasonMode: text('season_mode').notNull().default('auto'),
  seasonOverride: text('season_override'),
  effectsEnabled: boolean('effects_enabled').notNull().default(true),
  intensity: text('intensity').notNull().default('medium'),
  regionProfile: text('region_profile').notNull().default('northern'),
  monthMap: jsonb('month_map').$type<Record<string, string>>().notNull().default({}),
  animeHoursLogged: numeric('anime_hours_logged', { precision: 8, scale: 1 }),
  gameHoursLogged: numeric('game_hours_logged', { precision: 8, scale: 1 }),
  gameHoursEstimated: boolean('game_hours_estimated').notNull().default(true),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const anime = pgTable(
  'anime',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    normalizedTitle: text('normalized_title').notNull(),
    provider: text('provider'),
    providerId: text('provider_id'),
    coverUrl: text('cover_url'),
    bannerUrl: text('banner_url'),
    description: text('description'),
    genres: jsonb('genres').$type<string[]>().notNull().default([]),
    format: text('format'),
    releaseYear: integer('release_year'),
    studio: text('studio'),
    episodesTotal: integer('episodes_total'),
    episodesWatched: integer('episodes_watched').notNull().default(0),
    seasons: integer('seasons').notNull().default(1),
    status: text('status').notNull().default('plan'),
    startDate: date('start_date'),
    completionDate: date('completion_date'),
    rating: numeric('rating', { precision: 3, scale: 1 }),
    rewatchCount: integer('rewatch_count').notNull().default(0),
    favorite: boolean('favorite').notNull().default(false),
    notes: text('notes'),
    trailerUrl: text('trailer_url'),
    needsReview: boolean('needs_review').notNull().default(false),
    assetSource: text('asset_source'),
    externalScore: numeric('external_score', { precision: 5, scale: 1 }),
    externalScoreSource: text('external_score_source'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('anime_user_title_unique').on(table.userId, table.normalizedTitle),
    index('anime_user_status_idx').on(table.userId, table.status),
  ],
);

export const manga = pgTable(
  'manga',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    normalizedTitle: text('normalized_title').notNull(),
    provider: text('provider'),
    providerId: text('provider_id'),
    coverUrl: text('cover_url'),
    bannerUrl: text('banner_url'),
    description: text('description'),
    genres: jsonb('genres').$type<string[]>().notNull().default([]),
    author: text('author'),
    artist: text('artist'),
    publicationStatus: text('publication_status'),
    releaseYear: integer('release_year'),
    chaptersTotal: integer('chapters_total'),
    chaptersRead: integer('chapters_read').notNull().default(0),
    volumes: integer('volumes'),
    status: text('status').notNull().default('plan'),
    startDate: date('start_date'),
    completionDate: date('completion_date'),
    rating: numeric('rating', { precision: 3, scale: 1 }),
    favorite: boolean('favorite').notNull().default(false),
    notes: text('notes'),
    needsReview: boolean('needs_review').notNull().default(false),
    assetSource: text('asset_source'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('manga_user_title_unique').on(table.userId, table.normalizedTitle),
    index('manga_user_status_idx').on(table.userId, table.status),
  ],
);

export const metadataCache = pgTable(
  'metadata_cache',
  {
    id: uuid('id').primaryKey(),
    provider: text('provider').notNull(),
    mediaType: text('media_type').notNull(),
    providerId: text('provider_id').notNull(),
    payload: jsonb('payload').notNull(),
    fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('metadata_cache_unique').on(table.provider, table.mediaType, table.providerId),
  ],
);

export const mediaLinks = pgTable('media_links', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  animeId: uuid('anime_id').references(() => anime.id, { onDelete: 'cascade' }),
  mangaId: uuid('manga_id').references(() => manga.id, { onDelete: 'cascade' }),
  relation: text('relation').notNull().default('adaptation'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type UserRow = typeof users.$inferSelect;
export type GameRow = typeof games.$inferSelect;
export type NewsArticleRow = typeof newsArticles.$inferSelect;
export type AnimeRow = typeof anime.$inferSelect;
export type MangaRow = typeof manga.$inferSelect;
