import { BufferAttribute, BufferGeometry, Color, PlaneGeometry, Vector3 } from 'three';
import { islandsStyle as S } from '../../config/theme';
import { createRng, smoothstep, lerp, type Rng } from '../../lib/random';

export interface TreeSpot {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotation: number;
  kind: 'round' | 'pine';
}

export interface IslandBuild {
  terrain: BufferGeometry;
  /** Analytic terrain height in island-local coordinates. */
  heightAt: (x: number, z: number) => number;
  /** Height of the flat plateau the landmark stands on. */
  plateauY: number;
  /** Landmark anchor in island-local coordinates. */
  landmarkAt: [number, number];
  trees: TreeSpot[];
  rocks: TreeSpot[];
  maxHeight: number;
}

const WATER_FLOOR = -5;

/**
 * Procedural low-poly island. A jittered grid is lifted by fractal noise inside a noisy
 * coastline, flattened where the landmark stands, then split into flat-shaded faces colored
 * by height and slope.
 */
export function generateIsland(seed: number, radius: number): IslandBuild {
  const rng = createRng(seed);
  const maxHeight = rng.range(4.2, 6.5);
  const plateauY = rng.range(1.6, 2.2);
  const landmarkAt: [number, number] = [rng.range(-0.12, 0.12) * radius, -0.1 * radius];
  const plateauR = radius * 0.44;
  // A secondary hill away from the landmark gives each island its own silhouette.
  const hillAngle = rng.range(0, Math.PI * 2);
  const hill = {
    x: Math.cos(hillAngle) * radius * 0.5,
    z: Math.sin(hillAngle) * radius * 0.45,
    h: rng.range(1.5, 3.4),
    r: radius * rng.range(0.25, 0.38),
  };
  const coastSeed = rng.range(0, 100);

  const heightAt = (x: number, z: number) => {
    const a = Math.atan2(z, x);
    const warp =
      1 +
      0.2 * rng.noise(Math.cos(a) * 1.2 + coastSeed, Math.sin(a) * 1.2) +
      0.08 * rng.noise(Math.cos(a) * 3.1 - coastSeed, Math.sin(a) * 3.1);
    const d = Math.hypot(x, z) / (radius * warp);
    const land = 1 - smoothstep(0.62, 1.12, d);
    const hills = 0.5 + 0.5 * rng.fbm(x * 0.075 + coastSeed, z * 0.075, 4);
    let h = lerp(WATER_FLOOR, 0.9 + (maxHeight - 0.9) * hills * land, land);
    const dh = Math.hypot(x - hill.x, z - hill.z);
    h += hill.h * Math.exp(-(dh * dh) / (hill.r * hill.r)) * land;
    const dp = Math.hypot(x - landmarkAt[0], z - landmarkAt[1]);
    const flat = 1 - smoothstep(plateauR * 0.75, plateauR * 1.45, dp);
    return lerp(h, plateauY, flat);
  };

  const size = radius * 2.7;
  const segs = Math.round(radius * 3);
  const plane = new PlaneGeometry(size, size, segs, segs);
  plane.rotateX(-Math.PI / 2);
  const pos = plane.attributes.position as BufferAttribute;
  const cell = size / segs;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let z = pos.getZ(i);
    const edge = Math.abs(x) > size / 2 - 1e-3 || Math.abs(z) > size / 2 - 1e-3;
    if (!edge) {
      x += (rng.next() - 0.5) * cell * 0.7;
      z += (rng.next() - 0.5) * cell * 0.7;
    }
    pos.setXYZ(i, x, heightAt(x, z), z);
  }

  const terrain = toFlatColored(plane, rng, maxHeight);
  plane.dispose();

  return {
    terrain,
    heightAt,
    plateauY,
    landmarkAt,
    trees: scatterTrees(rng, radius, heightAt, landmarkAt, plateauR, maxHeight),
    rocks: scatterRocks(rng, radius, heightAt),
    maxHeight: maxHeight + hill.h,
  };
}

const tmpA = new Vector3();
const tmpB = new Vector3();
const tmpC = new Vector3();
const tmpN = new Vector3();

/** Drops deep underwater faces, un-indexes, and colors each face by height and slope. */
function toFlatColored(src: BufferGeometry, rng: Rng, maxHeight: number): BufferGeometry {
  const index = src.index!;
  const p = src.attributes.position as BufferAttribute;
  const positions: number[] = [];
  const colors: number[] = [];
  const c = new Color();
  const palette = {
    underwater: new Color(S.underwater),
    sandWet: new Color(S.sandWet),
    sand: new Color(S.sand),
    grass: new Color(S.grass),
    grassDark: new Color(S.grassDark),
    rock: new Color(S.rock),
    peak: new Color(S.peak),
  };

  for (let i = 0; i < index.count; i += 3) {
    const ia = index.getX(i);
    const ib = index.getX(i + 1);
    const ic = index.getX(i + 2);
    tmpA.fromBufferAttribute(p, ia);
    tmpB.fromBufferAttribute(p, ib);
    tmpC.fromBufferAttribute(p, ic);
    const top = Math.max(tmpA.y, tmpB.y, tmpC.y);
    if (top < WATER_FLOOR + 0.6) continue;
    const h = (tmpA.y + tmpB.y + tmpC.y) / 3;
    tmpN.subVectors(tmpC, tmpB).cross(tmpA.clone().sub(tmpB)).normalize();
    const slope = Math.abs(tmpN.y);

    if (h < -0.5) c.copy(palette.underwater);
    else if (h < 0.45) c.copy(palette.sandWet);
    else if (h < 1.15) c.copy(palette.sand);
    else if (slope < 0.72) c.copy(palette.rock);
    else if (h > maxHeight * 0.95) c.copy(palette.peak);
    else c.copy(rng.next() < 0.35 ? palette.grassDark : palette.grass);
    const jitter = 1 + (rng.next() - 0.5) * 0.07;
    c.multiplyScalar(jitter);

    for (const v of [tmpA, tmpB, tmpC]) {
      positions.push(v.x, v.y, v.z);
      colors.push(c.r, c.g, c.b);
    }
  }

  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

function scatterTrees(
  rng: Rng,
  radius: number,
  heightAt: (x: number, z: number) => number,
  landmarkAt: [number, number],
  plateauR: number,
  maxHeight: number,
): TreeSpot[] {
  const trees: TreeSpot[] = [];
  const target = Math.round(radius * S.treeDensity);
  for (let attempt = 0; attempt < target * 8 && trees.length < target; attempt++) {
    const a = rng.next() * Math.PI * 2;
    const r = Math.sqrt(rng.next()) * radius * 0.9;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = heightAt(x, z);
    if (y < 1.25 || y > maxHeight + 1) continue;
    if (Math.hypot(x - landmarkAt[0], z - landmarkAt[1]) < plateauR * 1.15) continue;
    // slope check
    const dx = heightAt(x + 0.6, z) - heightAt(x - 0.6, z);
    const dz = heightAt(x, z + 0.6) - heightAt(x, z - 0.6);
    if (Math.hypot(dx, dz) > 1.5) continue;
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 1.3)) continue;
    const cluster = rng.noise(x * 0.12, z * 0.12);
    trees.push({
      x,
      y: y - 0.15,
      z,
      scale: rng.range(0.75, 1.3),
      rotation: rng.range(0, Math.PI * 2),
      kind: cluster > 0.1 || y > maxHeight * 0.7 ? 'pine' : 'round',
    });
  }
  return trees;
}

function scatterRocks(
  rng: Rng,
  radius: number,
  heightAt: (x: number, z: number) => number,
): TreeSpot[] {
  const rocks: TreeSpot[] = [];
  for (let attempt = 0; attempt < 200 && rocks.length < 9; attempt++) {
    const a = rng.next() * Math.PI * 2;
    const r = radius * rng.range(0.7, 1.15);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = heightAt(x, z);
    if (y < -0.6 || y > 0.9) continue;
    rocks.push({
      x,
      y: y - 0.2,
      z,
      scale: rng.range(0.4, 1.1),
      rotation: rng.range(0, Math.PI * 2),
      kind: 'round',
    });
  }
  return rocks;
}
