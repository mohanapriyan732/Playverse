import { and, eq, gt } from 'drizzle-orm';
import type { MediaSearchResult, MediaType } from '@playverse/shared';
import { db } from '../db/index.js';
import { metadataCache } from '../db/schema.js';
import { stripHtml } from '../lib/text.js';

/**
 * AniList GraphQL provider for anime and manga.
 * Public API, no key, cached in metadata_cache for 24 hours.
 */

const ENDPOINT = 'https://graphql.anilist.co';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface AniListTitle {
  romaji?: string | null;
  english?: string | null;
  native?: string | null;
}

interface AniListMedia {
  id: number;
  title: AniListTitle;
  synonyms?: string[];
  coverImage?: { extraLarge?: string | null; large?: string | null; color?: string | null } | null;
  bannerImage?: string | null;
  description?: string | null;
  genres?: string[];
  format?: string | null;
  seasonYear?: number | null;
  episodes?: number | null;
  chapters?: number | null;
  volumes?: number | null;
  status?: string | null;
  averageScore?: number | null;
  studios?: { nodes?: { name: string }[] } | null;
  staff?: { edges?: { role?: string | null; node?: { name?: { full?: string | null } } }[] } | null;
  trailer?: { id?: string | null; site?: string | null } | null;
}

const SEARCH_QUERY = `
  query ($search: String, $type: MediaType) {
    Page(perPage: 8) {
      media(search: $search, type: $type, sort: SEARCH_MATCH) {
        id
        title { romaji english native }
        synonyms
        coverImage { extraLarge large color }
        bannerImage
        description(asHtml: false)
        genres
        format
        seasonYear
        episodes
        chapters
        volumes
        status
        studios(isMain: true) { nodes { name } }
        trailer { id site }
      }
    }
  }
`;

const DETAILS_QUERY = `
  query ($id: Int, $type: MediaType) {
    Media(id: $id, type: $type) {
      id
      title { romaji english native }
      coverImage { extraLarge large color }
      bannerImage
      description(asHtml: false)
      genres
      format
      seasonYear
      episodes
      chapters
      volumes
      status
      averageScore
      studios(isMain: true) { nodes { name } }
      staff(perPage: 8) { edges { role node { name { full } } } }
      trailer { id site }
    }
  }
`;

async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(15_000),
    });

    if (response.status === 429 && attempt < 5) {
      const retryAfter = Number(response.headers.get('retry-after') ?? 0);
      const waitMs = retryAfter > 0 ? retryAfter * 1000 + 500 : 2000 * 2 ** attempt;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      continue;
    }

    const json = (await response.json()) as { data?: T; errors?: { message: string }[] };
    if (!response.ok || json.errors?.length) {
      throw new Error(json.errors?.[0]?.message ?? `AniList responded with HTTP ${response.status}.`);
    }
    if (!json.data) throw new Error('AniList returned no data.');
    return json.data;
  }
}

export interface AniListSearchResult extends MediaSearchResult {
  aliases: string[];
  studio: string | null;
  episodesTotal: number | null;
  chaptersTotal: number | null;
  volumes: number | null;
  releaseStatus: string | null;
  trailerUrl: string | null;
}

function toResult(media: AniListMedia, mediaType: 'anime' | 'manga'): AniListSearchResult {
  const title = media.title.english ?? media.title.romaji ?? media.title.native ?? 'Untitled';
  const bits = [
    media.format,
    media.seasonYear ? String(media.seasonYear) : null,
    media.episodes ? `${media.episodes} eps` : null,
    media.chapters ? `${media.chapters} ch` : null,
    media.studios?.nodes?.[0]?.name ?? null,
  ].filter(Boolean);

  return {
    mediaType,
    provider: 'anilist',
    providerId: String(media.id),
    title,
    subtitle: bits.length ? bits.join(' · ') : null,
    coverUrl: media.coverImage?.extraLarge ?? media.coverImage?.large ?? null,
    bannerUrl: media.bannerImage ?? null,
    description: media.description ? stripHtml(media.description) : null,
    year: media.seasonYear ?? null,
    format: media.format ?? null,
    genres: media.genres ?? [],
    aliases: [media.title.romaji, media.title.english, media.title.native, ...(media.synonyms ?? [])].filter(
      (value): value is string => Boolean(value),
    ),
    studio: media.studios?.nodes?.[0]?.name ?? null,
    episodesTotal: media.episodes ?? null,
    chaptersTotal: media.chapters ?? null,
    volumes: media.volumes ?? null,
    releaseStatus: media.status ?? null,
    trailerUrl:
      media.trailer?.site === 'youtube' && media.trailer.id
        ? `https://www.youtube.com/watch?v=${media.trailer.id}`
        : null,
  };
}

export interface AniListDetails extends MediaSearchResult {
  studio: string | null;
  episodesTotal: number | null;
  chaptersTotal: number | null;
  volumes: number | null;
  author: string | null;
  artist: string | null;
  publicationStatus: string | null;
  trailerUrl: string | null;
  averageScore: number | null;
}

function toDetails(media: AniListMedia, mediaType: 'anime' | 'manga'): AniListDetails {
  const staff = media.staff?.edges ?? [];
  const findRole = (pattern: RegExp) =>
    staff.find((edge) => pattern.test((edge.role ?? '').toLowerCase()))?.node?.name?.full ?? null;

  return {
    ...toResult(media, mediaType),
    description: media.description ? stripHtml(media.description) : null,
    studio: media.studios?.nodes?.[0]?.name ?? null,
    episodesTotal: media.episodes ?? null,
    chaptersTotal: media.chapters ?? null,
    volumes: media.volumes ?? null,
    author: findRole(/story|original/),
    artist: findRole(/art|illustration/),
    publicationStatus: media.status ?? null,
    trailerUrl:
      media.trailer?.site === 'youtube' && media.trailer.id
        ? `https://www.youtube.com/watch?v=${media.trailer.id}`
        : null,
    averageScore: media.averageScore ?? null,
  };
}

const searchCache = new Map<string, { at: number; data: AniListSearchResult[] }>();

export async function searchAniList(
  mediaType: 'anime' | 'manga',
  query: string,
): Promise<AniListSearchResult[]> {
  const key = `${mediaType}:${query.trim().toLowerCase()}`;
  const hit = searchCache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;

  const data = await gql<{ Page: { media: AniListMedia[] } }>(SEARCH_QUERY, {
    search: query,
    type: mediaType.toUpperCase(),
  });
  const results = (data.Page.media ?? []).map((media) => toResult(media, mediaType));
  searchCache.set(key, { at: Date.now(), data: results });
  return results;
}

export async function getAniListDetails(
  mediaType: 'anime' | 'manga',
  id: number,
): Promise<AniListDetails | null> {
  const providerId = String(id);
  const cached = (
    await db
      .select()
      .from(metadataCache)
      .where(
        and(
          eq(metadataCache.provider, 'anilist'),
          eq(metadataCache.mediaType, mediaType),
          eq(metadataCache.providerId, providerId),
          gt(metadataCache.fetchedAt, new Date(Date.now() - CACHE_TTL_MS)),
        ),
      )
      .limit(1)
  )[0];
  if (cached) return cached.payload as AniListDetails;

  const data = await gql<{ Media: AniListMedia | null }>(DETAILS_QUERY, {
    id,
    type: mediaType.toUpperCase(),
  });
  if (!data.Media) return null;
  const details = toDetails(data.Media, mediaType);

  await db
    .insert(metadataCache)
    .values({
      id: crypto.randomUUID(),
      provider: 'anilist',
      mediaType,
      providerId,
      payload: details,
      fetchedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [metadataCache.provider, metadataCache.mediaType, metadataCache.providerId],
      set: { payload: details, fetchedAt: new Date() },
    });

  return details;
}

export function mediaTypeOf(value: string): MediaType | null {
  return value === 'game' || value === 'anime' || value === 'manga' ? value : null;
}
