import { useEffect, useRef } from 'react';
import type { SeasonIntensity, SeasonName } from '@playverse/shared';
import { SEASON_VISUALS } from './seasonal';

interface Particle {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  phase: number;
  spin: number;
  rotation: number;
  alpha: number;
  color: string;
}

/**
 * One canvas for every season. Counts are capped, the loop lives outside
 * React, and the tab pauses when hidden. The canvas never intercepts input.
 */
export function SeasonalParticles({
  season,
  intensity,
  reducedMotion,
  contained = false,
  density = 1,
}: {
  season: SeasonName;
  intensity: SeasonIntensity;
  reducedMotion: boolean;
  /** Size to the parent element instead of the viewport (for clipped hero use). */
  contained?: boolean;
  /** Scales the particle count down without changing the season's look. */
  density?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const visuals = SEASON_VISUALS[season];
    const count = Math.max(
      6,
      Math.round(visuals.particleCounts[intensity] * (isMobile ? 0.5 : 1) * density),
    );

    let width = window.innerWidth;
    let height = window.innerHeight;
    let raf = 0;
    let running = true;
    let particles: Particle[] = [];

    const rand = (min: number, max: number) => min + Math.random() * (max - min);
    const pickColor = () => visuals.palette[Math.floor(Math.random() * visuals.palette.length)]!;

    const make = (): Particle => {
      switch (season) {
        case 'rainy':
          return { x: rand(0, width), y: rand(0, height), size: rand(0.8, 2), speed: rand(9, 16), drift: -0.6, phase: rand(0, Math.PI * 2), spin: 0, rotation: 0, alpha: rand(0.12, 0.4), color: pickColor() };
        case 'winter':
          return { x: rand(0, width), y: rand(0, height), size: rand(1, 3.4), speed: rand(0.3, 0.95), drift: rand(-0.3, 0.3), phase: rand(0, Math.PI * 2), spin: 0, rotation: 0, alpha: rand(0.3, 0.8), color: pickColor() };
        case 'spring':
          return { x: rand(0, width), y: rand(0, height), size: rand(4, 9), speed: rand(0.28, 0.6), drift: rand(-0.5, 0.5), phase: rand(0, Math.PI * 2), spin: rand(-0.012, 0.012), rotation: rand(0, Math.PI * 2), alpha: rand(0.35, 0.8), color: pickColor() };
        case 'autumn':
          return { x: rand(0, width), y: rand(0, height), size: rand(5, 11), speed: rand(0.34, 0.72), drift: rand(-0.6, 0.6), phase: rand(0, Math.PI * 2), spin: rand(-0.022, 0.022), rotation: rand(0, Math.PI * 2), alpha: rand(0.35, 0.75), color: pickColor() };
        case 'summer':
        default:
          return { x: rand(0, width), y: rand(height * 0.35, height), size: rand(1, 2.6), speed: rand(0.06, 0.24), drift: rand(-0.2, 0.2), phase: rand(0, Math.PI * 2), spin: 0, rotation: 0, alpha: rand(0.25, 0.7), color: pickColor() };
      }
    };

    const draw = (particle: Particle, time: number) => {
      ctx.globalAlpha = particle.alpha;
      ctx.fillStyle = particle.color;
      ctx.strokeStyle = particle.color;

      if (season === 'rainy') {
        ctx.lineWidth = Math.max(0.6, particle.size * 0.7);
        ctx.beginPath();
        ctx.moveTo(particle.x, particle.y);
        ctx.lineTo(particle.x - 1.4, particle.y + 9 + particle.size * 4);
        ctx.stroke();
        return;
      }

      if (season === 'winter') {
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      if (season === 'spring') {
        ctx.save();
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rotation);
        ctx.beginPath();
        ctx.ellipse(0, 0, particle.size, particle.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      if (season === 'autumn') {
        ctx.save();
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rotation);
        ctx.beginPath();
        ctx.moveTo(0, -particle.size);
        ctx.quadraticCurveTo(particle.size * 0.8, 0, 0, particle.size);
        ctx.quadraticCurveTo(-particle.size * 0.8, 0, 0, -particle.size);
        ctx.fill();
        ctx.restore();
        return;
      }

      // Summer fireflies breathe softly.
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.0015 + particle.phase));
      ctx.globalAlpha = particle.alpha * glow;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    };

    const update = (particle: Particle, time: number, wind: number) => {
      const sway = season === 'spring' || season === 'autumn' ? 0.8 : 0.25;
      particle.x += particle.drift + Math.sin(time * 0.0006 + particle.phase) * sway + wind;
      particle.y += particle.speed;
      particle.rotation += particle.spin;

      if (particle.y > height + 24) {
        particle.y = -24;
        particle.x = Math.random() * width;
      }
      if (particle.x < -30) particle.x = width + 20;
      else if (particle.x > width + 30) particle.x = -20;
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      for (const particle of particles) draw(particle, 0);
    };

    const resize = () => {
      const bounds = contained
        ? canvas.parentElement?.getBoundingClientRect()
        : null;
      width = Math.max(1, Math.round(bounds?.width ?? window.innerWidth));
      height = Math.max(1, Math.round(bounds?.height ?? window.innerHeight));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = Array.from({ length: count }, make);
      if (reducedMotion) drawStatic();
    };

    const frame = (time: number) => {
      if (!running) return;
      ctx.clearRect(0, 0, width, height);
      const wind = Math.sin(time * 0.0002) * 0.35;
      for (const particle of particles) {
        update(particle, time, wind);
        draw(particle, time);
      }
      raf = requestAnimationFrame(frame);
    };

    resize();
    window.addEventListener('resize', resize);
    const onVisibility = () => {
      running = !document.hidden;
      cancelAnimationFrame(raf);
      if (running) raf = requestAnimationFrame(frame);
    };
    document.addEventListener('visibilitychange', onVisibility);

    if (!reducedMotion) raf = requestAnimationFrame(frame);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [season, intensity, reducedMotion, contained, density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 block h-full w-full"
    />
  );
}
