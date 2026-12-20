import { z } from 'zod';

/* ------------------------------------------------------------------ */
/* Game statuses                                                       */
/* ------------------------------------------------------------------ */

export const GAME_STATUSES = [
  'playing',
  'completed',
  'played_unconfirmed',
  'backlog',
  'wishlist',
] as const;

export type GameStatus = (typeof GAME_STATUSES)[number];

export const GAME_STATUS_LABELS: Record<GameStatus, string> = {
  playing: 'Playing',
  completed: 'Completed',
  played_unconfirmed: 'Played — completion to confirm',
  backlog: 'Backlog',
  wishlist: 'Wishlist',
};

export const GAME_STATUS_SHORT: Record<GameStatus, string> = {
  playing: 'Playing',
  completed: 'Completed',
  played_unconfirmed: 'Needs confirm',
  backlog: 'Backlog',
  wishlist: 'Wishlist',
};

/* ------------------------------------------------------------------ */
/* News categories                                                     */
/* ------------------------------------------------------------------ */

export const NEWS_CATEGORIES = [
  'general',
  'announcement',
  'release',
  'update',
  'dlc',
  'developer',
  'library',
] as const;

export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

export const NEWS_CATEGORY_LABELS: Record<NewsCategory, string> = {
  general: 'General',
  announcement: 'Announcements',
  release: 'Releases',
  update: 'Updates & patches',
  dlc: 'DLC',
  developer: 'Developer news',
  library: 'From your library',
};

/* ------------------------------------------------------------------ */
/* Input validation                                                    */
/* ------------------------------------------------------------------ */

const optionalUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => value === '' || /^https?:\/\//i.test(value), 'Must be an http(s) URL')
  .nullable()
  .optional();

export const gameMetadataFields = {
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: z.string().trim().max(20000).nullable().optional(),
  coverUrl: optionalUrl,
  heroUrl: optionalUrl,
  logoUrl: optionalUrl,
  screenshots: z.array(z.string().max(2000)).max(40).optional(),
  trailerUrl: optionalUrl,
  developer: z.string().trim().max(200).nullable().optional(),
  publisher: z.string().trim().max(200).nullable().optional(),
  releaseDate: z.string().trim().max(60).nullable().optional(),
  genres: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  platforms: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  steamAppId: z.number().int().positive().nullable().optional(),
  source: z.string().trim().max(40).optional(),
  assetSource: z.string().trim().max(200).nullable().optional(),
};

export const personalFields = {
  status: z.enum(GAME_STATUSES).optional(),
  playtimeHours: z.number().min(0).max(100000).nullable().optional(),
  rating: z.number().min(0).max(10).nullable().optional(),
  completionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
    .nullable()
    .optional(),
  difficulty: z.string().trim().max(60).nullable().optional(),
  ngPlusCount: z.number().int().min(0).max(99).optional(),
  notes: z.string().trim().max(20000).nullable().optional(),
  favorite: z.boolean().optional(),
};

export const createGameSchema = z.object({
  ...gameMetadataFields,
  ...personalFields,
});

export const updateGameSchema = z.object({
  ...gameMetadataFields,
  ...personalFields,
}).partial();

export type CreateGameInput = z.infer<typeof createGameSchema>;
export type UpdateGameInput = z.infer<typeof updateGameSchema>;

export const registerSchema = z.object({
  email: z.string().trim().email('Enter a valid email').max(254),
  password: z.string().min(8, 'Use at least 8 characters').max(200),
  displayName: z.string().trim().min(1, 'Display name is required').max(60),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

/* ------------------------------------------------------------------ */
/* API response shapes                                                 */
/* ------------------------------------------------------------------ */

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface PersonalGame {
  id: string;
  title: string;
  steamAppId: number | null;
  source: string;
  description: string | null;
  coverUrl: string | null;
  heroUrl: string | null;
  logoUrl: string | null;
  screenshots: string[];
  trailerUrl: string | null;
  developer: string | null;
  publisher: string | null;
  releaseDate: string | null;
  genres: string[];
  platforms: string[];
  status: GameStatus;
  playtimeHours: number | null;
  rating: number | null;
  completionDate: string | null;
  difficulty: string | null;
  ngPlusCount: number;
  notes: string | null;
  favorite: boolean;
  assetSource: string | null;
  externalScore: number | null;
  externalScoreSource: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalGames: number;
  completed: number;
  playing: number;
  needsConfirmation: number;
  backlog: number;
  wishlist: number;
  totalPlaytimeHours: number;
}

export type NewsMediaType = 'gaming' | 'anime';

export interface NewsArticle {
  id: string;
  title: string;
  url: string;
  imageUrl: string | null;
  source: string;
  category: NewsCategory;
  mediaType: NewsMediaType;
  summary: string | null;
  publishedAt: string;
  relatedGameTitle: string | null;
  steamAppId: number | null;
  bookmarked: boolean;
  fetchedAt: string;
}

export interface DashboardData {
  stats: DashboardStats;
  currentlyPlaying: PersonalGame[];
  recentlyPlayed: PersonalGame[];
  recentlyAdded: PersonalGame[];
  completedHighlights: PersonalGame[];
  needsConfirmation: PersonalGame[];
  latestNews: NewsArticle[];
  nextAdventure: PersonalGame | null;
  animeStats: {
    total: number;
    completed: number;
    watching: number;
    plan: number;
    favorites: number;
    episodesWatched: number;
    /** Completed titles whose episode total is unknown, so episodesWatched is a lower bound. */
    episodesUnknownTitles: number;
  };
  animeHighlights: AnimeRecord[];
  journey: {
    animeHours: number;
    gameHours: number;
    gameHoursEstimated: boolean;
    animeHoursSource: 'logged' | 'calculated';
    gameHoursSource: 'logged' | 'calculated';
    gameHoursInVault: number;
  };
}

export interface CatalogGame {
  steamAppId: number;
  title: string;
  coverUrl: string | null;
  heroUrl: string | null;
  description: string | null;
  developer: string | null;
  publisher: string | null;
  releaseDate: string | null;
  genres: string[];
  platforms: string[];
  owned?: boolean;
}

export interface NewsListResult {
  articles: NewsArticle[];
  fetchedAt: string | null;
  stale: boolean;
  errors: string[];
}

export interface ApiError {
  error: string;
  details?: unknown;
}

/* ------------------------------------------------------------------ */
/* Seasonal atmosphere                                                 */
/* ------------------------------------------------------------------ */

export const SEASONS = ['winter', 'rainy', 'spring', 'autumn', 'summer'] as const;
export type SeasonName = (typeof SEASONS)[number];

export const SEASON_LABELS: Record<SeasonName, string> = {
  winter: 'Winter',
  rainy: 'Rainy Season',
  spring: 'Spring',
  autumn: 'Autumn',
  summer: 'Summer',
};

export const SEASON_ICONS: Record<SeasonName, string> = {
  winter: 'ac_unit',
  rainy: 'rainy',
  spring: 'local_florist',
  autumn: 'eco',
  summer: 'wb_sunny',
};

export const SEASON_MODES = ['auto', 'manual'] as const;
export type SeasonMode = (typeof SEASON_MODES)[number];

export const SEASON_INTENSITIES = ['low', 'medium', 'high'] as const;
export type SeasonIntensity = (typeof SEASON_INTENSITIES)[number];

export const REGION_PROFILES = ['northern', 'southern', 'tropical'] as const;
export type RegionProfile = (typeof REGION_PROFILES)[number];

export const REGION_PROFILE_LABELS: Record<RegionProfile, string> = {
  northern: 'Temperate · Northern hemisphere',
  southern: 'Temperate · Southern hemisphere',
  tropical: 'Tropical monsoon',
};

export type MonthMap = Record<string, SeasonName>;

/** Editable presets; no external weather service is involved. */
export const REGION_MONTH_MAPS: Record<RegionProfile, MonthMap> = {
  northern: {
    '1': 'winter', '2': 'winter', '3': 'spring', '4': 'spring', '5': 'spring', '6': 'summer',
    '7': 'summer', '8': 'summer', '9': 'autumn', '10': 'autumn', '11': 'autumn', '12': 'winter',
  },
  southern: {
    '1': 'summer', '2': 'summer', '3': 'autumn', '4': 'autumn', '5': 'autumn', '6': 'winter',
    '7': 'winter', '8': 'winter', '9': 'spring', '10': 'spring', '11': 'spring', '12': 'summer',
  },
  tropical: {
    '1': 'summer', '2': 'summer', '3': 'summer', '4': 'summer', '5': 'rainy', '6': 'rainy',
    '7': 'rainy', '8': 'rainy', '9': 'rainy', '10': 'rainy', '11': 'autumn', '12': 'autumn',
  },
};

export const MONTH_LABELS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export interface SeasonalSettings {
  seasonMode: SeasonMode;
  seasonOverride: SeasonName | null;
  effectsEnabled: boolean;
  intensity: SeasonIntensity;
  regionProfile: RegionProfile;
  monthMap: MonthMap;
}

export const DEFAULT_SEASONAL_SETTINGS: SeasonalSettings = {
  seasonMode: 'auto',
  seasonOverride: null,
  effectsEnabled: true,
  intensity: 'medium',
  regionProfile: 'northern',
  monthMap: REGION_MONTH_MAPS.northern,
};

/** Neutral fallback when a month is missing from the configured calendar. */
export const FALLBACK_SEASON: SeasonName = 'rainy';

export function resolveSeason(settings: SeasonalSettings, date: Date = new Date()): SeasonName {
  if (settings.seasonMode === 'manual' && settings.seasonOverride) return settings.seasonOverride;
  const month = String(date.getMonth() + 1);
  return settings.monthMap[month] ?? FALLBACK_SEASON;
}

const monthKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

export const updateSeasonalSettingsSchema = z
  .object({
    seasonMode: z.enum(SEASON_MODES).optional(),
    seasonOverride: z.enum(SEASONS).nullable().optional(),
    effectsEnabled: z.boolean().optional(),
    intensity: z.enum(SEASON_INTENSITIES).optional(),
    regionProfile: z.enum(REGION_PROFILES).optional(),
    monthMap: z.record(z.enum(monthKeys as [string, ...string[]]), z.enum(SEASONS)).optional(),
  })
  .refine((value) => !value.monthMap || Object.keys(value.monthMap).length === 12, {
    message: 'A month map must contain all 12 months.',
    path: ['monthMap'],
  });

export type UpdateSeasonalSettingsInput = z.infer<typeof updateSeasonalSettingsSchema>;

/* ------------------------------------------------------------------ */
/* Anime, manga and universal media search                             */
/* ------------------------------------------------------------------ */

export const ANIME_STATUSES = ['completed', 'watching', 'plan'] as const;
export type AnimeStatus = (typeof ANIME_STATUSES)[number];
export const ANIME_STATUS_LABELS: Record<AnimeStatus, string> = {
  completed: 'Completed',
  watching: 'Currently Watching',
  plan: 'Plan to Watch',
};

export const MANGA_STATUSES = ['completed', 'reading', 'plan', 'caught_up'] as const;
export type MangaStatus = (typeof MANGA_STATUSES)[number];
export const MANGA_STATUS_LABELS: Record<MangaStatus, string> = {
  completed: 'Completed',
  reading: 'Currently Reading',
  plan: 'Plan to Read',
  caught_up: 'Caught Up',
};

export interface AnimeRecord {
  id: string;
  title: string;
  provider: string | null;
  providerId: string | null;
  coverUrl: string | null;
  bannerUrl: string | null;
  description: string | null;
  genres: string[];
  format: string | null;
  releaseYear: number | null;
  studio: string | null;
  episodesTotal: number | null;
  episodesWatched: number;
  seasons: number;
  status: AnimeStatus;
  startDate: string | null;
  completionDate: string | null;
  rating: number | null;
  rewatchCount: number;
  favorite: boolean;
  notes: string | null;
  trailerUrl: string | null;
  needsReview: boolean;
  assetSource: string | null;
  externalScore: number | null;
  externalScoreSource: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MangaRecord {
  id: string;
  title: string;
  provider: string | null;
  providerId: string | null;
  coverUrl: string | null;
  bannerUrl: string | null;
  description: string | null;
  genres: string[];
  author: string | null;
  artist: string | null;
  publicationStatus: string | null;
  releaseYear: number | null;
  chaptersTotal: number | null;
  chaptersRead: number;
  volumes: number | null;
  status: MangaStatus;
  startDate: string | null;
  completionDate: string | null;
  rating: number | null;
  favorite: boolean;
  notes: string | null;
  needsReview: boolean;
  assetSource: string | null;
  createdAt: string;
  updatedAt: string;
}

const mediaBaseFields = {
  title: z.string().trim().min(1, 'Title is required').max(300),
  provider: z.string().trim().max(40).nullable().optional(),
  providerId: z.string().trim().max(80).nullable().optional(),
  coverUrl: optionalUrl,
  bannerUrl: optionalUrl,
  description: z.string().trim().max(30000).nullable().optional(),
  genres: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  releaseYear: z.number().int().min(1900).max(2100).nullable().optional(),
  rating: z.number().min(0).max(10).nullable().optional(),
  favorite: z.boolean().optional(),
  notes: z.string().trim().max(20000).nullable().optional(),
  needsReview: z.boolean().optional(),
  assetSource: z.string().trim().max(300).nullable().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  completionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
};

export const createAnimeSchema = z.object({
  ...mediaBaseFields,
  status: z.enum(ANIME_STATUSES).optional(),
  format: z.string().trim().max(40).nullable().optional(),
  studio: z.string().trim().max(200).nullable().optional(),
  episodesTotal: z.number().int().min(0).max(20000).nullable().optional(),
  episodesWatched: z.number().int().min(0).max(20000).optional(),
  seasons: z.number().int().min(1).max(100).optional(),
  rewatchCount: z.number().int().min(0).max(999).optional(),
  trailerUrl: optionalUrl,
});
export const updateAnimeSchema = createAnimeSchema.partial();
export type CreateAnimeInput = z.infer<typeof createAnimeSchema>;
export type UpdateAnimeInput = z.infer<typeof updateAnimeSchema>;

export const createMangaSchema = z.object({
  ...mediaBaseFields,
  status: z.enum(MANGA_STATUSES).optional(),
  author: z.string().trim().max(300).nullable().optional(),
  artist: z.string().trim().max(300).nullable().optional(),
  publicationStatus: z.string().trim().max(80).nullable().optional(),
  chaptersTotal: z.number().int().min(0).max(100000).nullable().optional(),
  chaptersRead: z.number().int().min(0).max(100000).optional(),
  volumes: z.number().int().min(0).max(10000).nullable().optional(),
});
export const updateMangaSchema = createMangaSchema.partial();
export type CreateMangaInput = z.infer<typeof createMangaSchema>;
export type UpdateMangaInput = z.infer<typeof updateMangaSchema>;

export const MEDIA_TYPES = ['game', 'anime', 'manga'] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];

export interface MediaSearchResult {
  mediaType: MediaType;
  provider: string;
  providerId: string;
  title: string;
  subtitle: string | null;
  coverUrl: string | null;
  bannerUrl: string | null;
  description: string | null;
  year: number | null;
  format: string | null;
  genres: string[];
  owned?: boolean;
}

export interface MediaSearchResponse {
  results: MediaSearchResult[];
  source: string;
  errors?: string[];
}

export interface AnimeStats {
  total: number;
  completed: number;
  watching: number;
  plan: number;
  favorites: number;
  episodesWatched: number;
}
