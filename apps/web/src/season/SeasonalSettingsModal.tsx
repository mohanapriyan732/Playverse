import { useEffect, useState } from 'react';
import {
  MONTH_LABELS,
  REGION_MONTH_MAPS,
  REGION_PROFILE_LABELS,
  REGION_PROFILES,
  SEASON_ICONS,
  SEASON_INTENSITIES,
  SEASON_LABELS,
  SEASONS,
  type RegionProfile,
  type SeasonIntensity,
  type SeasonName,
  type UpdateSeasonalSettingsInput,
} from '@playverse/shared';
import { useMediaQuery } from '../lib/useMediaQuery';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';
import { Button, Select } from '../components/ui';
import { useSeasonal } from './SeasonalProvider';

export function SeasonalSettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, season, isSaving, updateSettings } = useSeasonal();
  const toast = useToast();
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [monthDraft, setMonthDraft] = useState(settings.monthMap);

  useEffect(() => {
    setMonthDraft(settings.monthMap);
  }, [settings.monthMap]);

  const save = async (patch: UpdateSeasonalSettingsInput) => {
    try {
      await updateSettings(patch);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save atmosphere settings.', 'error');
    }
  };

  const calendarDirty = MONTH_LABELS.some(
    (_, index) => monthDraft[String(index + 1)] !== settings.monthMap[String(index + 1)],
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Atmosphere & Seasons"
      description="Seasonal effects layered over PLAYVERSE. Preferences are saved to your account."
      size="lg"
      footer={
        <>
          <span className="mr-auto font-label text-label-sm text-on-surface-variant" aria-live="polite">
            {isSaving ? 'Saving…' : 'Saved to your account'}
          </span>
          <Button variant="ghost" onClick={() => void save({
            seasonMode: 'auto',
            seasonOverride: null,
            effectsEnabled: true,
            intensity: 'medium',
            regionProfile: 'northern',
            monthMap: REGION_MONTH_MAPS.northern,
          })}>
            Reset defaults
          </Button>
          <Button onClick={onClose}>Done</Button>
        </>
      }
    >
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex items-center gap-2 rounded-lg border border-electric-cyan/30 bg-surface-container-low p-gutter-sm">
          <span className="material-symbols-outlined text-headline-md text-electric-cyan" aria-hidden="true">
            {SEASON_ICONS[season]}
          </span>
          <div>
            <p className="font-label text-label-md text-on-surface">
              Now showing: {SEASON_LABELS[season]}
            </p>
            <p className="font-body text-label-sm text-on-surface-variant">
              {settings.seasonMode === 'auto'
                ? `Automatic · ${REGION_PROFILE_LABELS[settings.regionProfile]}`
                : 'Manual selection'}
              {!settings.effectsEnabled ? ' · effects disabled' : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <button
            type="button"
            role="switch"
            aria-checked={settings.effectsEnabled}
            onClick={() => void save({ effectsEnabled: !settings.effectsEnabled })}
            className="flex items-center gap-gutter-sm"
          >
            <span
              className={`relative h-5 w-9 rounded-full border transition-colors ${
                settings.effectsEnabled ? 'border-vice-pink bg-vice-pink' : 'border-outline-variant bg-surface-container-highest'
              }`}
              aria-hidden="true"
            >
              <span
                className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-on-surface transition-all ${
                  settings.effectsEnabled ? 'left-[18px]' : 'left-0.5'
                }`}
              />
            </span>
            <span className="font-label text-label-md text-on-surface">Seasonal effects</span>
          </button>

          <div className="flex items-center gap-1 rounded-full border border-outline-variant p-1" role="group" aria-label="Season mode">
            <button
              type="button"
              aria-pressed={settings.seasonMode === 'auto'}
              onClick={() => void save({ seasonMode: 'auto', seasonOverride: null })}
              className={`rounded-full px-gutter-md py-1 font-label text-label-md transition-colors ${settings.seasonMode === 'auto' ? 'bg-vice-pink text-on-vice-pink' : 'text-on-surface-variant hover:text-on-surface'}`}
            >
              Automatic
            </button>
            <button
              type="button"
              aria-pressed={settings.seasonMode === 'manual'}
              onClick={() =>
                void save({ seasonMode: 'manual', seasonOverride: settings.seasonOverride ?? season })
              }
              className={`rounded-full px-gutter-md py-1 font-label text-label-md transition-colors ${settings.seasonMode === 'manual' ? 'bg-vice-pink text-on-vice-pink' : 'text-on-surface-variant hover:text-on-surface'}`}
            >
              Manual
            </button>
          </div>
        </div>

        <section className="flex flex-col gap-gutter-sm">
          <h3 className="font-headline text-title-md text-vice-pink">Preview a season</h3>
          <div className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-5">
            {SEASONS.map((value) => {
              const active = settings.seasonMode === 'manual' && settings.seasonOverride === value;
              const isLive = season === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => void save({ seasonMode: 'manual', seasonOverride: value })}
                  className={`flex flex-col items-center gap-1 rounded-lg border p-gutter-sm transition-colors duration-state-change ${
                    active
                      ? 'border-vice-pink bg-primary-container/60 text-on-primary-container'
                      : 'border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-vice-pink hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    {SEASON_ICONS[value]}
                  </span>
                  <span className="font-label text-label-sm">{SEASON_LABELS[value]}</span>
                  <span className={`font-label text-label-sm ${isLive ? 'text-electric-cyan' : 'text-transparent'}`}>
                    live
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <h3 className="font-headline text-title-md text-vice-pink">Effect intensity</h3>
          <div className="flex items-center gap-1 rounded-full border border-outline-variant p-1" role="group" aria-label="Effect intensity">
            {SEASON_INTENSITIES.map((value: SeasonIntensity) => (
              <button
                key={value}
                type="button"
                aria-pressed={settings.intensity === value}
                onClick={() => void save({ intensity: value })}
                className={`rounded-full px-gutter-md py-1 font-label text-label-md capitalize transition-colors ${settings.intensity === value ? 'bg-vice-pink text-on-vice-pink' : 'text-on-surface-variant hover:text-on-surface'}`}
              >
                {value}
              </button>
            ))}
          </div>
        </div>

        <section className="flex flex-col gap-gutter-sm border-t border-outline-variant pt-gutter-md">
          <h3 className="font-headline text-title-md text-vice-pink">Regional calendar</h3>
          <label className="flex flex-col gap-1 sm:max-w-sm">
            <span className="font-label text-label-md text-on-surface-variant">Calendar preset</span>
            <Select
              value={settings.regionProfile}
              onChange={(event) => void save({ regionProfile: event.target.value as RegionProfile })}
              aria-label="Regional seasonal calendar"
            >
              {REGION_PROFILES.map((profile) => (
                <option key={profile} value={profile}>
                  {REGION_PROFILE_LABELS[profile]}
                </option>
              ))}
            </Select>
          </label>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {MONTH_LABELS.map((label, index) => {
              const key = String(index + 1);
              return (
                <label key={key} className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">{label}</span>
                  <Select
                    value={monthDraft[key] ?? 'winter'}
                    onChange={(event) =>
                      setMonthDraft((draft) => ({ ...draft, [key]: event.target.value as SeasonName }))
                    }
                    className="py-1"
                    aria-label={`Season for ${label}`}
                  >
                    {SEASONS.map((value) => (
                      <option key={value} value={value}>
                        {SEASON_LABELS[value]}
                      </option>
                    ))}
                  </Select>
                </label>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <p className="font-body text-label-sm text-on-surface-variant">
              Used by Automatic mode. Manual selection always overrides this calendar.
            </p>
            <Button
              variant="secondary"
              disabled={!calendarDirty || isSaving}
              onClick={() => void save({ monthMap: monthDraft })}
            >
              Apply calendar
            </Button>
          </div>
        </section>

        {reducedMotion && (
          <p className="rounded-md border border-outline-variant bg-surface-container-low p-gutter-sm font-body text-body-md text-on-surface-variant">
            Your device requests reduced motion, so particles stay static and loops are paused.
          </p>
        )}
      </div>
    </Modal>
  );
}
