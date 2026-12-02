import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  IcosahedronGeometry,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { islandsStyle as S } from '../../config/theme';
import { shared } from './atmosphere';
import { getWorld } from './world';
import type { TreeSpot } from './islandGenerator';

function colored(geo: BufferGeometry, hex: string, y: number) {
  const g = geo.toNonIndexed();
  geo.dispose();
  g.translate(0, y, 0);
  g.deleteAttribute('uv');
  const c = new Color(hex);
  const arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) arr.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new BufferAttribute(arr, 3));
  return g;
}

function roundTree() {
  return mergeGeometries([
    colored(new CylinderGeometry(0.12, 0.18, 1.0, 5), S.treeTrunk, 0.5),
    colored(new IcosahedronGeometry(0.85, 0), S.treeLeaf, 1.55),
    colored(new IcosahedronGeometry(0.55, 0), S.treeLeafAlt, 2.2),
  ])!;
}

function pineTree() {
  return mergeGeometries([
    colored(new CylinderGeometry(0.1, 0.15, 0.8, 5), S.treeTrunk, 0.4),
    colored(new ConeGeometry(0.85, 1.4, 6), S.pine, 1.3),
    colored(new ConeGeometry(0.62, 1.2, 6), S.pine, 2.0),
    colored(new ConeGeometry(0.38, 0.9, 6), S.pine, 2.6),
  ])!;
}

/** Lambert material with a cheap wind sway: vertices bend with their height above the root. */
function swayMaterial() {
  const m = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = shared.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 root = instanceMatrix[3].xz;
          float phase = root.x * 0.31 + root.y * 0.17;
          float bend = max(position.y - 0.6, 0.0) * 0.045;
          transformed.x += sin(uTime * 1.6 + phase) * bend;
          transformed.z += cos(uTime * 1.3 + phase * 1.7) * bend * 0.6;
        #endif`,
      );
  };
  return m;
}

function Instanced({
  spots,
  geometry,
  sway,
  tint,
}: {
  spots: TreeSpot[];
  geometry: BufferGeometry;
  sway: boolean;
  tint: number;
}) {
  const ref = useRef<InstancedMesh>(null);
  const material = useMemo(
    () =>
      sway ? swayMaterial() : new MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    [sway],
  );

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    const c = new Color();
    spots.forEach((t, i) => {
      o.position.set(t.x, t.y, t.z);
      o.rotation.set(0, t.rotation, 0);
      o.scale.setScalar(t.scale);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      const v = 1 + (((i * 7919) % 100) / 100 - 0.5) * tint;
      mesh.setColorAt(i, c.setScalar(v));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [spots, tint]);

  return <instancedMesh ref={ref} args={[geometry, material, spots.length]} raycast={() => null} />;
}

/** Trees and shore rocks for every island, three instanced draw calls in total. */
export function Vegetation() {
  const world = getWorld();
  const geos = useMemo(
    () => ({
      round: roundTree(),
      pine: pineTree(),
      rock: colored(new DodecahedronGeometry(0.9, 0), S.rockProp, 0.2),
    }),
    [],
  );
  return (
    <>
      <Instanced spots={world.trees.round} geometry={geos.round} sway tint={0.25} />
      <Instanced spots={world.trees.pine} geometry={geos.pine} sway tint={0.2} />
      <Instanced spots={world.rocks} geometry={geos.rock} sway={false} tint={0.2} />
    </>
  );
}
