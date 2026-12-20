import { useEffect, useRef } from 'react';
import { SeasonalAtmosphere } from '../season/SeasonalAtmosphere';

/**
 * Fixed Vice City backdrop: neon blooms, distant skyline, wet-asphalt glow,
 * ambient cursor light and neon rain. Purely decorative.
 */
export function Atmosphere() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const glow = glowRef.current;
    if (!glow) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const onMove = (event: PointerEvent) => {
      glow.style.left = `${event.clientX}px`;
      glow.style.top = `${event.clientY}px`;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div className="absolute -left-24 -top-36 h-[460px] w-[460px] rounded-full bg-vice-pink opacity-20 blur-3xl" />
      <div className="absolute -right-28 top-1/4 h-[420px] w-[420px] rounded-full bg-sunset-coral opacity-15 blur-3xl" />
      <div className="absolute left-1/3 top-2/3 h-96 w-96 rounded-full bg-violet opacity-10 blur-3xl" />

      <div
        ref={glowRef}
        className="hidden h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-vice-pink opacity-15 blur-3xl transition-transform duration-orbital-drift md:block"
      />

      <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-primary-container/35 via-surface/20 to-transparent" />
      <div className="absolute bottom-4 left-1/4 h-16 w-96 rounded-full bg-vice-pink opacity-20 blur-2xl" />
      <div className="absolute bottom-2 right-1/4 h-16 w-80 rounded-full bg-sunset-coral opacity-15 blur-2xl" />

      <svg
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-36 w-full fill-primary-container text-primary-container opacity-15"
      >
        <path d="M0,160 L0,115 L38,115 L38,78 L68,78 L68,108 L105,108 L105,52 L145,52 L145,96 L185,96 L185,68 L220,68 L220,120 L275,120 L275,40 L315,40 L315,88 L360,88 L360,112 L420,112 L420,64 L465,64 L465,102 L525,102 L525,35 L568,35 L568,94 L620,94 L620,118 L690,118 L690,56 L735,56 L735,98 L795,98 L795,74 L840,74 L840,112 L910,112 L910,44 L958,44 L958,96 L1020,96 L1020,66 L1075,66 L1075,108 L1145,108 L1145,48 L1195,48 L1195,92 L1260,92 L1260,72 L1315,72 L1315,114 L1380,114 L1380,84 L1440,84 L1440,160 Z" />
      </svg>

      <SeasonalAtmosphere />
    </div>
  );
}
