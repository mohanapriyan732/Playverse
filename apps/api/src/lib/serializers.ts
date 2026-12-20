import type { AnimeRecord, AnimeStatus, GameStatus, MangaRecord, MangaStatus, NewsArticle, NewsCategory, NewsMediaType, PersonalGame } from '@playverse/shared';
import type { AnimeRow, GameRow, MangaRow, NewsArticleRow } from '../db/schema.js';

const num = (value: string | null): number | null =>
  value === null || value === '' ? null : Number(value);

export function toPersonalGame(row: GameRow): PersonalGame {
  return {
    id: row.id,
    title: row.title,
    steamAppId: row.steamAppId,
    source: row.source,
    description: row.description,
    coverUrl: row.coverUrl,
    heroUrl: row.heroUrl,
    logoUrl: row.logoUrl,
    screenshots: row.screenshots ?? [],
    trailerUrl: row.trailerUrl,
    developer: row.developer,
    publisher: row.publisher,
    releaseDate: row.releaseDate,
    genres: row.genres ?? [],
    platforms: row.platforms ?? [],
    status: row.status as GameStatus,
    playtimeHours: num(row.playtimeHours),
    rating: num(row.rating),
    completionDate: row.completionDate,
    difficulty: row.difficulty,
    ngPlusCount: row.ngPlusCount,
    notes: row.notes,
    favorite: row.favorite,
    assetSource: row.assetSource,
    externalScore: num(row.externalScore),
    externalScoreSource: row.externalScoreSource,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toNewsArticle(row: NewsArticleRow, bookmarked: boolean): NewsArticle {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    imageUrl: row.imageUrl,
    source: row.source,
    category: row.category as NewsCategory,
    mediaType: row.mediaType as NewsMediaType,
    summary: row.summary,
    publishedAt: row.publishedAt.toISOString(),
    relatedGameTitle: row.relatedGameTitle,
    steamAppId: row.steamAppId,
    bookmarked,
    fetchedAt: row.fetchedAt.toISOString(),
  };
}

export function toAnime(row: AnimeRow): AnimeRecord {
  return {
    id: row.id,
    title: row.title,
    provider: row.provider,
    providerId: row.providerId,
    coverUrl: row.coverUrl,
    bannerUrl: row.bannerUrl,
    description: row.description,
    genres: row.genres ?? [],
    format: row.format,
    releaseYear: row.releaseYear,
    studio: row.studio,
    episodesTotal: row.episodesTotal,
    episodesWatched: row.episodesWatched,
    seasons: row.seasons,
    status: row.status as AnimeStatus,
    startDate: row.startDate,
    completionDate: row.completionDate,
    rating: num(row.rating),
    rewatchCount: row.rewatchCount,
    favorite: row.favorite,
    notes: row.notes,
    trailerUrl: row.trailerUrl,
    needsReview: row.needsReview,
    assetSource: row.assetSource,
    externalScore: num(row.externalScore),
    externalScoreSource: row.externalScoreSource,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toManga(row: MangaRow): MangaRecord {
  return {
    id: row.id,
    title: row.title,
    provider: row.provider,
    providerId: row.providerId,
    coverUrl: row.coverUrl,
    bannerUrl: row.bannerUrl,
    description: row.description,
    genres: row.genres ?? [],
    author: row.author,
    artist: row.artist,
    publicationStatus: row.publicationStatus,
    releaseYear: row.releaseYear,
    chaptersTotal: row.chaptersTotal,
    chaptersRead: row.chaptersRead,
    volumes: row.volumes,
    status: row.status as MangaStatus,
    startDate: row.startDate,
    completionDate: row.completionDate,
    rating: num(row.rating),
    favorite: row.favorite,
    notes: row.notes,
    needsReview: row.needsReview,
    assetSource: row.assetSource,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
