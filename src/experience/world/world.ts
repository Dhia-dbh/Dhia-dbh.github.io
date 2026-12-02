import {
  BufferGeometry,
  DataTexture,
  LinearFilter,
  Matrix4,
  RedFormat,
  UnsignedByteType,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { islandsStyle } from '../../config/theme';
import { islands, type Island } from '../../content/site';
import { generateIsland, type IslandBuild, type TreeSpot } from './islandGenerator';
import { buildLandmark, type Glow, type LandmarkBuild } from './landmarks';

export interface BuiltIsland {
  content: Island;
  island: IslandBuild;
  landmark: LandmarkBuild;
  /** World position of the island origin. */
  origin: Vector3;
  /** World position of the landmark base. */
  landmarkOrigin: Vector3;
  /** Top of the landmark in world space, used for labels and camera framing. */
  top: number;
  /** Landmark anchors (flagpole top, signboard, crew spots) in world space. */
  anchors: Record<string, Vector3>;
}

export interface World {
  islands: BuiltIsland[];
  /** Every window, LED and ring of every landmark, merged into one draw call. */
  lights: BufferGeometry;
  glows: Glow[];
  trees: { round: TreeSpot[]; pine: TreeSpot[] };
  rocks: TreeSpot[];
  /** Coast proximity map for the water shader (R = 0 deep sea to 1 at the shoreline). */
  shallowMap: DataTexture;
  /** minX, minZ, sizeX, sizeZ of the shallow map in world units. */
  mapBounds: [number, number, number, number];
}

let cached: World | null = null;

/** Builds the whole archipelago once. Deterministic: same seeds, same world. */
export function getWorld(): World {
  if (cached) return cached;

  const scale = islandsStyle.landmarkScale;
  const built: BuiltIsland[] = islands.map((content) => {
    const island = generateIsland(content.seed, content.radius);
    const landmark = buildLandmark(content.landmark, content.seed);
    const origin = new Vector3(content.position[0], 0, content.position[1]);
    const landmarkOrigin = new Vector3(
      origin.x + island.landmarkAt[0],
      island.plateauY,
      origin.z + island.landmarkAt[1],
    );
    const anchors = Object.fromEntries(
      Object.entries(landmark.anchors).map(([name, v]) => [
        name,
        v.clone().multiplyScalar(scale).add(landmarkOrigin),
      ]),
    );
    // keep trees out of the landmark's clearings (island-local coordinates)
    const [ax, az] = island.landmarkAt;
    const clearings = landmark.clearings.map(([x, z, r]) => [
      ax + x * scale,
      az + z * scale,
      r * scale,
    ]);
    island.trees = island.trees.filter(
      (t) => !clearings.some(([cx, cz, r]) => Math.hypot(t.x - cx, t.z - cz) < r),
    );
    return {
      content,
      island,
      landmark,
      origin,
      landmarkOrigin,
      top: landmarkOrigin.y + landmark.height * scale,
      anchors,
    };
  });

  const m = new Matrix4();
  const lightParts = built.map((b) => {
    const g = b.landmark.lights.clone();
    g.applyMatrix4(m.makeScale(scale, scale, scale));
    g.applyMatrix4(m.makeTranslation(b.landmarkOrigin.x, b.landmarkOrigin.y, b.landmarkOrigin.z));
    return g;
  });
  const lights = mergeGeometries(lightParts, false)!;
  lightParts.forEach((g) => g.dispose());

  const glows = built.flatMap((b) =>
    b.landmark.glows.map((g) => ({
      ...g,
      size: g.size * scale,
      position: g.position.clone().multiplyScalar(scale).add(b.landmarkOrigin),
    })),
  );

  const toWorld = (b: BuiltIsland) => (t: TreeSpot) => ({
    ...t,
    x: t.x + b.origin.x,
    z: t.z + b.origin.z,
  });
  const allTrees = built.flatMap((b) => b.island.trees.map(toWorld(b)));
  const rocks = built.flatMap((b) => b.island.rocks.map(toWorld(b)));

  const { texture, bounds } = buildShallowMap(built);

  cached = {
    islands: built,
    lights,
    glows,
    trees: {
      round: allTrees.filter((t) => t.kind === 'round'),
      pine: allTrees.filter((t) => t.kind === 'pine'),
    },
    rocks,
    shallowMap: texture,
    mapBounds: bounds,
  };
  return cached;
}

function buildShallowMap(built: BuiltIsland[]) {
  const pad = 24;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const b of built) {
    const r = b.content.radius * 1.4;
    minX = Math.min(minX, b.origin.x - r);
    maxX = Math.max(maxX, b.origin.x + r);
    minZ = Math.min(minZ, b.origin.z - r);
    maxZ = Math.max(maxZ, b.origin.z + r);
  }
  minX -= pad;
  minZ -= pad;
  maxX += pad;
  maxZ += pad;
  const sizeX = maxX - minX;
  const sizeZ = maxZ - minZ;
  const W = 320;
  const H = Math.round((W * sizeZ) / sizeX);
  const data = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) {
    const z = minZ + ((j + 0.5) / H) * sizeZ;
    for (let i = 0; i < W; i++) {
      const x = minX + ((i + 0.5) / W) * sizeX;
      let best = 0;
      for (const b of built) {
        const lx = x - b.origin.x;
        const lz = z - b.origin.z;
        if (Math.hypot(lx, lz) > b.content.radius * 1.45) continue;
        const h = b.island.heightAt(lx, lz);
        best = Math.max(best, Math.min(1, Math.max(0, (h + 5) / 5)));
      }
      data[j * W + i] = Math.round(best * 255);
    }
  }
  const texture = new DataTexture(data, W, H, RedFormat, UnsignedByteType);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return { texture, bounds: [minX, minZ, sizeX, sizeZ] as [number, number, number, number] };
}
