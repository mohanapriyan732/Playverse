import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import type { AnimeRecord, SeasonIntensity, SeasonName } from '@playverse/shared';
import {
  ANIME_SYSTEMS,
  buildAnimeGalaxyLayout,
  type AnimeGalaxyEntry,
  type AnimeOrbitalSystem,
} from './animeGalaxy';
import { getPlanetTextures } from './planetTextures';
import { SeasonalGalaxyParticles } from './SeasonalGalaxyParticles';
import { SEASON_VISUALS } from '../season/seasonal';

type ControlsLike = { target: THREE.Vector3; update: () => void };
const CENTER = new THREE.Vector3(0, 0, 0);
const HOME_CAMERA = new THREE.Vector3(0, 12, 26);

/* ------------------------------------------------------------------ */
/* Shared soft glow texture (same as the game universe)                */
/* ------------------------------------------------------------------ */

let glowTexture: THREE.CanvasTexture | null = null;

function getGlowTexture(): THREE.CanvasTexture {
  if (glowTexture) return glowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  gradient.addColorStop(0.6, 'rgba(255,255,255,0.12)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  glowTexture = new THREE.CanvasTexture(canvas);
  return glowTexture;
}

function Glow({ color, scale, opacity }: { color: string; scale: number; opacity: number }) {
  const texture = useMemo(getGlowTexture, []);
  return (
    <sprite scale={[scale, scale, 1]}>
      <spriteMaterial
        map={texture}
        color={color}
        transparent
        opacity={opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        fog={false}
      />
    </sprite>
  );
}

/* ------------------------------------------------------------------ */
/* Nebulae and deep space                                              */
/* ------------------------------------------------------------------ */

interface Cloud {
  position: [number, number, number];
  color: string;
  scale: [number, number];
  opacity: number;
}

const CLOUDS: Cloud[] = [
  { position: [-14, 6, -18], color: '#FF3CAC', scale: [36, 22], opacity: 0.2 },
  { position: [13, -5, -14], color: '#8B5CF6', scale: [32, 19], opacity: 0.17 },
  { position: [0, 11, -24], color: '#00D9FF', scale: [28, 15], opacity: 0.12 },
  { position: [-7, -8, -10], color: '#8B5CF6', scale: [24, 14], opacity: 0.14 },
  { position: [17, 8, -20], color: '#FF805D', scale: [20, 12], opacity: 0.1 },
  { position: [-18, -3, 4], color: '#FF3CAC', scale: [18, 11], opacity: 0.09 },
  { position: [5, -10, -22], color: '#00D9FF', scale: [22, 13], opacity: 0.1 },
  { position: [22, 2, -8], color: '#8B5CF6', scale: [16, 10], opacity: 0.12 },
  { position: [-4, 3, -30], color: '#FF3CAC', scale: [40, 20], opacity: 0.08 },
  { position: [8, 12, -12], color: '#00D9FF', scale: [14, 9], opacity: 0.1 },
  { position: [-22, 8, -10], color: '#FF805D', scale: [16, 8], opacity: 0.08 },
  { position: [0, -4, 10], color: '#8B5CF6', scale: [18, 10], opacity: 0.07 },
];

function NebulaClouds({ lowPower, reducedMotion }: { lowPower: boolean; reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null);
  const texture = useMemo(getGlowTexture, []);
  const clouds = lowPower ? CLOUDS.slice(0, 6) : CLOUDS;

  useFrame((_, delta) => {
    if (!reducedMotion && group.current) group.current.rotation.y += delta * 0.004;
  });

  return (
    <group ref={group}>
      {clouds.map((cloud, index) => (
        <sprite key={index} position={cloud.position} scale={[cloud.scale[0], cloud.scale[1], 1]}>
          <spriteMaterial
            map={texture}
            color={cloud.color}
            transparent
            opacity={cloud.opacity * 1.6}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
          />
        </sprite>
      ))}
      <sprite position={[-26, 14, -34]} scale={[12, 3.2, 1]}>
        <spriteMaterial map={texture} color="#C4B5FD" transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </sprite>
      <sprite position={[28, -12, -38]} scale={[8, 2.4, 1]}>
        <spriteMaterial map={texture} color="#00D9FF" transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </sprite>
    </group>
  );
}

function DustField({ count, reducedMotion }: { count: number; reducedMotion: boolean }) {
  const points = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const radius = 6 + Math.random() * 24;
      const angle = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [count]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    if (!reducedMotion && points.current) points.current.rotation.y += delta * 0.012;
  });

  return (
    <points ref={points} geometry={geometry}>
      <pointsMaterial
        size={0.035}
        color="#FF9AD5"
        transparent
        opacity={0.55}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function AsteroidBelt({
  system,
  count,
  reducedMotion,
}: {
  system: AnimeOrbitalSystem;
  count: number;
  reducedMotion: boolean;
}) {
  const points = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const radius = (system.rings[0] + system.rings[1]) / 2;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const distance = radius + (Math.random() - 0.5) * 0.7;
      positions[i * 3] = Math.cos(angle) * distance;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 0.14;
      positions[i * 3 + 2] = Math.sin(angle) * distance;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [count, system]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    if (!reducedMotion && points.current) points.current.rotation.y += delta * 0.018;
  });

  return (
    <points ref={points} geometry={geometry} position={system.center}>
      <pointsMaterial
        size={0.055}
        color="#9CA3AF"
        transparent
        opacity={0.45}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/* Orbital systems and core                                            */
/* ------------------------------------------------------------------ */

function OrbitalPaths({
  system,
  entries,
  activeId,
}: {
  system: AnimeOrbitalSystem;
  entries: AnimeGalaxyEntry[];
  activeId: string | null;
}) {
  return (
    <group position={system.center}>
      {entries.map((entry) => {
        const active = entry.item.id === activeId;
        return (
          <mesh key={entry.item.id} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[entry.orbitRadius - (active ? 0.014 : 0.008), entry.orbitRadius + (active ? 0.014 : 0.008), 128]} />
            <meshBasicMaterial
              color={entry.identity.atmosphere}
              transparent
              opacity={active ? 0.34 : 0.16}
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        );
      })}
      <Html position={[0, 1.2, 0]} center distanceFactor={26} className="pointer-events-none">
        <span className="whitespace-nowrap font-label text-[10px] tracking-[0.3em] text-electric-cyan/80">
          {system.label}
        </span>
      </Html>
    </group>
  );
}

function SystemCore({
  system,
  primary,
  reducedMotion,
}: {
  system: AnimeOrbitalSystem;
  primary: boolean;
  reducedMotion: boolean;
}) {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!mesh.current || reducedMotion) return;
    mesh.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 1.2) * 0.1);
  });
  return (
    <group position={system.center}>
      <mesh ref={mesh}>
        <icosahedronGeometry args={[primary ? 0.42 : 0.26, 1]} />
        <meshBasicMaterial color="#FFD7F0" />
      </mesh>
      <Glow color="#FF3CAC" scale={primary ? 5.5 : 3.4} opacity={primary ? 0.45 : 0.3} />
      <pointLight color="#FF3CAC" intensity={primary ? 5 : 3} distance={primary ? 12 : 9} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Planets                                                             */
/* ------------------------------------------------------------------ */

function AnimePlanet({
  entry,
  selected,
  hovered,
  onHover,
  onSelect,
  reducedMotion,
  positions,
}: {
  entry: AnimeGalaxyEntry;
  selected: boolean;
  hovered: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  reducedMotion: boolean;
  positions: React.RefObject<Map<string, THREE.Vector3>>;
}) {
  const { item, position, size, identity, center, orbitRadius, angularSpeed, spinSpeed } = entry;
  const groupRef = useRef<THREE.Group>(null);
  const surfaceRef = useRef<THREE.Mesh>(null);
  const cloudRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const moonRef = useRef<THREE.Mesh>(null);
  const markerRef = useRef<THREE.Mesh>(null);
  const orbitAngle = useRef(entry.angle);

  const textures = useMemo(() => getPlanetTextures(item, identity), [item, identity]);

  // Publish the live position so the camera can keep tracking a planet while it orbits.
  useEffect(() => {
    const node = groupRef.current;
    if (!node) return;
    positions.current?.set(item.id, node.position);
    return () => {
      positions.current?.delete(item.id);
    };
  }, [item.id, positions]);

  // If the layout is recomputed, restart from the new orbit parameters.
  useEffect(() => {
    orbitAngle.current = entry.angle;
    if (groupRef.current) groupRef.current.position.set(...entry.position);
  }, [entry]);

  const planLine = useMemo(() => {
    if (item.status !== 'plan') return null;
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 96; i += 1) {
      const angle = (i / 96) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(angle) * size * 2, 0, Math.sin(angle) * size * 2));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(
      geometry,
      new THREE.LineDashedMaterial({
        color: '#C4B5FD',
        dashSize: 0.12,
        gapSize: 0.12,
        transparent: true,
        opacity: 0.7,
      }),
    );
    line.computeLineDistances();
    line.rotation.x = -Math.PI / 2;
    return line;
  }, [item.status, size]);

  useEffect(
    () => () => {
      if (!planLine) return;
      planLine.geometry.dispose();
      (planLine.material as THREE.Material).dispose();
    },
    [planLine],
  );

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (group) {
      const target = selected ? 1.3 : hovered ? 1.15 : 1;
      group.scale.setScalar(THREE.MathUtils.lerp(group.scale.x, target, 0.15));
      if (!reducedMotion) {
        orbitAngle.current += delta * angularSpeed;
        const angle = orbitAngle.current;
        group.position.set(
          center[0] + Math.cos(angle) * orbitRadius,
          center[1],
          center[2] + Math.sin(angle) * orbitRadius,
        );
      }
    }
    if (reducedMotion) return;

    if (surfaceRef.current) surfaceRef.current.rotation.y += delta * spinSpeed;
    if (cloudRef.current) cloudRef.current.rotation.y += delta * spinSpeed * 1.5;
    if (ringRef.current) ringRef.current.rotation.z += delta * 0.25;
    if (markerRef.current) markerRef.current.rotation.y += delta * 0.8;

    if (moonRef.current) {
      const angle = state.clock.elapsedTime * 0.7;
      moonRef.current.position.set(
        Math.cos(angle) * size * 2.6,
        Math.sin(angle * 0.8) * 0.18,
        Math.sin(angle) * size * 2.6,
      );
    }
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh ref={surfaceRef}>
        <sphereGeometry args={[size, 48, 48]} />
        <meshStandardMaterial
          map={textures.map}
          bumpMap={textures.bump}
          bumpScale={0.06}
          roughness={0.72}
          metalness={0.08}
          emissive={selected ? identity.atmosphere : '#000000'}
          emissiveIntensity={selected ? 0.12 : 0}
        />
      </mesh>

      {textures.clouds && (
        <mesh ref={cloudRef} scale={1.02}>
          <sphereGeometry args={[size, 32, 32]} />
          <meshStandardMaterial
            map={textures.clouds}
            transparent
            opacity={0.35}
            depthWrite={false}
            roughness={1}
          />
        </mesh>
      )}

      {/* atmospheric rim */}
      <mesh scale={1.14}>
        <sphereGeometry args={[size, 32, 32]} />
        <meshBasicMaterial
          color={identity.atmosphere}
          transparent
          opacity={item.status === 'plan' ? 0.08 : 0.18}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* selection / hover outline */}
      {(selected || hovered) && (
        <mesh scale={1.24}>
          <sphereGeometry args={[size, 24, 24]} />
          <meshBasicMaterial
            color={selected ? '#FF3CAC' : '#00D9FF'}
            wireframe
            transparent
            opacity={selected ? 0.3 : 0.16}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* generous invisible hit target */}
      <mesh
        onClick={(event) => {
          event.stopPropagation();
          onSelect(item.id);
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          onHover(item.id);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          onHover(null);
          document.body.style.cursor = '';
        }}
      >
        <sphereGeometry args={[Math.max(size * 1.8, 0.52), 16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* status identities, shape-based as well as colour-based */}
      {item.status === 'completed' && (
        <>
          <mesh rotation={[Math.PI / 2.4, 0.3, 0]}>
            <ringGeometry args={[size * 1.7, size * 1.78, 64]} />
            <meshBasicMaterial
              color="#FFD166"
              transparent
              opacity={0.7}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh rotation={[Math.PI / 1.8, -0.4, 0.5]}>
            <ringGeometry args={[size * 2.0, size * 2.05, 64]} />
            <meshBasicMaterial
              color="#FFD166"
              transparent
              opacity={0.35}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <Glow color="#FFD166" scale={size * 7} opacity={0.4} />
        </>
      )}

      {item.status === 'watching' && (
        <>
          <mesh ref={ringRef} rotation={[Math.PI / 2.2, 0.2, 0]}>
            <ringGeometry args={[size * 1.6, size * 1.75, 64]} />
            <meshBasicMaterial
              color="#00D9FF"
              transparent
              opacity={0.65}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2.8, -0.4, 0.3]}>
            <ringGeometry args={[size * 2.1, size * 2.16, 64]} />
            <meshBasicMaterial
              color="#FF3CAC"
              transparent
              opacity={0.3}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh ref={moonRef}>
            <sphereGeometry args={[size * 0.16, 12, 12]} />
            <meshStandardMaterial color="#AEECFF" emissive="#00D9FF" emissiveIntensity={0.6} />
          </mesh>
        </>
      )}

      {planLine && <primitive object={planLine} />}

      {item.needsReview && (
        <mesh ref={markerRef} position={[0, size + 0.45, 0]}>
          <octahedronGeometry args={[0.11, 0]} />
          <meshBasicMaterial color="#F4F2FF" />
        </mesh>
      )}

      {(selected || hovered) && (
        <Html center position={[0, size + 0.75, 0]} distanceFactor={11} className="pointer-events-none">
          <div className="whitespace-nowrap rounded-full border border-vice-pink/70 bg-surface/90 px-2.5 py-1 font-label text-[11px] text-on-surface shadow-lg backdrop-blur">
            {item.title}
          </div>
        </Html>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Camera focus                                                        */
/* ------------------------------------------------------------------ */

function FocusController({
  targetId,
  positions,
  overview,
  controls,
}: {
  targetId: string | null;
  positions: React.RefObject<Map<string, THREE.Vector3>>;
  overview: boolean;
  controls: React.RefObject<ControlsLike | null>;
}) {
  const { camera } = useThree();
  const approachOffset = useRef<THREE.Vector3 | null>(null);
  const focusing = useRef<string | null>(null);
  const returningHome = useRef(true);
  const delta = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const control = controls.current;
    if (!control) return;
    const live = !overview && targetId ? positions.current?.get(targetId) ?? null : null;

    if (!live) {
      approachOffset.current = null;
      focusing.current = null;
      control.target.lerp(CENTER, 0.055);
      // Fly the camera home once, then leave it parked on the static overview.
      if (returningHome.current) {
        camera.position.lerp(HOME_CAMERA, 0.045);
        if (camera.position.distanceTo(HOME_CAMERA) < 0.05) returningHome.current = false;
      }
      control.update();
      return;
    }

    returningHome.current = true;
    if (focusing.current !== targetId) {
      focusing.current = targetId;
      const offset = camera.position.clone().sub(control.target);
      if (offset.length() < 0.5) offset.set(0, 3, 8);
      offset.setLength(THREE.MathUtils.clamp(offset.length(), 4, 7.5));
      approachOffset.current = offset;
    }

    if (approachOffset.current) {
      control.target.lerp(live, 0.08);
      delta.copy(live).add(approachOffset.current);
      camera.position.lerp(delta, 0.06);
      if (control.target.distanceTo(live) < 0.08) approachOffset.current = null;
    } else {
      // Keep the focused planet centred while it orbits; the camera shifts with it so
      // dragging or zooming around the moving planet still works.
      delta.copy(live).sub(control.target);
      control.target.add(delta);
      camera.position.add(delta);
    }
    control.update();
  });

  return null;
}

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

export interface AnimeGalaxySceneProps {
  anime: AnimeRecord[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  reducedMotion: boolean;
  overview?: boolean;
  lowPower?: boolean;
  season?: SeasonName | null;
  seasonIntensity?: SeasonIntensity;
}

export default function AnimeGalaxyScene({
  anime,
  selectedId,
  onSelect,
  reducedMotion,
  overview = true,
  lowPower = false,
  season = null,
  seasonIntensity = 'medium',
}: AnimeGalaxySceneProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const controlsRef = useRef<ControlsLike | null>(null);
  const planetPositions = useRef(new Map<string, THREE.Vector3>());

  const layout = useMemo(() => buildAnimeGalaxyLayout(anime), [anime]);
  const populatedSystems = useMemo(
    () =>
      ANIME_SYSTEMS.map((system, index) => ({
        system,
        index,
        entries: layout.filter((entry) => entry.systemIndex === index),
      })).filter((item) => item.entries.length > 0),
    [layout],
  );

  return (
    <Canvas
      dpr={lowPower ? [1, 1.25] : [1, 1.75]}
      camera={{ position: [0, 12, 26], fov: 55 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onPointerMissed={() => onSelect('')}
    >
      <color attach="background" args={['#080817']} />
      <fog attach="fog" args={['#080817', 35, 85]} />

      <ambientLight intensity={0.55} color="#8B5CF6" />
      <directionalLight position={[12, 16, 10]} intensity={3.2} color="#FFF1F8" />
      <pointLight position={[-12, -6, -8]} intensity={110} color="#00D9FF" distance={60} />
      <pointLight position={[0, 8, 4]} intensity={60} color="#8B5CF6" distance={40} />

      <NebulaClouds lowPower={lowPower} reducedMotion={reducedMotion} />
      <DustField count={lowPower ? 260 : 700} reducedMotion={reducedMotion} />
      <Stars
        radius={95}
        depth={55}
        count={lowPower ? 2400 : 5200}
        factor={4}
        saturation={0.45}
        fade
        speed={reducedMotion ? 0 : 0.35}
      />

      {season && (
        <>
          <pointLight color={SEASON_VISUALS[season].glow} intensity={season === 'summer' ? 45 : 30} distance={30} position={[0, 4, 6]} />
          <SeasonalGalaxyParticles
            season={season}
            intensity={seasonIntensity}
            reducedMotion={reducedMotion}
            lowPower={lowPower}
          />
        </>
      )}

      {populatedSystems.map(({ system, entries }) => (
        <OrbitalPaths
          key={system.label}
          system={system}
          entries={entries}
          activeId={selectedId ?? hoveredId}
        />
      ))}
      {populatedSystems.map(({ system, index }) => (
        <SystemCore
          key={`core-${system.label}`}
          system={system}
          primary={index === 0}
          reducedMotion={reducedMotion}
        />
      ))}
      {populatedSystems.map(({ system }) => (
        <AsteroidBelt
          key={`belt-${system.label}`}
          system={system}
          count={lowPower ? 50 : 100}
          reducedMotion={reducedMotion}
        />
      ))}

      {layout.map((entry) => (
        <AnimePlanet
          key={entry.item.id}
          entry={entry}
          selected={entry.item.id === selectedId}
          hovered={entry.item.id === hoveredId}
          onHover={setHoveredId}
          onSelect={(id) => onSelect(id === selectedId ? '' : id)}
          reducedMotion={reducedMotion}
          positions={planetPositions}
        />
      ))}

      <FocusController
        targetId={overview ? null : selectedId}
        positions={planetPositions}
        overview={overview}
        controls={controlsRef}
      />
      <OrbitControls
        ref={(instance) => {
          controlsRef.current = instance ? (instance as unknown as ControlsLike) : null;
        }}
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        minDistance={4}
        maxDistance={50}
        maxPolarAngle={Math.PI * 0.85}
      />
    </Canvas>
  );
}
