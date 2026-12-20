import type { GameStatus, PersonalGame } from '@playverse/shared';

/**
 * Status is encoded with shape + motion + colour so it never depends on
 * colour alone:
 *  - completed: golden double halo
 *  - playing: twin animated orbital rings and a moon
 *  - played_unconfirmed: neutral diamond beacon
 *  - backlog: bare, subdued world
 *  - wishlist: dashed violet orbit
 */
export const STATUS_META: Record<
  GameStatus,
  { label: string; color: string; meaning: string; glyph: string }
> = {
  completed: {
    label: 'Completed',
    color: '#FFD166',
    meaning: 'Golden halo · confirmed completion',
    glyph: '✦',
  },
  playing: {
    label: 'Playing',
    color: '#00D9FF',
    meaning: 'Twin rings + moon · active orbit',
    glyph: '◐',
  },
  played_unconfirmed: {
    label: 'Played',
    color: '#F4F2FF',
    meaning: 'Diamond beacon · completion to confirm',
    glyph: '◇',
  },
  backlog: {
    label: 'Backlog',
    color: '#8B5CF6',
    meaning: 'Bare world · waiting to launch',
    glyph: '●',
  },
  wishlist: {
    label: 'Wishlist',
    color: '#C4B5FD',
    meaning: 'Dashed violet orbit · dreamt of',
    glyph: '◌',
  },
};

export type TerrainStyle = 'earth' | 'rocky' | 'gas' | 'golden' | 'ice' | 'volcanic';

export interface PlanetIdentity {
  base: string;
  accent: string;
  atmosphere: string;
  terrain: TerrainStyle;
  hasClouds: boolean;
}

const NAMED_IDENTITIES: { match: RegExp; identity: PlanetIdentity }[] = [
  {
    match: /sekiro/,
    identity: {
      base: '#2b0a12',
      accent: '#ff3c5f',
      atmosphere: '#FF3CAC',
      terrain: 'volcanic',
      hasClouds: false,
    },
  },
  {
    match: /red dead redemption 2/,
    identity: {
      base: '#2f4a2f',
      accent: '#d98a4f',
      atmosphere: '#FF805D',
      terrain: 'earth',
      hasClouds: true,
    },
  },
  {
    match: /elden ring/,
    identity: {
      base: '#4a3510',
      accent: '#ffd166',
      atmosphere: '#F5C542',
      terrain: 'golden',
      hasClouds: false,
    },
  },
  {
    match: /ghost of tsushima/,
    identity: {
      base: '#3d0b10',
      accent: '#ff805d',
      atmosphere: '#FF5A5A',
      terrain: 'earth',
      hasClouds: true,
    },
  },
  {
    match: /where winds meet/,
    identity: {
      base: '#0b3a36',
      accent: '#6ef0d8',
      atmosphere: '#00D9FF',
      terrain: 'ice',
      hasClouds: true,
    },
  },
  {
    match: /cyberpunk/,
    identity: {
      base: '#2a1030',
      accent: '#00d9ff',
      atmosphere: '#FF3CAC',
      terrain: 'gas',
      hasClouds: false,
    },
  },
];

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
}

const FALLBACK_PALETTES: PlanetIdentity[] = [
  { base: '#241a3d', accent: '#a78bfa', atmosphere: '#8B5CF6', terrain: 'rocky', hasClouds: false },
  { base: '#1d2a4a', accent: '#6aa9ff', atmosphere: '#00D9FF', terrain: 'earth', hasClouds: true },
  { base: '#3a1526', accent: '#ff78c6', atmosphere: '#FF3CAC', terrain: 'volcanic', hasClouds: false },
  { base: '#3a2a12', accent: '#ffb37a', atmosphere: '#FF805D', terrain: 'golden', hasClouds: false },
  { base: '#103330', accent: '#7ef0d0', atmosphere: '#22C55E', terrain: 'ice', hasClouds: true },
];

export function planetIdentity(game: PersonalGame): PlanetIdentity {
  const title = game.title.toLowerCase();
  for (const entry of NAMED_IDENTITIES) {
    if (entry.match.test(title)) return entry.identity;
  }

  const genre = (game.genres[0] ?? '').toLowerCase();
  if (genre.includes('rpg')) {
    return { base: '#241a3d', accent: '#a78bfa', atmosphere: '#8B5CF6', terrain: 'rocky', hasClouds: false };
  }
  if (genre.includes('action')) {
    return { base: '#3a1526', accent: '#ff78c6', atmosphere: '#FF3CAC', terrain: 'volcanic', hasClouds: false };
  }
  if (genre.includes('adventure')) {
    return { base: '#1d2a4a', accent: '#6aa9ff', atmosphere: '#00D9FF', terrain: 'earth', hasClouds: true };
  }
  return FALLBACK_PALETTES[hashString(game.title) % FALLBACK_PALETTES.length]!;
}

export interface OrbitalSystem {
  center: [number, number, number];
  rings: number[];
  label: string;
  role: string;
  icon: string;
}

export type SystemKey = 'open-world' | 'storyline' | 'velocity' | 'realms' | 'frontier';

/** Genre-based orbital systems. Each populated system is drawn as its own solar system. */
export const ORBITAL_SYSTEMS: OrbitalSystem[] = [
  {
    center: [0, 0, 0],
    rings: [3.6, 5.1, 6.6],
    label: 'OPEN WORLDS',
    role: 'Sandboxes, cities and vast landscapes',
    icon: 'public',
  },
  {
    center: [-15, 2.5, -9],
    rings: [2.7, 4.1],
    label: 'STORYLINE',
    role: 'Linear and narrative-driven journeys',
    icon: 'menu_book',
  },
  {
    center: [15, -2.5, -11],
    rings: [3.1, 4.7],
    label: 'VELOCITY',
    role: 'Racing and high-speed worlds',
    icon: 'directions_car',
  },
  {
    center: [-12, -3.5, 12],
    rings: [2.5, 3.8],
    label: 'REALMS & RPG',
    role: 'Role-playing, fantasy and mythic worlds',
    icon: 'auto_awesome',
  },
  {
    center: [13, 4.5, 11],
    rings: [2.6, 4.0],
    label: 'FRONTIER',
    role: 'Everything else on the edge of the map',
    icon: 'explore',
  },
];

export const SYSTEM_INDEX: Record<SystemKey, number> = {
  'open-world': 0,
  storyline: 1,
  velocity: 2,
  realms: 3,
  frontier: 4,
};

const NARRATIVE_HINTS = [
  /the last of us/,
  /uncharted/,
  /detroit/,
  /resident evil/,
  /sekiro/,
  /tomb raider/,
];

const OPEN_WORLD_HINTS = [
  /grand theft auto/,
  /red dead/,
  /ghost of tsushima/,
  /spider-man/,
  /batman/,
  /just cause/,
  /sleeping dogs/,
  /watch dogs/,
  /assassin/,
  /death stranding/,
  /crimson desert/,
];

/**
 * Presentation grouping derived from real genre tags plus title keywords.
 * It never changes stored metadata or personal records.
 */
export function genreFamily(game: PersonalGame): SystemKey {
  const genres = game.genres.map((genre) => genre.toLowerCase());
  const title = game.title.toLowerCase();

  if (genres.includes('racing')) return 'velocity';
  if (genres.includes('rpg')) return 'realms';
  if (NARRATIVE_HINTS.some((hint) => hint.test(title))) return 'storyline';
  if (OPEN_WORLD_HINTS.some((hint) => hint.test(title))) return 'open-world';
  if (genres.includes('adventure')) return 'storyline';
  if (genres.includes('action')) return 'open-world';
  return 'frontier';
}

export function systemForGame(game: PersonalGame): OrbitalSystem {
  return ORBITAL_SYSTEMS[SYSTEM_INDEX[genreFamily(game)]]!;
}

const STATUS_RANK: GameStatus[] = ['playing', 'completed', 'played_unconfirmed', 'backlog', 'wishlist'];

export interface GalaxyEntry {
  game: PersonalGame;
  position: [number, number, number];
  size: number;
  identity: PlanetIdentity;
  systemIndex: number;
  /** Distance from the system centre: every world has its own orbit. */
  orbitRadius: number;
}

function sizeFor(game: PersonalGame): number {
  const playtime = Math.min((game.playtimeHours ?? 0) / 100, 1) * 0.18;
  return 0.4 + playtime + (game.favorite ? 0.06 : 0) + (game.status === 'playing' ? 0.05 : 0);
}

export function buildGalaxyLayout(games: PersonalGame[]): GalaxyEntry[] {
  const buckets: PersonalGame[][] = ORBITAL_SYSTEMS.map(() => []);

  for (const game of games) {
    buckets[SYSTEM_INDEX[genreFamily(game)]]!.push(game);
  }

  const entries: GalaxyEntry[] = [];
  buckets.forEach((bucketGames, systemIndex) => {
    const system = ORBITAL_SYSTEMS[systemIndex]!;
    const sorted = [...bucketGames].sort(
      (a, b) => STATUS_RANK.indexOf(a.status) - STATUS_RANK.indexOf(b.status) || a.title.localeCompare(b.title),
    );
    const count = sorted.length;
    const baseRadius = system.rings[0]!;
    // One unique orbit per planet, bounded so large collections stay compact.
    const spread = Math.min(5.5, 1.2 + count * 0.28);

    sorted.forEach((game, index) => {
      const orbitRadius =
        baseRadius + (count <= 1 ? 0 : (index / (count - 1)) * spread);
      const angle = index * 2.399963 + systemIndex * 1.7;
      const y = ((index % 5) - 2) * 0.18;

      entries.push({
        game,
        systemIndex,
        identity: planetIdentity(game),
        size: sizeFor(game),
        orbitRadius,
        position: [
          system.center[0] + Math.cos(angle) * orbitRadius,
          system.center[1] + y,
          system.center[2] + Math.sin(angle) * orbitRadius,
        ],
      });
    });
  });

  return entries;
}
