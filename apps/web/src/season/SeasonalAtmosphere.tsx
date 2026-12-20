import { useMediaQuery } from '../lib/useMediaQuery';
import { useSeasonal } from './SeasonalProvider';
import { SeasonalParticles } from './SeasonalParticles';
import { SEASON_VISUALS } from './seasonal';

/**
 * The seasonal layer of the fixed backdrop. Sits behind all interface
 * content and is entirely non-interactive.
 */
export function SeasonalAtmosphere() {
  const { season, settings } = useSeasonal();
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  if (!settings.effectsEnabled) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className={`absolute inset-0 ${SEASON_VISUALS[season].tintClass}`} />
      <SeasonalParticles season={season} intensity={settings.intensity} reducedMotion={reducedMotion} />
      {season === 'rainy' && settings.intensity === 'high' && (
        <div className="vice-lightning-layer absolute inset-0 bg-electric-cyan" />
      )}
    </div>
  );
}
