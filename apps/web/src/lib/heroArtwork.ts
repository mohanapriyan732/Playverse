/**
 * Resolves the generated crossover artwork whatever image format it lands in
 * (.png, .jpg, .webp, .gif). Falls back to null so the hero can keep its
 * previous background until the asset exists.
 */
const heroModules = import.meta.glob('../assets/hero-city.*', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const mobileModules = import.meta.glob('../assets/hero-city-mobile.*', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export const heroArtwork: string | null = Object.values(heroModules)[0] ?? null;
export const heroArtworkMobile: string | null = Object.values(mobileModules)[0] ?? null;
