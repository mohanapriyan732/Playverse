import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_SEASONAL_SETTINGS,
  REGION_MONTH_MAPS,
  resolveSeason,
  type SeasonName,
  type SeasonalSettings,
  type UpdateSeasonalSettingsInput,
} from '@playverse/shared';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';

interface SeasonalContextValue {
  settings: SeasonalSettings;
  season: SeasonName;
  isLoading: boolean;
  isSaving: boolean;
  updateSettings: (patch: UpdateSeasonalSettingsInput) => Promise<void>;
}

const SeasonalContext = createContext<SeasonalContextValue>({
  settings: DEFAULT_SEASONAL_SETTINGS,
  season: resolveSeason(DEFAULT_SEASONAL_SETTINGS),
  isLoading: false,
  isSaving: false,
  updateSettings: async () => {},
});

function applyOptimistic(
  settings: SeasonalSettings,
  patch: UpdateSeasonalSettingsInput,
): SeasonalSettings {
  const next: SeasonalSettings = { ...settings, ...patch };
  if (patch.regionProfile && !patch.monthMap) {
    next.monthMap = REGION_MONTH_MAPS[patch.regionProfile];
  }
  if (patch.seasonMode === 'manual' && !next.seasonOverride) {
    next.seasonOverride = resolveSeason(settings);
  }
  return next;
}

export function SeasonalProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState<SeasonalSettings>(DEFAULT_SEASONAL_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    if (!user) {
      setSettings(DEFAULT_SEASONAL_SETTINGS);
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    api
      .get<{ settings: SeasonalSettings }>('/settings/season')
      .then((data) => {
        if (!cancelled) setSettings(data.settings);
      })
      .catch(() => {
        if (!cancelled) setSettings(DEFAULT_SEASONAL_SETTINGS);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const updateSettings = useCallback(async (patch: UpdateSeasonalSettingsInput) => {
    const previous = settingsRef.current;
    setSettings(applyOptimistic(previous, patch));
    setIsSaving(true);
    try {
      const data = await api.patch<{ settings: SeasonalSettings }>('/settings/season', patch);
      setSettings(data.settings);
    } catch (error) {
      setSettings(previous);
      throw error;
    } finally {
      setIsSaving(false);
    }
  }, []);

  const season = useMemo(() => resolveSeason(settings), [settings]);

  const value = useMemo(
    () => ({ settings, season, isLoading, isSaving, updateSettings }),
    [settings, season, isLoading, isSaving, updateSettings],
  );

  return <SeasonalContext.Provider value={value}>{children}</SeasonalContext.Provider>;
}

export function useSeasonal(): SeasonalContextValue {
  return useContext(SeasonalContext);
}
