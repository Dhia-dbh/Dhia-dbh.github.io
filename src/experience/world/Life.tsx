import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useApp } from '../../lib/store';
import { shared } from './atmosphere';

function paint(geo: BufferGeometry, hex: string, x = 0, y = 0, z = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.translate(x, y, z);
  g.deleteAttribute('uv');
  const c = new Color(hex);
  const arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) arr.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new BufferAttribute(arr, 3));
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

function sail() {
  const g = new BufferGeometry();
  g.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([0, 0.5, 0, 0, 2.6, 0, 0, 0.5, 1.5]), 3),
  );
  g.computeVertexNormals();
  return g;
}

function boatGeometry() {
  return mergeGeometries([
    paint(new BoxGeometry(1.1, 0.45, 3.0), '#7a4b36', 0, 0.1, 0),
    paint(new BoxGeometry(0.9, 0.12, 2.6), '#e8d7b5', 0, 0.38, 0),
    paint(new CylinderGeometry(0.05, 0.05, 2.4, 4), '#5b4636', 0, 1.6, -0.3),
    paint(sail(), '#f6f1e7', 0, 0, -0.25),
  ])!;
}

function buoyGeometry() {
  return mergeGeometries([
    paint(new CylinderGeometry(0.35, 0.45, 0.6, 7), '#d9534f', 0, 0.1, 0),
    paint(new ConeGeometry(0.25, 0.6, 7), '#f2f2f2', 0, 0.7, 0),
  ])!;
}

function birdGeometry() {
  const g = new BufferGeometry();
  // two wings in a shallow V
  const v = [0, 0, 0.3, -1.1, 0.25, -0.2, 0, 0, -0.35, 0, 0, 0.3, 0, 0, -0.35, 1.1, 0.25, -0.2];
  g.setAttribute('position', new BufferAttribute(new Float32Array(v), 3));
  g.computeVertexNormals();
  return paint(g, '#26303f');
}

const BOATS = [
  { x: -6, z: 50, r: 18, speed: 0.05, phase: 0 },
  { x: 34, z: 44, r: 12, speed: -0.07, phase: 2 },
  { x: 8, z: -50, r: 16, speed: 0.06, phase: 4 },
];

const BUOYS: [number, number][] = [
  [-40, 34],
  [-8, 40],
  [28, 36],
  [60, -6],
  [52, -40],
  [-4, -40],
  [-60, -12],
  [-70, 30],
];

/** Idle life: sailing boats, bobbing buoys and a couple of circling flocks. */
export function Life() {
  const reduced = useApp((s) => s.reducedMotion);
  const boats = useRef<(Group | null)[]>([]);
  const buoys = useRef<InstancedMesh>(null);
  const birds = useRef<InstancedMesh>(null);
  const geo = useMemo(
    () => ({ boat: boatGeometry(), buoy: buoyGeometry(), bird: birdGeometry() }),
    [],
  );
  const mat = useMemo(
    () => ({
      solid: new MeshLambertMaterial({ vertexColors: true, flatShading: true, side: DoubleSide }),
    }),
    [],
  );
  const dummy = useMemo(() => new Object3D(), []);
  const birdCount = 10;

  const place = (t: number) => {
    BOATS.forEach((b, i) => {
      const g = boats.current[i];
      if (!g) return;
      const a = b.phase + t * b.speed;
      g.position.set(
        b.x + Math.cos(a) * b.r,
        Math.sin(t * 1.4 + i) * 0.12 - 0.1,
        b.z + Math.sin(a) * b.r * 0.6,
      );
      g.rotation.set(
        Math.sin(t * 1.1 + i) * 0.05,
        -a + (b.speed > 0 ? Math.PI : 0),
        Math.cos(t * 1.3 + i) * 0.06,
      );
    });
    if (buoys.current) {
      BUOYS.forEach(([x, z], i) => {
        dummy.position.set(x, Math.sin(t * 1.8 + i * 1.3) * 0.16 - 0.15, z);
        dummy.rotation.set(Math.sin(t * 1.2 + i) * 0.12, 0, Math.cos(t * 1.5 + i) * 0.12);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        buoys.current!.setMatrixAt(i, dummy.matrix);
      });
      buoys.current.instanceMatrix.needsUpdate = true;
    }
    if (birds.current) {
      for (let i = 0; i < birdCount; i++) {
        const flock = i < 5 ? 0 : 1;
        const center = flock ? [-30, 26, -24] : [36, 22, 4];
        const a = t * (flock ? 0.16 : -0.13) + (i % 5) * 0.22;
        const r = 14 + (i % 5) * 1.6;
        dummy.position.set(
          center[0] + Math.cos(a) * r,
          center[1] + Math.sin(t * 0.8 + i) * 0.8 + (i % 5) * 0.4,
          center[2] + Math.sin(a) * r,
        );
        dummy.rotation.set(0, -a + (flock ? 0 : Math.PI), 0);
        const flap = 0.35 + 0.65 * Math.abs(Math.sin(t * 6 + i * 1.7));
        dummy.scale.set(1, flap * 1.4, 1);
        dummy.updateMatrix();
        birds.current.setMatrixAt(i, dummy.matrix);
      }
      birds.current.instanceMatrix.needsUpdate = true;
    }
  };

  useLayoutEffect(() => {
    place(0);
    // place() only touches refs; run once for the static reduced-motion pose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame(() => {
    if (reduced) return;
    place(shared.uTime.value);
  });

  return (
    <group>
      {BOATS.map((_, i) => (
        <group key={i} ref={(g) => void (boats.current[i] = g)}>
          <mesh geometry={geo.boat} material={mat.solid} raycast={() => null} />
        </group>
      ))}
      <instancedMesh
        ref={buoys}
        args={[geo.buoy, mat.solid, BUOYS.length]}
        raycast={() => null}
        frustumCulled={false}
      />
      <instancedMesh
        ref={birds}
        args={[geo.bird, mat.solid, birdCount]}
        raycast={() => null}
        frustumCulled={false}
      />
    </group>
  );
}
