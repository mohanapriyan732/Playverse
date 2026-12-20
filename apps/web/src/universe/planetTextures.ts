import * as THREE from 'three';
import type { PlanetIdentity } from './galaxy';

type RGB = [number, number, number];

export interface PlanetTextures {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  clouds: THREE.CanvasTexture | null;
}

/** Any record with an id and title (games, anime, ...) can get a procedural planet surface. */
export interface TextureSubject {
  id: string;
  title: string;
}

const WIDTH = 384;
const HEIGHT = 192;

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
}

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

/** Value noise whose grid wraps, keeping the texture seamless around the sphere. */
function makeNoise(rand: () => number, grid: number) {
  const values = Array.from({ length: grid * grid }, () => rand());
  const at = (x: number, y: number) =>
    values[(((y % grid) + grid) % grid) * grid + (((x % grid) + grid) % grid)]!;
  const smooth = (t: number) => t * t * (3 - 2 * t);

  return (u: number, v: number) => {
    const x = u * grid;
    const y = v * grid;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const tx = smooth(x - x0);
    const ty = smooth(y - y0);
    const a = at(x0, y0);
    const b = at(x0 + 1, y0);
    const c = at(x0, y0 + 1);
    const d = at(x0 + 1, y0 + 1);
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  };
}

function hexToRgb(hex: string): RGB {
  const value = hex.replace('#', '');
  const num = parseInt(value, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mix(a: RGB, b: RGB, t: number): RGB {
  const clamped = Math.min(1, Math.max(0, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * clamped),
    Math.round(a[1] + (b[1] - a[1]) * clamped),
    Math.round(a[2] + (b[2] - a[2]) * clamped),
  ];
}

function surfaceColor(identity: PlanetIdentity, n: number, v: number, base: RGB, accent: RGB): RGB {
  switch (identity.terrain) {
    case 'gas': {
      const band = 0.5 + 0.5 * Math.sin(v * Math.PI * 12 + n * 4);
      return mix(base, accent, band * 0.75);
    }
    case 'golden': {
      const band = 0.5 + 0.5 * Math.sin(v * Math.PI * 8 + n * 5);
      return mix(base, accent, Math.pow(band, 1.6));
    }
    case 'ice': {
      const crack = Math.abs(n - 0.5);
      return crack < 0.055 ? mix(accent, [230, 255, 255], 0.45) : mix(base, accent, n * 0.45);
    }
    case 'volcanic': {
      if (n > 0.62) {
        const heat = (n - 0.62) / 0.38;
        return mix(accent, [255, 226, 180], heat * 0.7);
      }
      return mix([24, 6, 12], base, n + 0.2);
    }
    case 'earth': {
      if (n < 0.44) return mix([8, 20, 44], base, n / 0.44);
      if (n < 0.52) return mix([22, 58, 68], accent, 0.2);
      const land = mix(base, accent, (n - 0.52) / 0.48);
      const polar = Math.max(0, (Math.abs(v - 0.5) - 0.4) / 0.1);
      return polar > 0 ? mix(land, [235, 245, 255], polar * 0.85) : land;
    }
    default: {
      const ridge = Math.abs(n - 0.5) * 2;
      return mix(base, accent, ridge * 0.7 + n * 0.3);
    }
  }
}

function buildTextures(subject: TextureSubject, identity: PlanetIdentity): PlanetTextures {
  const rand = mulberry32(hashString(subject.title));
  const n1 = makeNoise(rand, 7);
  const n2 = makeNoise(rand, 15);
  const n3 = makeNoise(rand, 31);
  const cloudNoise = makeNoise(mulberry32(hashString(`${subject.title}-clouds`)), 11);

  const base = hexToRgb(identity.base);
  const accent = hexToRgb(identity.accent);

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(WIDTH, HEIGHT);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = WIDTH;
  bumpCanvas.height = HEIGHT;
  const bumpCtx = bumpCanvas.getContext('2d')!;
  const bumpImage = bumpCtx.createImageData(WIDTH, HEIGHT);

  for (let y = 0; y < HEIGHT; y += 1) {
    const v = y / HEIGHT;
    for (let x = 0; x < WIDTH; x += 1) {
      const u = x / WIDTH;
      const n = 0.55 * n1(u, v) + 0.3 * n2(u, v) + 0.15 * n3(u, v);
      const color = surfaceColor(identity, n, v, base, accent);
      const offset = (y * WIDTH + x) * 4;
      image.data[offset] = color[0];
      image.data[offset + 1] = color[1];
      image.data[offset + 2] = color[2];
      image.data[offset + 3] = 255;

      const shade = Math.round(Math.min(255, Math.max(0, n * 255)));
      bumpImage.data[offset] = shade;
      bumpImage.data[offset + 1] = shade;
      bumpImage.data[offset + 2] = shade;
      bumpImage.data[offset + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  bumpCtx.putImageData(bumpImage, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;

  let clouds: THREE.CanvasTexture | null = null;
  if (identity.hasClouds) {
    const cloudCanvas = document.createElement('canvas');
    cloudCanvas.width = WIDTH;
    cloudCanvas.height = HEIGHT;
    const cloudCtx = cloudCanvas.getContext('2d')!;
    const cloudImage = cloudCtx.createImageData(WIDTH, HEIGHT);
    for (let y = 0; y < HEIGHT; y += 1) {
      for (let x = 0; x < WIDTH; x += 1) {
        const value = cloudNoise(x / WIDTH, y / HEIGHT);
        const alpha = Math.max(0, (value - 0.55) / 0.45);
        const offset = (y * WIDTH + x) * 4;
        cloudImage.data[offset] = 255;
        cloudImage.data[offset + 1] = 255;
        cloudImage.data[offset + 2] = 255;
        cloudImage.data[offset + 3] = Math.round(alpha * 190);
      }
    }
    cloudCtx.putImageData(cloudImage, 0, 0);
    clouds = new THREE.CanvasTexture(cloudCanvas);
    clouds.colorSpace = THREE.SRGBColorSpace;
    clouds.wrapS = THREE.RepeatWrapping;
  }

  return { map, bump, clouds };
}

const CACHE_LIMIT = 80;
const cache = new Map<string, PlanetTextures>();

export function getPlanetTextures(subject: TextureSubject, identity: PlanetIdentity): PlanetTextures {
  const key = `${subject.id}:${subject.title}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const textures = buildTextures(subject, identity);
  cache.set(key, textures);

  while (cache.size > CACHE_LIMIT) {
    const first = cache.entries().next().value as [string, PlanetTextures] | undefined;
    if (!first) break;
    first[1].map.dispose();
    first[1].bump.dispose();
    first[1].clouds?.dispose();
    cache.delete(first[0]);
  }

  return textures;
}
