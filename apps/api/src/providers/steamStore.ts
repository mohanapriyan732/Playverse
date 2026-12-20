import type { CatalogGame } from '@playverse/shared';

/**
 * Steam Store metadata provider.
 * Uses the public, key-less Steam Store endpoints and caches responses so we
 * never hammer the source. Artwork URLs are official Steam CDN assets.
 */

const TTL_MS = 6 * 60 * 60 * 1000;
const detailCache = new Map<number, { at: number; data: CatalogGame }>();
const searchCache = new Map<string, { at: number; data: CatalogGame[] }>();

const steamCover = (appId: number) =>
  `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900.jpg`;

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: { accept: 'application/json', 'user-agent': 'Playverse/1.0 (metadata client)' },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Steam responded with HTTP ${response.status}.`);
  return (await response.json()) as T;
}

interface SteamAppDetails {
  name?: string;
  short_description?: string;
  header_image?: string;
  developers?: string[];
  publishers?: string[];
  release_date?: { date?: string; coming_soon?: boolean };
  genres?: { description: string }[];
  platforms?: Record<string, boolean>;
}

export async function getSteamApp(appId: number): Promise<CatalogGame | null> {
  const cached = detailCache.get(appId);
  if (cached && Date.now() - cached.at < TTL_MS) return cached.data;

  const payload = await fetchJson<Record<string, { success: boolean; data?: SteamAppDetails }>>(
    `https://store.steampowered.com/api/appdetails?appids=${appId}&cc=us&l=en`,
  );
  const entry = payload[String(appId)];
  const data = entry?.success ? entry.data : undefined;
  const name = data?.name;
  if (!data || !name) return null;

  const result: CatalogGame = {
    steamAppId: appId,
    title: name,
    coverUrl: steamCover(appId),
    heroUrl: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/library_hero.jpg`,
    description: data.short_description ?? null,
    developer: data.developers?.[0] ?? null,
    publisher: data.publishers?.[0] ?? null,
    releaseDate: data.release_date?.date ?? null,
    genres: (data.genres ?? []).map((genre) => genre.description),
    platforms: Object.entries(data.platforms ?? {})
      .filter(([, supported]) => supported)
      .map(([platform]) => platform.charAt(0).toUpperCase() + platform.slice(1)),
  };
  detailCache.set(appId, { at: Date.now(), data: result });
  return result;
}

export async function searchSteamCatalog(query: string): Promise<CatalogGame[]> {
  const key = query.trim().toLowerCase();
  const cached = searchCache.get(key);
  if (cached && Date.now() - cached.at < TTL_MS) return cached.data;

  const search = await fetchJson<{ items?: { id: number; name: string; type: string }[] }>(
    `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(query)}&cc=us&l=en`,
  );
  const items = (search.items ?? []).filter((item) => item.type === 'app').slice(0, 6);
  const settled = await Promise.allSettled(items.map((item) => getSteamApp(item.id)));
  const data = settled
    .flatMap((result) => (result.status === 'fulfilled' && result.value ? [result.value] : []));

  searchCache.set(key, { at: Date.now(), data });
  return data;
}
