import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import {
  DEFAULT_SEASONAL_SETTINGS,
  REGION_MONTH_MAPS,
  REGION_PROFILES,
  SEASON_INTENSITIES,
  SEASON_MODES,
  SEASONS,
  updateSeasonalSettingsSchema,
  type MonthMap,
  type RegionProfile,
  type SeasonalSettings,
} from '@playverse/shared';
import { requireUser } from '../auth/session.js';
import { db } from '../db/index.js';
import { userSettings } from '../db/schema.js';

function isOneOf<T extends string>(values: readonly T[], value: string | null): value is T {
  return value !== null && (values as readonly string[]).includes(value);
}

function toDto(row: typeof userSettings.$inferSelect): SeasonalSettings {
  const regionProfile: RegionProfile = isOneOf(REGION_PROFILES, row.regionProfile)
    ? row.regionProfile
    : 'northern';
  const storedMap = (row.monthMap ?? {}) as MonthMap;
  const monthMap: MonthMap =
    Object.keys(storedMap).length === 12 ? storedMap : REGION_MONTH_MAPS[regionProfile];

  return {
    seasonMode: isOneOf(SEASON_MODES, row.seasonMode) ? row.seasonMode : 'auto',
    seasonOverride: isOneOf(SEASONS, row.seasonOverride) ? row.seasonOverride : null,
    effectsEnabled: row.effectsEnabled,
    intensity: isOneOf(SEASON_INTENSITIES, row.intensity) ? row.intensity : 'medium',
    regionProfile,
    monthMap,
  };
}

async function getOrCreateSettings(userId: string): Promise<SeasonalSettings> {
  const existing = (
    await db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1)
  )[0];
  if (existing) return toDto(existing);

  await db
    .insert(userSettings)
    .values({
      userId,
      seasonMode: DEFAULT_SEASONAL_SETTINGS.seasonMode,
      seasonOverride: DEFAULT_SEASONAL_SETTINGS.seasonOverride,
      effectsEnabled: DEFAULT_SEASONAL_SETTINGS.effectsEnabled,
      intensity: DEFAULT_SEASONAL_SETTINGS.intensity,
      regionProfile: DEFAULT_SEASONAL_SETTINGS.regionProfile,
      monthMap: DEFAULT_SEASONAL_SETTINGS.monthMap,
    })
    .onConflictDoNothing();

  const created = (
    await db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1)
  )[0];
  return created ? toDto(created) : DEFAULT_SEASONAL_SETTINGS;
}

export async function settingsRoutes(app: FastifyInstance) {
  app.get('/season', async (request) => {
    const user = await requireUser(request);
    return { settings: await getOrCreateSettings(user.id) };
  });

  app.patch('/season', async (request) => {
    const user = await requireUser(request);
    const input = updateSeasonalSettingsSchema.parse(request.body);
    const current = await getOrCreateSettings(user.id);

    const regionProfile = input.regionProfile ?? current.regionProfile;
    const monthMap =
      input.monthMap ?? (input.regionProfile ? REGION_MONTH_MAPS[regionProfile] : current.monthMap);

    const next: SeasonalSettings = {
      ...current,
      ...input,
      regionProfile,
      monthMap,
    };

    await db
      .update(userSettings)
      .set({
        seasonMode: next.seasonMode,
        seasonOverride: next.seasonOverride,
        effectsEnabled: next.effectsEnabled,
        intensity: next.intensity,
        regionProfile: next.regionProfile,
        monthMap: next.monthMap,
        updatedAt: new Date(),
      })
      .where(eq(userSettings.userId, user.id));

    return { settings: next };
  });
}
