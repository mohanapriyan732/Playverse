import type { AnimeRecord, AnimeStatus } from '@playverse/shared';
import type { PlanetIdentity } from './galaxy';

/**
 * Anime status is encoded with shape + motion + colour so it never depends on
 * colour alone, mirroring the game universe:
 *  - completed: golden double halo
 *  - watching: twin animated orbital rings and a moon
 *  - plan: dashed violet orbit
 *  - needsReview: neutral diamond beacon (drawn on top of the status shape)
 */
export const ANIME_STATUS_META: Record<
  AnimeStatus,
  { label: string; color: string; meaning: string; glyph: string }
> = {
  completed: {
    label: 'Completed',
    color: '#FFD166',
    meaning: 'Golden double halo · story completed',
    glyph: '✦',
  },
  watching: {
    label: 'Watching',
    color: '#00D9FF',
    meaning: 'Twin rings + moon · now in your orbit',
    glyph: '◐',
  },
  plan: {
    label: 'Plan to watch',
    color: '#C4B5FD',
    meaning: 'Dashed violet orbit · waiting to begin',
    glyph: '◌',
  },
};

export type AnimeSystemKey = 'action' | 'comedy' | 'drama' | 'romance' | 'other';

export interface AnimeOrbitalSystem {
  key: AnimeSystemKey;
  center: [number, number, number];
  /** [first orbit radius, outermost orbit radius] */
  rings: [number, number];
  label: string;
  role: string;
  icon: string;
}

/** Genre-based solar systems. Each populated system is drawn as its own solar system. */
export const ANIME_SYSTEMS: AnimeOrbitalSystem[] = [
  {
    key: 'action',
    center: [0, 0, 0],
    rings: [3.2, 8.6],
    label: 'ACTION & ADVENTURE',
    role: 'Action, adventure and high-stakes worlds',
    icon: 'bolt',
  },
  {
    key: 'comedy',
    center: [-15, 2.5, -9],
    rings: [2.6, 8.2],
    label: 'COMEDY',
    role: 'Comedy and feel-good worlds',
    icon: 'mood',
  },
  {
    key: 'drama',
    center: [15, -2.5, -11],
    rings: [2.8, 8.0],
    label: 'DRAMA',
    role: 'Drama and emotional journeys',
    icon: 'theater_comedy',
  },
  {
    key: 'romance',
    center: [-12, -3.5, 12],
    rings: [2.4, 5.6],
    label: 'ROMANCE',
    role: 'Romance and heartfelt stories',
    icon: 'favorite',
  },
  {
    key: 'other',
    center: [13, 4.5, 11],
    rings: [2.4, 6.6],
    label: 'OTHER GENRES',
    role: 'Mystery, unclassified and everything else',
    icon: 'explore',
  },
];

export const ANIME_SYSTEM_INDEX: Record<AnimeSystemKey, number> = {
  action: 0,
  comedy: 1,
  drama: 2,
  romance: 3,
  other: 4,
};

/* ------------------------------------------------------------------ */
/* Planet identities                                                   */
/* ------------------------------------------------------------------ */

const NAMED_IDENTITIES: { match: RegExp; identity: PlanetIdentity }[] = [
  {
    match: /naruto|boruto/,
    identity: {
      base: '#4a3510',
      accent: '#ffb347',
      atmosphere: '#FF805D',
      terrain: 'golden',
      hasClouds: false,
    },
  },
  {
    match: /one piece/,
    identity: {
      base: '#1d2a4a',
      accent: '#ffd166',
      atmosphere: '#FF805D',
      terrain: 'earth',
      hasClouds: true,
    },
  },
  {
    match: /attack on titan/,
    identity: {
      base: '#2b0a12',
      accent: '#ff3c5f',
      atmosphere: '#FF3CAC',
      terrain: 'volcanic',
      hasClouds: false,
    },
  },
  {
    match: /demon slayer/,
    identity: {
      base: '#0b3a36',
      accent: '#6ef0d8',
      atmosphere: '#00D9FF',
      terrain: 'ice',
      hasClouds: true,
    },
  },
  {
    match: /jujutsu kaisen|chainsaw man/,
    identity: {
      base: '#241a3d',
      accent: '#ff78c6',
      atmosphere: '#8B5CF6',
      terrain: 'volcanic',
      hasClouds: false,
    },
  },
  {
    match: /steins|steinsgate/,
    identity: {
      base: '#2a1030',
      accent: '#00d9ff',
      atmosphere: '#00D9FF',
      terrain: 'gas',
      hasClouds: false,
    },
  },
  {
    match: /your name|weathering with you|suzume|garden of words/,
    identity: {
      base: '#241a3d',
      accent: '#9ad8ff',
      atmosphere: '#38BDF8',
      terrain: 'gas',
      hasClouds: true,
    },
  },
  {
    match: /death note|monster|erased|classroom of the elite/,
    identity: {
      base: '#1a1a2e',
      accent: '#8b5cf6',
      atmosphere: '#8B5CF6',
      terrain: 'rocky',
      hasClouds: false,
    },
  },
  {
    match: /hunter/,
    identity: {
      base: '#103330',
      accent: '#fde047',
      atmosphere: '#22C55E',
      terrain: 'earth',
      hasClouds: true,
    },
  },
  {
    match: /violet evergarden/,
    identity: {
      base: '#3a2a12',
      accent: '#ffd166',
      atmosphere: '#FFD166',
      terrain: 'golden',
      hasClouds: true,
    },
  },
  {
    match: /solo leveling|bleach|black clover/,
    identity: {
      base: '#241a3d',
      accent: '#7dd3fc',
      atmosphere: '#38BDF8',
      terrain: 'gas',
      hasClouds: true,
    },
  },
];

const FAMILY_PALETTES: Record<AnimeSystemKey, PlanetIdentity[]> = {
  action: [
    { base: '#3a1526', accent: '#ff78c6', atmosphere: '#FF3CAC', terrain: 'volcanic', hasClouds: false },
    { base: '#2a1030', accent: '#ff805d', atmosphere: '#FF805D', terrain: 'rocky', hasClouds: false },
    { base: '#4a3510', accent: '#ffd166', atmosphere: '#F5C542', terrain: 'golden', hasClouds: false },
    { base: '#1d2a4a', accent: '#6aa9ff', atmosphere: '#38BDF8', terrain: 'ice', hasClouds: true },
  ],
  comedy: [
    { base: '#3a2a12', accent: '#ffb37a', atmosphere: '#FF805D', terrain: 'golden', hasClouds: false },
    { base: '#103330', accent: '#7ef0d0', atmosphere: '#22C55E', terrain: 'earth', hasClouds: true },
    { base: '#3a1030', accent: '#ff9ad5', atmosphere: '#FF3CAC', terrain: 'gas', hasClouds: false },
    { base: '#2c3a12', accent: '#d9f99d', atmosphere: '#A3E635', terrain: 'rocky', hasClouds: false },
  ],
  drama: [
    { base: '#1d2a4a', accent: '#9ad8ff', atmosphere: '#38BDF8', terrain: 'ice', hasClouds: true },
    { base: '#241a3d', accent: '#a78bfa', atmosphere: '#8B5CF6', terrain: 'rocky', hasClouds: false },
    { base: '#103330', accent: '#6ef0d8', atmosphere: '#22C55E', terrain: 'earth', hasClouds: true },
    { base: '#3a1526', accent: '#c084fc', atmosphere: '#8B5CF6', terrain: 'gas', hasClouds: false },
  ],
  romance: [
    { base: '#3a1526', accent: '#ff9ad5', atmosphere: '#FF3CAC', terrain: 'earth', hasClouds: true },
    { base: '#3a1030', accent: '#f9a8d4', atmosphere: '#F472B6', terrain: 'gas', hasClouds: true },
    { base: '#4a3510', accent: '#ffb37a', atmosphere: '#FF805D', terrain: 'golden', hasClouds: false },
    { base: '#2a2440', accent: '#fbcfe8', atmosphere: '#F9A8D4', terrain: 'ice', hasClouds: true },
  ],
  other: [
    { base: '#241a3d', accent: '#a78bfa', atmosphere: '#8B5CF6', terrain: 'rocky', hasClouds: false },
    { base: '#2a1030', accent: '#00d9ff', atmosphere: '#00D9FF', terrain: 'gas', hasClouds: false },
    { base: '#1d2a4a', accent: '#6aa9ff', atmosphere: '#38BDF8', terrain: 'ice', hasClouds: true },
    { base: '#3a2a12', accent: '#ffb37a', atmosphere: '#FF805D', terrain: 'golden', hasClouds: false },
  ],
};

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
}

/** Presentation grouping derived from the record's own genre tags. Never changes stored data. */
export function animeSystemKey(record: AnimeRecord): AnimeSystemKey {
  const genres = record.genres.map((genre) => genre.toLowerCase());
  const primary = genres[0] ?? '';

  if (primary === 'action' || primary === 'adventure') return 'action';
  if (primary === 'comedy') return 'comedy';
  if (primary === 'drama') return 'drama';
  if (primary === 'romance') return 'romance';

  if (genres.some((genre) => genre === 'action' || genre === 'adventure')) return 'action';
  if (genres.includes('comedy')) return 'comedy';
  if (genres.includes('drama')) return 'drama';
  if (genres.includes('romance')) return 'romance';
  return 'other';
}

export function systemForAnime(record: AnimeRecord): AnimeOrbitalSystem {
  return ANIME_SYSTEMS[ANIME_SYSTEM_INDEX[animeSystemKey(record)]]!;
}

export function animeIdentity(record: AnimeRecord, key: AnimeSystemKey): PlanetIdentity {
  const title = record.title.toLowerCase();
  for (const entry of NAMED_IDENTITIES) {
    if (entry.match.test(title)) return entry.identity;
  }
  const palette = FAMILY_PALETTES[key];
  return palette[hashString(record.title) % palette.length]!;
}

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

const STATUS_RANK: AnimeStatus[] = ['watching', 'completed', 'plan'];

export interface AnimeGalaxyEntry {
  item: AnimeRecord;
  position: [number, number, number];
  center: [number, number, number];
  size: number;
  identity: PlanetIdentity;
  systemIndex: number;
  /** Distance from the genre sun: every title has its own orbit. */
  orbitRadius: number;
  /** Starting orbital angle in radians. */
  angle: number;
  /** Orbital angular speed in radians per second (inner orbits faster). */
  angularSpeed: number;
  /** Axial spin speed in radians per second. */
  spinSpeed: number;
}

function sizeFor(record: AnimeRecord): number {
  return (
    0.26 +
    ((record.rating ?? 0) / 10) * 0.08 +
    (record.favorite ? 0.05 : 0) +
    (record.status === 'watching' ? 0.04 : 0)
  );
}

export function buildAnimeGalaxyLayout(anime: AnimeRecord[]): AnimeGalaxyEntry[] {
  const buckets: AnimeRecord[][] = ANIME_SYSTEMS.map(() => []);

  for (const record of anime) {
    buckets[ANIME_SYSTEM_INDEX[animeSystemKey(record)]]!.push(record);
  }

  const entries: AnimeGalaxyEntry[] = [];
  buckets.forEach((bucketAnime, systemIndex) => {
    const system = ANIME_SYSTEMS[systemIndex]!;
    const sorted = [...bucketAnime].sort(
      (a, b) =>
        STATUS_RANK.indexOf(a.status) - STATUS_RANK.indexOf(b.status) || a.title.localeCompare(b.title),
    );
    const count = sorted.length;
    const [baseRadius, outerRadius] = system.rings;
    const spread = outerRadius - baseRadius;

    sorted.forEach((item, index) => {
      const orbitRadius = baseRadius + (count <= 1 ? 0 : (index / (count - 1)) * spread);
      const angle = index * 2.399963 + systemIndex * 1.7;

      entries.push({
        item,
        systemIndex,
        identity: animeIdentity(item, system.key),
        size: sizeFor(item),
        orbitRadius,
        angle,
        angularSpeed: 0.22 / Math.sqrt(orbitRadius),
        spinSpeed: 0.14 + ((index * 37 + systemIndex * 11) % 10) * 0.02,
        center: system.center,
        position: [
          system.center[0] + Math.cos(angle) * orbitRadius,
          system.center[1],
          system.center[2] + Math.sin(angle) * orbitRadius,
        ],
      });
    });
  });

  return entries;
}
