import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Fully 3D cyberpunk city for the Home hero.
 *
 * A receding avenue of towers with instanced lit windows, neon signage,
 * animated traffic, sweeping searchlights and pulsing point lights. Pointer
 * parallax adds depth; reduced motion freezes every animation.
 */

const COLORS = {
  pink: '#F472B6',
  cyan: '#38BDF8',
  violet: '#8B5CF6',
  warm: '#FFD9A0',
  white: '#FFF6FB',
} as const;

const ACCENTS = [COLORS.pink, COLORS.cyan, COLORS.violet];

/* ------------------------------------------------------------------ */
/* Deterministic helpers                                               */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Irregular neon flicker: mostly steady, with a short stutter burst every few
 * seconds. Deterministic per seed so lights don't flicker in sync.
 */
function neonFlicker(time: number, seed: number): number {
  const local = time + seed * 1.7;
  const cycle = local % 4.6;
  if (cycle > 0.7) return 1;
  const stutter = Math.sin(local * 55) * Math.sin(local * 17.3 + seed * 2.1);
  return stutter > 0.1 ? 0.32 : 1;
}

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

function Glow({
  color,
  scale,
  opacity,
  position,
}: {
  color: string;
  scale: number;
  opacity: number;
  position?: [number, number, number];
}) {
  return (
    <sprite position={position} scale={[scale, scale, 1]}>
      <spriteMaterial
        map={getGlowTexture()}
        color={color}
        transparent
        opacity={opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </sprite>
  );
}

/* ------------------------------------------------------------------ */
/* City layout                                                         */
/* ------------------------------------------------------------------ */

interface BuildingSpec {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  accent: string;
}

function buildCity(lowPower: boolean): BuildingSpec[] {
  const rand = mulberry32(0xc17a0);
  const rows = lowPower ? 3 : 6;
  const perSide = lowPower ? 5 : 8;
  const specs: BuildingSpec[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < perSide; i += 1) {
        const z = 2 - row * 6.4 - rand() * 3;
        const x = side * (4.8 + i * 3.1 + rand() * 1.4);
        specs.push({
          x,
          z,
          w: 2 + rand() * 2.4,
          d: 2 + rand() * 2.2,
          h: 3 + rand() * (row === 0 ? 8 : 13),
          accent: ACCENTS[Math.floor(rand() * ACCENTS.length)]!,
        });
      }
    }
  }

  return specs;
}

function Building({ spec, detailed }: { spec: BuildingSpec; detailed: boolean }) {
  const edges = useMemo(
    () => (detailed ? new THREE.EdgesGeometry(new THREE.BoxGeometry(spec.w, spec.h, spec.d)) : null),
    [spec, detailed],
  );
  useEffect(() => () => edges?.dispose(), [edges]);

  return (
    <group position={[spec.x, spec.h / 2, spec.z]}>
      <mesh>
        <boxGeometry args={[spec.w, spec.h, spec.d]} />
        <meshStandardMaterial
          color="#221C4A"
          roughness={0.55}
          metalness={0.5}
          emissive="#0B0620"
          emissiveIntensity={0.8}
        />
      </mesh>
      {detailed && (
        <>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * (spec.w / 2 - 0.03), 0, spec.d / 2 + 0.02]}>
              <boxGeometry args={[0.035, spec.h - 0.3, 0.035]} />
              <meshBasicMaterial color={spec.accent} toneMapped={false} transparent opacity={0.6} />
            </mesh>
          ))}
          <mesh position={[0, spec.h / 2 - 0.2, spec.d / 2 + 0.02]}>
            <boxGeometry args={[spec.w - 0.2, 0.03, 0.03]} />
            <meshBasicMaterial color={spec.accent} toneMapped={false} transparent opacity={0.55} />
          </mesh>
        </>
      )}
      {edges && (
        <lineSegments geometry={edges}>
          <lineBasicMaterial color={spec.accent} transparent opacity={0.4} />
        </lineSegments>
      )}
    </group>
  );
}

/** Glowing rooftop edges: the cheapest way to read each tower's silhouette. */
function RooftopCaps({ buildings }: { buildings: BuildingSpec[] }) {
  const mesh = useMemo(() => {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.7 });
    const instanced = new THREE.InstancedMesh(geometry, material, buildings.length);
    const dummy = new THREE.Object3D();
    buildings.forEach((building, index) => {
      dummy.position.set(building.x, building.h + 0.02, building.z);
      dummy.scale.set(building.w + 0.05, 0.05, building.d + 0.05);
      dummy.updateMatrix();
      instanced.setMatrixAt(index, dummy.matrix);
      instanced.setColorAt(index, new THREE.Color(building.accent));
    });
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
    return instanced;
  }, [buildings]);

  useEffect(
    () => () => {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    },
    [mesh],
  );

  return <primitive object={mesh} />;
}

/* ------------------------------------------------------------------ */
/* Instanced windows                                                   */
/* ------------------------------------------------------------------ */

interface WindowSpot {
  matrix: THREE.Matrix4;
  color: THREE.Color;
}

function collectWindows(buildings: BuildingSpec[], lowPower: boolean): WindowSpot[] {
  const rand = mulberry32(0xbeef);
  const palette = [COLORS.pink, COLORS.cyan, COLORS.violet, COLORS.warm, COLORS.white];
  const spots: WindowSpot[] = [];
  const dummy = new THREE.Object3D();
  const litChance = lowPower ? 0.2 : 0.32;

  for (const building of buildings) {
    const dir = building.x < 0 ? 1 : -1;
    const faces = [
      { width: building.w, offset: [0, 0, building.d / 2 + 0.01] as const, rotationY: 0 },
      {
        width: building.d,
        offset: [dir * (building.w / 2 + 0.01), 0, 0] as const,
        rotationY: dir * (Math.PI / 2),
      },
    ];

    for (const face of faces) {
      const cols = Math.max(2, Math.floor((face.width - 0.45) / 0.36));
      const rows = Math.max(2, Math.floor((building.h - 0.9) / 0.3));
      for (let col = 0; col < cols; col += 1) {
        for (let row = 0; row < rows; row += 1) {
          if (rand() > litChance) continue;
          const along = (col - (cols - 1) / 2) * 0.36;
          const y = 0.55 + row * 0.3;
          dummy.position.set(
            building.x + (face.rotationY === 0 ? along : face.offset[0]),
            y,
            building.z + (face.rotationY === 0 ? face.offset[2] : along),
          );
          dummy.rotation.set(0, face.rotationY, 0);
          dummy.updateMatrix();
          spots.push({
            matrix: dummy.matrix.clone(),
            color: new THREE.Color(palette[Math.floor(rand() * palette.length)]!),
          });
        }
      }
    }
  }

  return spots;
}

function Windows({ buildings, lowPower }: { buildings: BuildingSpec[]; lowPower: boolean }) {
  const spots = useMemo(() => collectWindows(buildings, lowPower), [buildings, lowPower]);

  const mesh = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(0.17, 0.1);
    const material = new THREE.MeshBasicMaterial({
      toneMapped: false,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const instanced = new THREE.InstancedMesh(geometry, material, spots.length);
    spots.forEach((spot, index) => {
      instanced.setMatrixAt(index, spot.matrix);
      instanced.setColorAt(index, spot.color);
    });
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
    return instanced;
  }, [spots]);

  useEffect(
    () => () => {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    },
    [mesh],
  );

  useFrame(({ clock }) => {
    const material = mesh.material as THREE.MeshBasicMaterial;
    material.opacity = 0.82 + Math.sin(clock.elapsedTime * 0.6) * 0.08;
  });

  return <primitive object={mesh} />;
}

/* ------------------------------------------------------------------ */
/* Neon signage                                                        */
/* ------------------------------------------------------------------ */

const signTextures = new Map<string, THREE.CanvasTexture>();

function getSignTexture(vertical: boolean, color: string): THREE.CanvasTexture {
  const key = `${vertical ? 'v' : 'h'}:${color}`;
  const cached = signTextures.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = vertical ? 96 : 256;
  canvas.height = vertical ? 256 : 96;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const rand = mulberry32(w * 31 + h * 7 + color.length);

  ctx.clearRect(0, 0, w, h);
  // Dark panel so the sign reads as a lit object, not floating strokes.
  ctx.fillStyle = 'rgba(8, 8, 23, 0.82)';
  ctx.fillRect(4, 4, w - 8, h - 8);
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.fillStyle = color;
  const blocks = vertical ? 5 : 4;
  for (let i = 0; i < blocks; i += 1) {
    const height = (h - 40) / blocks;
    const y = 20 + i * height;
    if (vertical) {
      ctx.fillRect(18, y + 6, w - 36, Math.max(4, height * (0.25 + rand() * 0.4)));
      ctx.fillRect(24, y + height * 0.62, w - 48, 4);
    } else {
      ctx.fillRect(18 + i * ((w - 36) / blocks), 22, Math.max(4, ((w - 36) / blocks) * (0.3 + rand() * 0.4)), h - 44);
      ctx.fillRect(22 + i * ((w - 36) / blocks), h - 34, 4, 12);
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 5; i += 1) {
    if (vertical) ctx.fillRect(26 + rand() * 40, 20 + rand() * (h - 40), 3, 8 + rand() * 14);
    else ctx.fillRect(20 + rand() * (w - 40), 24 + rand() * (h - 48), 8 + rand() * 14, 3);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  signTextures.set(key, texture);
  return texture;
}

interface SignSpec {
  position: [number, number, number];
  rotationY: number;
  width: number;
  height: number;
  color: string;
  vertical: boolean;
  phase: number;
}

function buildSigns(buildings: BuildingSpec[], lowPower: boolean): SignSpec[] {
  const candidates = buildings.filter(
    (building) => building.z > -12 && Math.abs(building.x) < 11,
  );
  return candidates
    .filter((_, index) => index % 2 === 0)
    .slice(0, lowPower ? 6 : 14)
    .map((building, index) => {
      const dir = building.x < 0 ? 1 : -1;
      const vertical = index % 3 === 0;
      const color = ACCENTS[index % ACCENTS.length]!;
      const frontFacing = index % 3 !== 2;
      return {
        position: frontFacing
          ? [
              building.x + (index % 4 === 0 ? -1 : 1) * building.w * 0.28,
              3.2 + (index % 4) * 1.6,
              building.z + building.d / 2 + 0.08,
            ]
          : [
              building.x + dir * (building.w / 2 + 0.08),
              3.4 + (index % 4) * 1.5,
              building.z + building.d * 0.2,
            ],
        rotationY: frontFacing ? 0 : dir * (Math.PI / 2),
        width: vertical ? 1.0 : 2.6,
        height: vertical ? 2.6 : 0.95,
        color,
        vertical,
        phase: index * 1.3,
      };
    });
}

function Signs({ buildings, lowPower }: { buildings: BuildingSpec[]; lowPower: boolean }) {
  const specs = useMemo(() => buildSigns(buildings, lowPower), [buildings, lowPower]);
  const materials = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  useFrame(({ clock }) => {
    materials.current.forEach((material, index) => {
      if (!material) return;
      const phase = specs[index]?.phase ?? 0;
      const base = 0.72 + Math.sin(clock.elapsedTime * 0.9 + phase) * 0.2;
      // Every third sign has a failing-tube stutter on top of the breathing.
      const flicker = index % 3 === 0 ? neonFlicker(clock.elapsedTime, index + 0.4) : 1;
      material.opacity = base * flicker;
    });
  });

  return (
    <>
      {specs.map((spec, index) => (
        <group key={index} position={spec.position} rotation={[0, spec.rotationY, 0]}>
          <mesh>
            <planeGeometry args={[spec.width, spec.height]} />
            <meshBasicMaterial
              ref={(material) => {
                materials.current[index] = material;
              }}
              map={getSignTexture(spec.vertical, spec.color)}
              transparent
              toneMapped={false}
              opacity={1}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <group position={[0, 0, -0.05]}>
            <Glow color={spec.color} scale={Math.max(spec.width, spec.height) * 1.9} opacity={0.45} />
          </group>
        </group>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Traffic, searchlights and street                                    */
/* ------------------------------------------------------------------ */

interface CarSpec {
  x: number;
  y: number;
  z: number;
  speed: number;
  direction: 1 | -1;
  color: string;
}

function buildCars(count: number): CarSpec[] {
  const rand = mulberry32(0x7a1f);
  return Array.from({ length: count }, () => {
    const direction: 1 | -1 = rand() > 0.5 ? 1 : -1;
    return {
      x: direction * (1.4 + rand() * 3.2),
      y: 0.7 + rand() * 7.5,
      z: -28 + rand() * 42,
      speed: 4 + rand() * 7,
      direction,
      color: direction === 1 ? COLORS.warm : '#FF5D7E',
    };
  });
}

function Traffic({ count, reducedMotion }: { count: number; reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null);
  const cars = useMemo(() => buildCars(count), [count]);

  useFrame((_, delta) => {
    const node = group.current;
    if (!node || reducedMotion) return;
    const step = Math.min(delta, 0.1);
    node.children.forEach((child, index) => {
      const car = cars[index];
      if (!car) return;
      child.position.z += car.direction * car.speed * step;
      if (child.position.z > 16) child.position.z = -30;
      if (child.position.z < -30) child.position.z = 16;
    });
  });

  return (
    <group ref={group}>
      {cars.map((car, index) => (
        <group key={index} position={[car.x, car.y, car.z]}>
          <mesh>
            <boxGeometry args={[0.05, 0.035, 0.55]} />
            <meshBasicMaterial color={car.color} toneMapped={false} />
          </mesh>
          <Glow color={car.color} scale={0.42} opacity={0.5} />
        </group>
      ))}
    </group>
  );
}

function Searchlight({ x, z, height, phase }: { x: number; z: number; height: number; phase: number }) {
  const beam = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (beam.current) beam.current.rotation.y = clock.elapsedTime * 0.28 + phase;
  });

  return (
    <group ref={beam} position={[x, height, z]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -2.2]}>
        <coneGeometry args={[1.3, 4.6, 16, 1, true]} />
        <meshBasicMaterial
          color={COLORS.cyan}
          transparent
          opacity={0.05}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

function Street() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -10]}>
        <planeGeometry args={[140, 140]} />
        <meshStandardMaterial color="#070614" roughness={0.42} metalness={0.65} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -10]}>
        <planeGeometry args={[9, 140]} />
        <meshStandardMaterial color="#0C0A1E" roughness={0.55} metalness={0.5} />
      </mesh>
      {[-4.4, 4.4].map((x, index) => (
        <mesh key={x} position={[x, 0.03, -10]}>
          <boxGeometry args={[0.07, 0.02, 140]} />
          <meshBasicMaterial
            color={index === 0 ? COLORS.pink : COLORS.cyan}
            toneMapped={false}
            transparent
            opacity={0.55}
          />
        </mesh>
      ))}
      {[-8, 2, -16].map((z, index) => (
        <group key={z} position={[0, 0.05, z]}>
          <Glow color={index % 2 === 0 ? COLORS.pink : COLORS.cyan} scale={7} opacity={0.14} />
        </group>
      ))}
      {Array.from({ length: 7 }, (_, index) => {
        const side = index % 2 === 0 ? -1 : 1;
        const z = 8 - index * 5;
        return (
          <group key={index} position={[side * 4.9, 0, z]}>
            <mesh position={[0, 1.35, 0]}>
              <cylinderGeometry args={[0.018, 0.028, 2.7, 6]} />
              <meshStandardMaterial color="#1E1B36" metalness={0.5} roughness={0.5} />
            </mesh>
            <mesh position={[0, 2.72, 0]}>
              <boxGeometry args={[0.16, 0.04, 0.16]} />
              <meshBasicMaterial color={COLORS.warm} toneMapped={false} />
            </mesh>
            <Glow color={COLORS.warm} scale={1.5} opacity={0.45} position={[0, 2.75, 0]} />
          </group>
        );
      })}
    </group>
  );
}

/** Bright neon structure on every tower: one vertical spine plus horizontal bands. */
function NeonStrips({ buildings }: { buildings: BuildingSpec[] }) {
  const bandsPerTower = 2;
  const mesh = useMemo(() => {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshBasicMaterial({
      toneMapped: false,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const count = buildings.length * (1 + bandsPerTower);
    const instanced = new THREE.InstancedMesh(geometry, material, count);
    const dummy = new THREE.Object3D();
    let index = 0;
    buildings.forEach((building) => {
      const dir = building.x < 0 ? 1 : -1;
      const color = new THREE.Color(building.accent);

      dummy.position.set(
        building.x + dir * (building.w / 2 - 0.04),
        building.h / 2,
        building.z + building.d / 2 + 0.02,
      );
      dummy.scale.set(0.035, building.h * 0.86, 0.035);
      dummy.updateMatrix();
      instanced.setMatrixAt(index, dummy.matrix);
      instanced.setColorAt(index, color);
      index += 1;

      for (let band = 0; band < bandsPerTower; band += 1) {
        const y = building.h * (0.35 + band * 0.3);
        dummy.position.set(building.x, y, building.z + building.d / 2 + 0.02);
        dummy.scale.set(building.w * 0.96, 0.028, 0.028);
        dummy.updateMatrix();
        instanced.setMatrixAt(index, dummy.matrix);
        instanced.setColorAt(index, color);
        index += 1;
      }
    });
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
    return instanced;
  }, [buildings]);

  useEffect(
    () => () => {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    },
    [mesh],
  );

  return <primitive object={mesh} />;
}

/** Warm haze where the avenue meets the horizon. */
function HorizonGlow() {
  return (
    <group position={[0, 5, -32]}>
      <Glow color={COLORS.pink} scale={30} opacity={0.22} />
      <Glow color={COLORS.violet} scale={20} opacity={0.18} position={[-8, -1, 1]} />
      <Glow color={COLORS.cyan} scale={16} opacity={0.16} position={[9, 0, 1]} />
    </group>
  );
}

/** Pink/blue light pool that stutters like a failing neon tube. */
function FlickerGlow({
  color,
  scale,
  opacity,
  position,
  seed,
  reducedMotion,
}: {
  color: string;
  scale: number;
  opacity: number;
  position: [number, number, number];
  seed: number;
  reducedMotion: boolean;
}) {
  const material = useRef<THREE.SpriteMaterial>(null);

  useFrame(({ clock }) => {
    if (!material.current) return;
    material.current.opacity = reducedMotion
      ? opacity
      : opacity * neonFlicker(clock.elapsedTime, seed);
  });

  return (
    <sprite position={position} scale={[scale, scale, 1]}>
      <spriteMaterial
        ref={material}
        map={getGlowTexture()}
        color={color}
        transparent
        opacity={opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </sprite>
  );
}

function MegaTower() {
  return (
    <group position={[0, 0, -42]}>
      <mesh position={[0, 11, 0]}>
        <boxGeometry args={[9, 22, 6]} />
        <meshStandardMaterial color="#0E0B24" roughness={0.8} metalness={0.3} />
      </mesh>
      {[-4, 4].map((x) => (
        <mesh key={x} position={[x, 11, 3.02]}>
          <boxGeometry args={[0.06, 20, 0.04]} />
          <meshBasicMaterial color={COLORS.cyan} toneMapped={false} transparent opacity={0.5} />
        </mesh>
      ))}
      {[6, 12, 18].map((y) => (
        <mesh key={y} position={[0, y, 3.02]}>
          <boxGeometry args={[8.4, 0.05, 0.04]} />
          <meshBasicMaterial color={COLORS.pink} toneMapped={false} transparent opacity={0.4} />
        </mesh>
      ))}
      <Glow color={COLORS.cyan} scale={16} opacity={0.12} position={[0, 20, 2]} />
      <mesh position={[0, 22.8, 0]}>
        <cylinderGeometry args={[0.03, 0.05, 1.6, 6]} />
        <meshBasicMaterial color="#F4F2FF" />
      </mesh>
      <Glow color={COLORS.pink} scale={4} opacity={0.4} position={[0, 23.6, 0]} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Lights                                                              */
/* ------------------------------------------------------------------ */

function NeonLights({ reducedMotion }: { reducedMotion: boolean }) {
  const pink = useRef<THREE.PointLight>(null);
  const cyan = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const time = clock.elapsedTime;
    if (pink.current) {
      pink.current.intensity =
        (30 + Math.sin(time * 0.8) * 4) * (0.45 + 0.55 * neonFlicker(time, 0.6));
    }
    if (cyan.current) {
      cyan.current.intensity =
        (24 + Math.sin(time * 0.6 + 2) * 4) * (0.45 + 0.55 * neonFlicker(time, 2.4));
    }
  });

  return (
    <>
      <ambientLight intensity={0.9} color="#5B21B6" />
      <hemisphereLight args={[COLORS.cyan, COLORS.pink, 0.45]} />
      <directionalLight position={[4, 14, 8]} intensity={3} color="#A5B4FC" />
      <pointLight ref={pink} position={[-6, 5, 9]} color={COLORS.pink} intensity={34} distance={32} />
      <pointLight ref={cyan} position={[8, 6, 5]} color={COLORS.cyan} intensity={26} distance={28} />
      <pointLight position={[0, 1.6, 8]} color={COLORS.warm} intensity={22} distance={22} />
      <pointLight position={[0, 9, -10]} color={COLORS.violet} intensity={24} distance={30} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Pointer parallax                                                    */
/* ------------------------------------------------------------------ */

function ParallaxRig({ reducedMotion, children }: { reducedMotion: boolean; children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (reducedMotion) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const onMove = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion]);

  useFrame((state, delta) => {
    const node = group.current;
    if (!node) return;
    const step = Math.min(delta, 0.1);
    const idle = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.16) * 0.25;
    node.position.x = THREE.MathUtils.damp(node.position.x, pointer.current.x * 0.9 + idle, 2, step);
    node.position.y = THREE.MathUtils.damp(node.position.y, -pointer.current.y * 0.45, 2, step);
    node.rotation.y = THREE.MathUtils.damp(node.rotation.y, pointer.current.x * 0.025, 2, step);
  });

  return <group ref={group}>{children}</group>;
}

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

export interface HeroCitySceneProps {
  reducedMotion: boolean;
  lowPower?: boolean;
}

export default function HeroCityScene({ reducedMotion, lowPower = false }: HeroCitySceneProps) {
  const buildings = useMemo(() => buildCity(lowPower), [lowPower]);
  const towers = useMemo(
    () => [...buildings].sort((a, b) => b.h - a.h).slice(0, lowPower ? 2 : 3),
    [buildings, lowPower],
  );

  return (
    <Canvas
      dpr={[1, lowPower ? 1 : 1.5]}
      camera={{ position: [0, 5, 19], fov: 48 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ pointerEvents: 'none' }}
      frameloop={reducedMotion ? 'demand' : 'always'}
      onCreated={({ camera, gl }) => {
        camera.lookAt(0, 5.5, -10);
        gl.toneMappingExposure = 1.25;
      }}
    >
      <color attach="background" args={['#080817']} />
      <fog attach="fog" args={['#080817', 26, 85]} />

      <NeonLights reducedMotion={reducedMotion} />
      <Stars
        radius={70}
        depth={40}
        count={lowPower ? 500 : 1200}
        factor={2.5}
        saturation={0.4}
        fade
        speed={reducedMotion ? 0 : 0.2}
      />

      <ParallaxRig reducedMotion={reducedMotion}>
        <Street />
        <MegaTower />
        <HorizonGlow />
        <FlickerGlow
          color={COLORS.pink}
          scale={3.6}
          opacity={0.42}
          position={[-4.8, 2.6, 4]}
          seed={0.9}
          reducedMotion={reducedMotion}
        />
        <FlickerGlow
          color={COLORS.cyan}
          scale={3.0}
          opacity={0.38}
          position={[4.8, 3.4, 1]}
          seed={2.2}
          reducedMotion={reducedMotion}
        />
        <FlickerGlow
          color={COLORS.pink}
          scale={4.4}
          opacity={0.3}
          position={[7.5, 8.5, -8]}
          seed={3.7}
          reducedMotion={reducedMotion}
        />
        {buildings.map((spec, index) => (
          <Building key={index} spec={spec} detailed={spec.z > -2} />
        ))}
        <RooftopCaps buildings={buildings} />
        <NeonStrips buildings={buildings} />
        <Windows buildings={buildings} lowPower={lowPower} />
        <Signs buildings={buildings} lowPower={lowPower} />
        <Traffic count={lowPower ? 6 : 12} reducedMotion={reducedMotion} />
        {towers.map((tower, index) => (
          <Searchlight
            key={index}
            x={tower.x}
            z={tower.z}
            height={tower.h}
            phase={index * Math.PI}
          />
        ))}
        <Glow color={COLORS.pink} scale={26} opacity={0.12} position={[0, 5, -34]} />
        <Glow color={COLORS.cyan} scale={18} opacity={0.1} position={[12, 3, -30]} />
      </ParallaxRig>
    </Canvas>
  );
}
