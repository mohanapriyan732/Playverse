import type { SeasonIntensity, SeasonName } from '@playverse/shared';

export interface SeasonVisuals {
  particleCounts: Record<SeasonIntensity, number>;
  palette: string[];
  /** Static tint layered over the Vice City backdrop. */
  tintClass: string;
  /** Subtle glow used by the 3D universe particles. */
  glow: string;
}

export const SEASON_VISUALS: Record<SeasonName, SeasonVisuals> = {
  winter: {
    particleCounts: { low: 26, medium: 50, high: 84 },
    palette: ['#E8F7FF', '#BFE9FF', '#7FD9FF'],
    tintClass: 'bg-gradient-to-b from-electric-cyan/10 via-transparent to-violet/10',
    glow: '#BFE9FF',
  },
  rainy: {
    particleCounts: { low: 32, medium: 64, high: 104 },
    palette: ['#FF9AD5', '#7FD9FF', '#C4B5FD'],
    tintClass: 'bg-gradient-to-b from-vice-pink/10 via-transparent to-electric-cyan/10',
    glow: '#7FD9FF',
  },
  spring: {
    particleCounts: { low: 22, medium: 42, high: 70 },
    palette: ['#FFB7D9', '#FF8FC7', '#D8B4FE'],
    tintClass: 'bg-gradient-to-b from-vice-pink/15 via-transparent to-violet/10',
    glow: '#FFB7D9',
  },
  autumn: {
    particleCounts: { low: 20, medium: 38, high: 62 },
    palette: ['#FF805D', '#F59E0B', '#FCA5A5', '#FBBF24'],
    tintClass: 'bg-gradient-to-b from-sunset-coral/15 via-transparent to-warning/10',
    glow: '#FFB37A',
  },
  summer: {
    particleCounts: { low: 20, medium: 36, high: 58 },
    palette: ['#FFD98A', '#FDE68A', '#FF805D'],
    tintClass: 'bg-gradient-to-b from-warning/10 via-transparent to-sunset-coral/15',
    glow: '#FFD98A',
  },
};
