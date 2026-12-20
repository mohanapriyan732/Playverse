import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SeasonIntensity, SeasonName } from '@playverse/shared';
import { SEASON_VISUALS } from '../season/seasonal';

let dotTexture: THREE.CanvasTexture | null = null;

function getDotTexture(): THREE.CanvasTexture {
  if (dotTexture) return dotTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.4, 'rgba(255,255,255,0.55)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  dotTexture = new THREE.CanvasTexture(canvas);
  return dotTexture;
}

const COUNTS: Record<SeasonIntensity, number> = { low: 24, medium: 48, high: 80 };

/**
 * Low-count seasonal particles inside the galaxy. They are decorative Points
 * with raycasting disabled, so planets, rings and labels stay clickable.
 */
export function SeasonalGalaxyParticles({
  season,
  intensity,
  reducedMotion,
  lowPower,
}: {
  season: SeasonName;
  intensity: SeasonIntensity;
  reducedMotion: boolean;
  lowPower: boolean;
}) {
  const points = useRef<THREE.Points>(null);
  const count = Math.max(8, Math.round(COUNTS[intensity] * (lowPower ? 0.5 : 1)));

  const { geometry, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const radius = 4 + Math.random() * 12;
      const angle = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
      speeds[i] = 0.2 + Math.random() * 0.7;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry: geo, speeds };
  }, [count]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const fallSpeed = season === 'rainy' ? 4 : season === 'summer' ? 0.35 : 1.1;

  useFrame((_, delta) => {
    if (reducedMotion || !points.current) return;
    const attribute = geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < count; i += 1) {
      let y = attribute.getY(i) - speeds[i]! * delta * fallSpeed;
      if (y < -8) y = 8;
      attribute.setY(i, y);
    }
    attribute.needsUpdate = true;
    points.current.rotation.y += delta * 0.01;
  });

  const visuals = SEASON_VISUALS[season];

  return (
    <points ref={points} geometry={geometry} raycast={() => {}}>
      <pointsMaterial
        map={getDotTexture()}
        color={visuals.glow}
        size={season === 'spring' || season === 'autumn' ? 0.17 : 0.11}
        transparent
        opacity={0.7}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}
