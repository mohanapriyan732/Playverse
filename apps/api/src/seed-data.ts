/**
 * Seed collection.
 *
 * Game metadata and artwork come from the official Steam Store API
 * (appdetails) and Steam's CDN, retrieved 2026-12-20. Personal records below
 * are exactly what the player supplied: no ratings, completion dates,
 * playtime or platforms are invented.
 */
import type { GameStatus } from '@playverse/shared';

const steamCover = (appId: number) =>
  `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900.jpg`;

const steamHero = (appId: number) =>
  `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/library_hero.jpg`;

export interface SeedGame {
  title: string;
  steamAppId: number;
  description: string;
  developer: string;
  publisher: string;
  releaseDate: string;
  genres: string[];
  platforms: string[];
  coverUrl: string;
  heroUrl: string;
  screenshots: string[];
  status: GameStatus;
  playtimeHours: number | null;
  ngPlusCount: number;
  notes: string | null;
  favorite: boolean;
}

const steamAssetSource = (appId: number) =>
  `Steam Store API (official artwork), appid ${appId}, retrieved 2026-12-20`;

const rawSeedGames: SeedGame[] = [
  {
    title: 'Sekiro: Shadows Die Twice',
    steamAppId: 814380,
    description:
      'Carve your own clever path to vengeance in the award-winning adventure from FromSoftware, creators of Bloodborne and the Dark Souls series.',
    developer: 'FromSoftware, Inc.',
    publisher: 'Activision (Excluding Japan and Asia)',
    releaseDate: 'Mar 21, 2019',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    coverUrl: steamCover(814380),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/814380/header.jpg?t=1762888662',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/814380/ss_0f7b0f8ed9ffc49aba26f9328caa9a1d59ad60f0.1920x1080.jpg?t=1762888662',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/814380/ss_2685dd844a2a523b6c7ec207d46a538db6a908cd.1920x1080.jpg?t=1762888662',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/814380/ss_15f0e9982621aed44900215ad283811af0779b1d.1920x1080.jpg?t=1762888662',
    ],
    status: 'completed',
    playtimeHours: null,
    ngPlusCount: 4,
    notes: 'Completed without prosthetic tools or healing pills.',
    favorite: false,
  },
  {
    title: 'Crimson Desert',
    steamAppId: 3321460,
    description:
      'An open-world action-adventure set on the continent of Pywel. Join Kliff on his journey to rebuild the Greymane faction and save the land from a looming threat.',
    developer: 'Pearl Abyss',
    publisher: 'Pearl Abyss',
    releaseDate: 'Mar 19, 2026',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows', 'macOS'],
    coverUrl: steamCover(3321460),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3321460/236f3814be7a97d86831800691b6096d449222a8/header.jpg?t=1795743151',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3321460/667d1763ae26137aafbc3140963621f530b43289/ss_667d1763ae26137aafbc3140963621f530b43289.1920x1080.jpg?t=1795743151',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3321460/b154a083ff9a746c71a1513334042e1bb9403a8b/ss_b154a083ff9a746c71a1513334042e1bb9403a8b.1920x1080.jpg?t=1795743151',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3321460/286938f408f5f0c6409f49584f33e8d497433123/ss_286938f408f5f0c6409f49584f33e8d497433123.1920x1080.jpg?t=1795743151',
    ],
    status: 'completed',
    playtimeHours: null,
    ngPlusCount: 0,
    notes: null,
    favorite: false,
  },
  {
    title: 'Where Winds Meet',
    steamAppId: 3564740,
    description:
      'An open-world action-adventure RPG set in ancient China. Rise from a humble village wanderer to sword master of the imperial capital in this free wuxia world.',
    developer: 'Everstone Studio',
    publisher: 'NetEase Games',
    releaseDate: 'Nov 14, 2025',
    genres: ['Action', 'Adventure', 'RPG', 'Massively Multiplayer', 'Free To Play'],
    platforms: ['Windows'],
    coverUrl: steamCover(3564740),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3564740/0247f0fd5d9007ac397fbed65c62f6ed14e0341f/header_alt_assets_11.jpg?t=1794552485',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3564740/af0df561886ac8311c5ade34000f5cca518a7568/ss_af0df561886ac8311c5ade34000f5cca518a7568.1920x1080.jpg?t=1794552485',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3564740/3f771ed23e56899d5a91c5ef5a23e4515d73b75d/ss_3f771ed23e56899d5a91c5ef5a23e4515d73b75d.1920x1080.jpg?t=1794552485',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3564740/5b5b84d7cc24367a4ed50cb35a249eba4ea04c2e/ss_5b5b84d7cc24367a4ed50cb35a249eba4ea04c2e.1920x1080.jpg?t=1794552485',
    ],
    status: 'playing',
    playtimeHours: 55,
    ngPlusCount: 0,
    notes: 'Approximately level 88 and 55 hours at the last recorded update.',
    favorite: false,
  },
  {
    title: 'Elden Ring',
    steamAppId: 1245620,
    description:
      'The critically acclaimed fantasy action RPG. Rise, Tarnished, and be guided by grace to brandish the power of the Elden Ring and become an Elden Lord in the Lands Between.',
    developer: 'FromSoftware, Inc.',
    publisher: 'FromSoftware, Inc., Bandai Namco Entertainment',
    releaseDate: 'Feb 24, 2022',
    genres: ['Action', 'RPG'],
    platforms: ['Windows'],
    coverUrl: steamCover(1245620),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/header.jpg?t=1790290043',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/ss_943bf6fe62352757d9070c1d33e50b92fe8539f1.1920x1080.jpg?t=1790290043',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/ss_dcdac9e4b26ac0ee5248bfd2967d764fd00cdb42.1920x1080.jpg?t=1790290043',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/ss_3c41384a24d86dddd58a8f61db77f9dc0bfda8b5.1920x1080.jpg?t=1790290043',
    ],
    status: 'played_unconfirmed',
    playtimeHours: null,
    ngPlusCount: 0,
    notes: 'Defeated Malenia, Maliketh, Mohg and Placidusax.',
    favorite: false,
  },
  {
    title: 'Red Dead Redemption 2',
    steamAppId: 1174180,
    description:
      'Arthur Morgan and the Van der Linde Gang are outlaws on the run. With federal agents and bounty hunters massing on their heels, the gang must rob, steal and fight their way across the rugged heartland in order to survive.',
    developer: 'Rockstar Games',
    publisher: 'Rockstar Games',
    releaseDate: 'Dec 5, 2019',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    coverUrl: steamCover(1174180),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1174180/header.jpg?t=1759502961',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1174180/ss_66b553f4c209476d3e4ce25fa4714002cc914c4f.1920x1080.jpg?t=1759502961',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1174180/ss_bac60bacbf5da8945103648c08d27d5e202444ca.1920x1080.jpg?t=1759502961',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1174180/ss_668dafe477743f8b50b818d5bbfcec669e9ba93e.1920x1080.jpg?t=1759502961',
    ],
    status: 'played_unconfirmed',
    playtimeHours: 100,
    ngPlusCount: 0,
    notes: '100+ hours recorded. An especially important favorite.',
    favorite: true,
  },
  {
    title: 'Ghost of Tsushima',
    steamAppId: 2215430,
    description:
      'Venture into the complete Ghost of Tsushima Director’s Cut on PC; forge your own path through this open-world action adventure and uncover its hidden wonders.',
    developer: 'Sucker Punch Productions, Nixxes Software',
    publisher: 'PlayStation Publishing LLC',
    releaseDate: 'May 16, 2024',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    coverUrl: steamCover(2215430),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2215430/header.jpg?t=1763409398',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2215430/ss_51eb1a47a41271abb0aa781de576f704d95b601b.1920x1080.jpg?t=1763409398',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2215430/ss_d60e16422fc1605181e0fedee3e2cfc1e02c750e.1920x1080.jpg?t=1763409398',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2215430/ss_11409331d57966ef193d66ffcded569d02a4e034.1920x1080.jpg?t=1763409398',
    ],
    status: 'played_unconfirmed',
    playtimeHours: null,
    ngPlusCount: 0,
    notes: null,
    favorite: false,
  },
  {
    title: 'Grand Theft Auto III',
    steamAppId: 12100,
    description:
      'Welcome to Liberty City. Where it all began. With stellar voice acting, a darkly comic storyline, a stunning soundtrack and revolutionary open-world gameplay.',
    developer: 'Rockstar Games',
    publisher: 'Rockstar Games',
    releaseDate: 'Jan 4, 2008',
    genres: ['Action'],
    platforms: ['Windows'],
    coverUrl: steamCover(12100),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/header.jpg?t=1634144440',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003291.1920x1080.jpg?t=1634144440',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003292.1920x1080.jpg?t=1634144440',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003293.1920x1080.jpg?t=1634144440',
    ],
    status: 'played_unconfirmed',
    playtimeHours: null,
    ngPlusCount: 0,
    notes: null,
    favorite: false,
  },
  {
    title: 'Grand Theft Auto IV',
    steamAppId: 12210,
    description:
      'Niko Bellic, Johnny Klebitz and Luis Lopez all have one thing in common - they live in the worst city in America. Liberty City worships money and status.',
    developer: 'Rockstar North, Rockstar Toronto',
    publisher: 'Rockstar Games',
    releaseDate: 'Mar 24, 2020',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    coverUrl: steamCover(12210),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/header.jpg?t=1721061564',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006360.1920x1080.jpg?t=1721061564',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006361.1920x1080.jpg?t=1721061564',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006362.1920x1080.jpg?t=1721061564',
    ],
    status: 'played_unconfirmed',
    playtimeHours: null,
    ngPlusCount: 0,
    notes: null,
    favorite: false,
  },
  {
    title: 'Grand Theft Auto V',
    steamAppId: 271590,
    description:
      'Explore the award-winning world of Los Santos and Blaine County in resolutions of up to 4k and beyond, running at 60 frames per second.',
    developer: 'Rockstar North',
    publisher: 'Rockstar Games',
    releaseDate: 'Apr 13, 2015',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    coverUrl: steamCover(271590),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/header.jpg?t=1765387725',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_32aa18ab3175e3002217862dd5917646d298ab6b.1920x1080.jpg?t=1765387725',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_2744f112fa060320d191a50e8b3a92441a648a56.1920x1080.jpg?t=1765387725',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_da39c16db175f6973770bae6b91d411251763152.1920x1080.jpg?t=1765387725',
    ],
    status: 'played_unconfirmed',
    playtimeHours: null,
    ngPlusCount: 0,
    notes: null,
    favorite: false,
  },
  {
    title: 'Red Dead Redemption',
    steamAppId: 2668510,
    description:
      'Experience the story of former outlaw John Marston as he tracks down the last remaining members of the notorious Van der Linde Gang in the PC debut of the predecessor to Red Dead Redemption 2.',
    developer: 'Rockstar Games, Double Eleven',
    publisher: 'Rockstar Games',
    releaseDate: 'Oct 29, 2024',
    genres: ['Action'],
    platforms: ['Windows'],
    coverUrl: steamCover(2668510),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2668510/header.jpg?t=1781132266',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2668510/ss_ba2c07c5db3da423ea658a49dd7a1aef30cdd43f.1920x1080.jpg?t=1781132266',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2668510/ss_b44b734bf7ffdb7f6c4b5b3d1001f31f8eee01fc.1920x1080.jpg?t=1781132266',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2668510/ss_05772b62ff72903c917ed271ee31fb540a334325.1920x1080.jpg?t=1781132266',
    ],
    status: 'played_unconfirmed',
    playtimeHours: null,
    ngPlusCount: 0,
    notes: null,
    favorite: false,
  },
  {
    title: 'God of War',
    steamAppId: 1593500,
    description:
      'His vengeance against the Gods of Olympus years behind him, Kratos now lives as a man in the realm of Norse Gods and monsters.',
    developer: 'Santa Monica Studio, Jetpack Interactive',
    publisher: 'PlayStation Publishing LLC',
    releaseDate: 'Jan 14, 2022',
    genres: ['Action', 'Adventure', 'RPG'],
    platforms: ['Windows'],
    coverUrl: steamCover(1593500),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1593500/header.jpg?t=1763059412',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1593500/ss_6eccc970b5de2943546d93d319be1b5c0618f21b.1920x1080.jpg?t=1763059412',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1593500/ss_f1bff24d3967a21d303d95e11ed892e3d9113057.1920x1080.jpg?t=1763059412',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1593500/ss_3670ba72c7e3e9c3c3225547ef2c1053504e62b8.1920x1080.jpg?t=1763059412',
    ],
    status: 'played_unconfirmed',
    playtimeHours: null,
    ngPlusCount: 0,
    notes: null,
    favorite: false,
  },
  {
    title: 'The Last of Us Part II',
    steamAppId: 2531310,
    description:
      'Experience the winner of over 300 Game of the Year awards. Discover Ellie and Abby’s story with graphical enhancements, gameplay modes like the roguelike survival experience No Return, and more.',
    developer: 'Naughty Dog LLC, Nixxes Software, Iron Galaxy Studios',
    publisher: 'PlayStation Publishing LLC',
    releaseDate: 'Apr 3, 2025',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    coverUrl: steamCover(2531310),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2531310/header.jpg?t=1750959180',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2531310/0597b93e5e3d50cf6bd64bc8814386cd65f03410/ss_0597b93e5e3d50cf6bd64bc8814386cd65f03410.1920x1080.jpg?t=1750959180',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2531310/aa4fa649806500d3403afb0612f03ec1a6283463/ss_aa4fa649806500d3403afb0612f03ec1a6283463.1920x1080.jpg?t=1750959180',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2531310/ebd2126cf786cea9a0c245fe386b7343e368be53/ss_ebd2126cf786cea9a0c245fe386b7343e368be53.1920x1080.jpg?t=1750959180',
    ],
    status: 'played_unconfirmed',
    playtimeHours: null,
    ngPlusCount: 0,
    notes: null,
    favorite: false,
  },
  {
    title: 'Uncharted 4: A Thief’s End',
    steamAppId: 1659420,
    description:
      'Play as Nathan Drake and Chloe Frazer in their own standalone adventures. Includes the critically acclaimed single-player stories from UNCHARTED 4: A Thief’s End and UNCHARTED: The Lost Legacy.',
    developer: 'Naughty Dog LLC, Iron Galaxy Studios',
    publisher: 'PlayStation Publishing LLC',
    releaseDate: 'Oct 19, 2022',
    genres: ['Adventure'],
    platforms: ['Windows'],
    coverUrl: steamCover(1659420),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1659420/header.jpg?t=1779309472',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1659420/e59420593825cddd6c5718561b1ffa44d4086f4d/ss_e59420593825cddd6c5718561b1ffa44d4086f4d.1920x1080.jpg?t=1779309472',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1659420/1bb804eb1e1ac1b23840c977586c8f9c2c0393a8/ss_1bb804eb1e1ac1b23840c977586c8f9c2c0393a8.1920x1080.jpg?t=1779309472',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1659420/074469c3a7070c2a821ae984705276028ebf34c2/ss_074469c3a7070c2a821ae984705276028ebf34c2.1920x1080.jpg?t=1779309472',
    ],
    status: 'played_unconfirmed',
    playtimeHours: null,
    ngPlusCount: 0,
    notes: null,
    favorite: false,
  },
  {
    title: 'Detroit: Become Human',
    steamAppId: 1222140,
    description:
      'Detroit: Become Human puts the destiny of both mankind and androids in your hands, in a near future where machines have become more intelligent than humans.',
    developer: 'Quantic Dream',
    publisher: 'Quantic Dream',
    releaseDate: 'Jun 18, 2020',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    coverUrl: steamCover(1222140),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1222140/header.jpg?t=1667468479',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1222140/ss_9c900def2b1d9a003b7d3e202ea2a7556a36e081.1920x1080.jpg?t=1667468479',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1222140/ss_3011c05e404043e3bfed1f6de7fe12ffd58ddc9b.1920x1080.jpg?t=1667468479',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1222140/ss_9e6c271b6d11b1d0f35da336fb57b35fed0079d1.1920x1080.jpg?t=1667468479',
    ],
    status: 'played_unconfirmed',
    playtimeHours: null,
    ngPlusCount: 0,
    notes: null,
    favorite: false,
  },
  {
    title: 'Resident Evil 4',
    steamAppId: 2050650,
    description:
      'Survival is just the beginning. Six years after the biological disaster in Raccoon City, Leon S. Kennedy tracks the president’s kidnapped daughter to a secluded European village.',
    developer: 'CAPCOM Co., Ltd.',
    publisher: 'CAPCOM Co., Ltd.',
    releaseDate: 'Mar 23, 2023',
    genres: ['Action', 'Adventure'],
    platforms: ['Windows'],
    coverUrl: steamCover(2050650),
    heroUrl:
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2050650/header.jpg?t=1772502922',
    screenshots: [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2050650/ss_59d1b19964cc532213df92c8287b75a0bffeb33c.1920x1080.jpg?t=1772502922',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2050650/ss_ab807f8ad9e968a620777caf483cb6020367b9ee.1920x1080.jpg?t=1772502922',
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2050650/ss_0442f7fb4327d79802c2db8ea8d23d228a28d896.1920x1080.jpg?t=1772502922',
    ],
    status: 'played_unconfirmed',
    playtimeHours: null,
    ngPlusCount: 0,
    notes: null,
    favorite: false,
  },
];

export const seedGames: SeedGame[] = rawSeedGames.map((game) => ({
  ...game,
  // The Steam library hero (1920px) is sharper than the 460px store header.
  heroUrl: steamHero(game.steamAppId),
}));

export { steamAssetSource };
