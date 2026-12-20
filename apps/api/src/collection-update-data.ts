import type { GameStatus } from '@playverse/shared';

/**
 * Approved collection update (2026-12-20).
 *
 * Personal fields are exactly what the player supplied. Steam metadata is
 * attached only to records that do not yet exist; existing records keep their
 * metadata, notes, ratings and other personal data.
 */
export interface CollectionRecord {
  title: string;
  steamAppId?: number | null;
  /** Artwork source when the game has no standalone Steam page. */
  artAppId?: number | null;
  status: GameStatus;
  description?: string | null;
  developer?: string | null;
  publisher?: string | null;
  releaseDate?: string | null;
  genres?: string[];
  platforms?: string[];
  screenshots?: string[];
  /** Explicit official artwork when no Steam app id exists. */
  coverUrl?: string | null;
  heroUrl?: string | null;
  playtimeHours?: number | null;
  ngPlusCount?: number;
  favorite?: boolean;
  /** Added only when the existing record has no notes. */
  notesFill?: string | null;
}

export const collectionRecords: CollectionRecord[] = [
  /* ---------------- existing records to update ---------------- */
  { title: 'Where Winds Meet', status: 'completed' },
  { title: 'Elden Ring', status: 'completed' },
  { title: 'Ghost of Tsushima', status: 'completed' },
  { title: 'God of War', status: 'completed' },
  { title: 'Grand Theft Auto III', status: 'completed' },
  { title: 'Grand Theft Auto IV', status: 'completed' },
  { title: 'Grand Theft Auto V', status: 'completed' },
  { title: 'Red Dead Redemption', status: 'completed' },
  { title: 'The Last of Us Part II', status: 'completed' },
  { title: 'Uncharted 4: A Thief’s End', status: 'completed' },
  { title: 'Detroit: Become Human', status: 'completed' },
  { title: 'Resident Evil 4', status: 'played_unconfirmed', notesFill: 'Approximately halfway through.' },

  /* ---------------- new completed records ---------------- */
  {
    title: 'Grand Theft Auto: Vice City',
    steamAppId: 1546990,
    status: 'completed',
    description:
      "Welcome to the 1980s. From the decade of big hair and pastel suits comes the story of one man's rise to the top of the criminal pile in a neon-soaked tropical town.",
    developer: 'Rockstar Games',
    publisher: 'Rockstar Games',
    releaseDate: 'Jan 19, 2023',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1546990/ss_778d72865d6f09ba99b43f10c2b29e0537781a85.1920x1080.jpg?t=1781138647',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1546990/ss_df005e43791b1be1d3949b1e4ef3cafb29b6850a.1920x1080.jpg?t=1781138647',
    ],
  },
  {
    title: 'Grand Theft Auto: San Andreas',
    steamAppId: 1547000,
    status: 'completed',
    description:
      'It’s the early ’90s. After a couple of cops frame him for homicide, Carl ‘CJ’ Johnson is forced on a journey across the state of San Andreas to save his family and take control of the streets.',
    developer: 'Rockstar Games',
    publisher: 'Rockstar Games',
    releaseDate: 'Jan 19, 2023',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1547000/ss_1a8e1aff75d059f19e3bf673ff2183344bbadbb4.1920x1080.jpg?t=1781138712',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1547000/ss_a274e6069b8a242ea37cfdd37b7a2fb01fae9315.1920x1080.jpg?t=1781138712',
    ],
  },
  {
    title: 'Marvel’s Spider-Man: Miles Morales',
    steamAppId: 1817190,
    status: 'completed',
    description:
      'Teenage Miles Morales is adjusting to his new home while following in the footsteps of his mentor, Peter Parker, as a new Spider-Man. When a fierce power struggle threatens to destroy his home, Miles must take up the mantle.',
    developer: 'Insomniac Games, Nixxes Software',
    publisher: 'PlayStation Publishing LLC',
    releaseDate: 'Nov 18, 2022',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1817190/ss_a240e0c6f37569493ed749d9317718d8ce9f5d18.1920x1080.jpg?t=1787838710',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1817190/ss_02bb2ac97c3ce854344a537d9ed89c70ba45c3d3.1920x1080.jpg?t=1787838710',
    ],
  },
  {
    title: 'Uncharted: The Lost Legacy',
    steamAppId: null,
    artAppId: 1659420,
    status: 'completed',
    description:
      'A standalone Uncharted adventure starring Chloe Frazer and Nadine Ross, included in UNCHARTED: Legacy of Thieves Collection alongside Uncharted 4.',
    developer: 'Naughty Dog LLC, Iron Galaxy Studios',
    publisher: 'PlayStation Publishing LLC',
    releaseDate: null,
    genres: ['Adventure'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1659420/e59420593825cddd6c5718561b1ffa44d4086f4d/ss_e59420593825cddd6c5718561b1ffa44d4086f4d.1920x1080.jpg?t=1779309472',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1659420/1bb804eb1e1ac1b23840c977586c8f9c2c0393a8/ss_1bb804eb1e1ac1b23840c977586c8f9c2c0393a8.1920x1080.jpg?t=1779309472',
    ],
  },
  {
    title: 'Assassin’s Creed Brotherhood',
    steamAppId: 48190,
    status: 'completed',
    description:
      'Join the Brotherhood in Renaissance Rome as Ezio Auditore takes the fight to the Templars in the city at the heart of their power.',
    developer: 'Ubisoft Montreal',
    publisher: 'Ubisoft',
    releaseDate: 'Mar 22, 2011',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/48190/ss_412a6e71dcafa32ba9165d329cbd97e8669e0df4.1920x1080.jpg?t=1794343868',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/48190/ss_b5fd8f198c7fdaa80e064039abc5b38238a5cef0.1920x1080.jpg?t=1794343868',
    ],
  },
  {
    title: 'Assassin’s Creed Unity',
    steamAppId: 289650,
    status: 'completed',
    description:
      'Paris, 1789. Experience the French Revolution through the eyes of Arno Dorian. Become an Assassin and expose the true powers behind the Revolution for the fate of a nation.',
    developer: 'Ubisoft',
    publisher: 'Ubisoft',
    releaseDate: 'Nov 11, 2014',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/289650/ss_19c1c8d52d714fe8d0a0277c36832b4e0ad5def3.1920x1080.jpg?t=1786632648',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/289650/ss_d825c8fd7c5472d17732bf3480760dd88924e551.1920x1080.jpg?t=1786632648',
    ],
  },
  {
    title: 'Tomb Raider (2013)',
    steamAppId: 203160,
    status: 'completed',
    description:
      'Tomb Raider explores the intense origin story of Lara Croft and her ascent from a young woman to a hardened survivor.',
    developer: 'Crystal Dynamics, Eidos-Montréal',
    publisher: 'Crystal Dynamics',
    releaseDate: 'Mar 4, 2013',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows', 'Mac'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/203160/ss_65861a8ea2efcb01fca8aa4b1233663bb053ab54.1920x1080.jpg?t=1792674634',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/203160/ss_cd920308517efb19c11b44e251af89e40fb412d5.1920x1080.jpg?t=1792674634',
    ],
  },
  {
    title: 'Rise of the Tomb Raider',
    steamAppId: 391220,
    status: 'completed',
    description:
      'Explore Croft Manor in the “Blood Ties” story and defend it against a zombie invasion in “Lara’s Nightmare” in this 20 Year Celebration edition.',
    developer: 'Crystal Dynamics, Eidos-Montréal',
    publisher: 'Crystal Dynamics',
    releaseDate: 'Feb 9, 2016',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows', 'Mac', 'Linux'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/391220/ss_4ef0868ecfc6b19bc1af18b88cabe33fe8147cf7.1920x1080.jpg?t=1792675385',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/391220/ss_be8bcd75e7dbf8cf7d8c861e15c12211b39f160d.1920x1080.jpg?t=1792675385',
    ],
  },
  {
    title: 'Batman: Arkham Knight',
    steamAppId: 208650,
    status: 'completed',
    description:
      'The award-winning Arkham trilogy from Rocksteady Studios reaches its epic conclusion. Batman faces the ultimate threat against the city, with the Batmobile at his side.',
    developer: 'Rocksteady Studios',
    publisher: 'WB Games',
    releaseDate: 'Jun 23, 2015',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/208650/ss_90026e46a995760d53bfa2dc1612b73960c84c94.1920x1080.jpg?t=1794605442',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/208650/ss_4c9d5fb849b1a7169184a37db000919b276056fe.1920x1080.jpg?t=1794605442',
    ],
  },
  {
    title: 'Just Cause 2',
    steamAppId: 8190,
    status: 'completed',
    description:
      'Dive into an adrenaline-fuelled free-roaming adventure with 400 square miles of rugged terrain and hundreds of weapons and vehicles.',
    developer: 'Avalanche Studios',
    publisher: 'Square Enix',
    releaseDate: 'Mar 23, 2010',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/8190/ss_8d164f548b7861512aa6e13cd8d274098ade7e92.1920x1080.jpg?t=1796387795',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/8190/ss_1e816081cb2576e404ff64c7754b1cb70cb7a937.1920x1080.jpg?t=1796387795',
    ],
  },
  {
    title: 'Need for Speed: Most Wanted',
    steamAppId: 1262560,
    status: 'completed',
    description:
      'The open-world action of Need for Speed Most Wanted gives you the freedom to drive your way: hit jumps and shortcuts, switch cars, lie low, or head for terrain that plays to your vehicle’s strengths.',
    developer: 'Criterion Games',
    publisher: 'Electronic Arts',
    releaseDate: 'Jun 18, 2020',
    genres: ['Action', 'Adventure', 'Racing'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1262560/ss_82adddc724f99986dafdfe5f713de45e12a4ece5.1920x1080.jpg?t=1777484382',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1262560/ss_4292ba4d468883bb13c619330229047f9ab197f7.1920x1080.jpg?t=1777484382',
    ],
  },
  {
    title: 'Need for Speed: Payback',
    steamAppId: 1262580,
    status: 'completed',
    description:
      'Set in the underworld of Fortune Valley, you and your crew were divided by betrayal and reunited by revenge to take down The House, a cartel that rules the city’s casinos, criminals and cops.',
    developer: 'Ghost Games',
    publisher: 'Electronic Arts',
    releaseDate: 'Jun 18, 2020',
    genres: ['Action', 'Adventure', 'Racing'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1262580/ss_afc36c446e528e64298b881d59d245e0426d0673.1920x1080.jpg?t=1777543107',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1262580/ss_d81665a501336c92ecc0af24fbc672be9ec924cc.1920x1080.jpg?t=1777543107',
    ],
  },

  /* ---------------- new played, unconfirmed ---------------- */
  {
    title: 'Black Myth: Wukong',
    steamAppId: 2358720,
    status: 'played_unconfirmed',
    notesFill: 'Completed up to Chapter 5.',
    description:
      'An action RPG rooted in Chinese mythology. Set out as the Destined One to uncover the obscured truth beneath a glorious legend from the past.',
    developer: 'Game Science',
    publisher: 'Game Science',
    releaseDate: 'Aug 19, 2024',
    genres: ['Action', 'Adventure', 'RPG'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2358720/ss_86c4b7462bba219a0d0b89931a35812b9f188976.1920x1080.jpg?t=1760601605',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2358720/ss_d9391ab31a4d15dddf7ba4949bfa44f5d9170580.1920x1080.jpg?t=1760601605',
    ],
  },
  {
    title: 'Sleeping Dogs',
    steamAppId: 307690,
    status: 'played_unconfirmed',
    notesFill: 'Approximately halfway through.',
    description:
      'The Definitive Edition of the open-world action adventure set in Hong Kong, rebuilt with all previously available DLC and visual improvements.',
    developer: 'United Front Games',
    publisher: 'Square Enix',
    releaseDate: 'Oct 8, 2014',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows', 'Mac'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/307690/ss_179f4e531f1c03656196eab16ac671cbd8a69428.1920x1080.jpg?t=1796919136',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/307690/ss_a4681f10ebee79a31369504b17303f476ca84a45.1920x1080.jpg?t=1796919136',
    ],
  },
  {
    title: 'Watch Dogs 2',
    steamAppId: 447040,
    status: 'played_unconfirmed',
    notesFill: 'Approximately halfway through.',
    description:
      'Welcome to San Francisco. Play as Marcus, a brilliant young hacker, and join DedSec to execute the biggest hack of history.',
    developer: 'Ubisoft',
    publisher: 'Ubisoft',
    releaseDate: 'Nov 28, 2016',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/447040/ss_8071f719fea2d45baa805449ec550395db700118.1920x1080.jpg?t=1751986887',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/447040/ss_b93d600b2a0372d6b5a5d191b46654ba489819d1.1920x1080.jpg?t=1751986887',
    ],
  },

  /* ---------------- wishlist ---------------- */
  {
    title: 'God of War Ragnarök',
    steamAppId: 2322010,
    status: 'wishlist',
    description:
      'Kratos and Atreus embark on a mythic journey for answers before Ragnarök arrives.',
    developer: 'Santa Monica Studio, Jetpack Interactive',
    publisher: 'PlayStation Publishing LLC',
    releaseDate: 'Sep 19, 2024',
    genres: ['Action', 'Adventure', 'RPG'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2322010/ss_7c59382e67eadf779e0e15c3837ee91158237f11.1920x1080.jpg?t=1776465233',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2322010/ss_05f27139b15c5410d07cd59b7b52adbdf73e13da.1920x1080.jpg?t=1776465233',
    ],
  },
  {
    title: 'The Last of Us Part I',
    steamAppId: 1888930,
    status: 'wishlist',
    description:
      'Guide Joel and Ellie through a post-apocalyptic America in the rebuilt version of the game that started it all.',
    developer: 'Naughty Dog LLC, Iron Galaxy Studios',
    publisher: 'PlayStation Publishing LLC',
    releaseDate: 'Mar 28, 2023',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1888930/ss_3f1805ecddafacee7f61f87cb8e4624435a83ee3.1920x1080.jpg?t=1750959031',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1888930/ss_89fffc2857dcae29dee2a09f1be33d745610e19d.1920x1080.jpg?t=1750959031',
    ],
  },
  {
    title: 'Hogwarts Legacy',
    steamAppId: 990080,
    status: 'wishlist',
    description:
      'An immersive, open-world action RPG set in the wizarding world. Take control of the action and be at the center of your own adventure.',
    developer: 'Avalanche Software',
    publisher: 'Warner Bros. Games',
    releaseDate: 'Feb 10, 2023',
    genres: ['Action', 'Adventure', 'RPG'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/990080/ss_725bf58485beb4aa37a3a69c1e2baa69bf3e4653.1920x1080.jpg?t=1790708992',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/990080/ss_df93b5e8a183f7232d68be94ae78920a90de1443.1920x1080.jpg?t=1790708992',
    ],
  },
  {
    title: 'Grand Theft Auto VI',
    steamAppId: null,
    status: 'wishlist',
    description: null,
    coverUrl:
      'https://www.rockstargames.com/VI/_next/static/media/meta.0t8ty~nlmxq2s.jpg?F4FJbw2R5zU8m64tFK9Tz',
    heroUrl:
      'https://www.rockstargames.com/VI/_next/static/media/meta.0t8ty~nlmxq2s.jpg?F4FJbw2R5zU8m64tFK9Tz',
  },
  {
    title: 'Resident Evil Requiem',
    steamAppId: 3764200,
    status: 'wishlist',
    description:
      'Requiem for the dead. Nightmare for the living. Prepare to escape death in a heart-stopping experience that will chill you to your core.',
    developer: 'CAPCOM Co., Ltd.',
    publisher: 'CAPCOM Co., Ltd.',
    releaseDate: 'Feb 26, 2026',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3764200/08af4e9398b8e45152bfbedce3bc24d22e2c0990/ss_08af4e9398b8e45152bfbedce3bc24d22e2c0990.1920x1080.jpg?t=1797557257',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3764200/4921eb5fb45f6b7a3b62195e47c6d7b4175935a8/ss_4921eb5fb45f6b7a3b62195e47c6d7b4175935a8.1920x1080.jpg?t=1797557257',
    ],
  },
  {
    title: 'Cyberpunk 2077',
    steamAppId: 1091500,
    status: 'wishlist',
    description:
      'An open-world action-adventure RPG set in the dark future of Night City, a dangerous megalopolis obsessed with power, glamor and body modification.',
    developer: 'CD PROJEKT RED',
    publisher: 'CD PROJEKT RED',
    releaseDate: 'Dec 9, 2020',
    genres: ['RPG'],
    platforms: ['Windows', 'Mac'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1091500/ss_2f649b68d579bf87011487d29bc4ccbfdd97d34f.1920x1080.jpg?t=1794474878',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1091500/900f9bda156599fcd235f08ffb64667f9baa1afe/ss_900f9bda156599fcd235f08ffb64667f9baa1afe.1920x1080.jpg?t=1794474878',
    ],
  },
  {
    title: 'Death Stranding',
    steamAppId: 1850570,
    status: 'wishlist',
    description:
      'From Hideo Kojima comes a genre-defying experience, expanded in the Director’s Cut. As Sam Bridges, deliver hope to humanity by connecting the last survivors of a decimated America.',
    developer: 'KOJIMA PRODUCTIONS',
    publisher: '505 Games',
    releaseDate: 'Mar 30, 2022',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1850570/ss_f64a1140651ff5af30eb63bb6e5b41753d00a98e.1920x1080.jpg?t=1793287496',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1850570/ss_4b6d7d010d1701b2b57bf8ef1b4975a04b3d632f.1920x1080.jpg?t=1793287496',
    ],
  },
];
