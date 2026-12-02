import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  MeshLambertMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { crewColors as CC, islandsStyle, landmarkColors as LC } from '../../config/theme';
import { shared } from './atmosphere';
import type { BuiltIsland } from './world';

const SCALE = islandsStyle.landmarkScale;
/** The crew is drawn a bit larger than life so it reads from the focused camera. */
const CREW_SCALE = SCALE * 1.4;
/** Signboard face, matching the 1024 x 439 texture. */
const SIGN_SIZE: [number, number] = [4.7, 2.0];

// ---------------------------------------------------------------- flags

const FLAG_SIZE = { tn: [1.5, 1.0], de: [1.5, 0.9] } as const;

function drawFlag(kind: 'tn' | 'de') {
  const c = document.createElement('canvas');
  c.width = 300;
  c.height = kind === 'tn' ? 200 : 180;
  const g = c.getContext('2d')!;
  if (kind === 'de') {
    ['#000000', '#dd0000', '#ffcc00'].forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect(0, i * 60, 300, 60);
    });
  } else {
    // red field, white disc, red crescent opening to the fly, red star inside it
    const red = '#e70013';
    g.fillStyle = red;
    g.fillRect(0, 0, 300, 200);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(150, 100, 50, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = red;
    g.beginPath();
    g.arc(146, 100, 37.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(155.5, 100, 30, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = red;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 9 : 22.5;
      const a = Math.PI + (i * Math.PI) / 5;
      g.lineTo(158 + Math.cos(a) * r, 100 + Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A cloth flag hanging from the pole top, waving in the wind (still under reduced motion). */
function Flag({ kind, at }: { kind: 'tn' | 'de'; at: Vector3 }) {
  const { geometry, material } = useMemo(() => {
    const [w, h] = FLAG_SIZE[kind];
    const geometry = new PlaneGeometry(w, h, 12, 4).translate(w / 2, -h / 2, 0);
    const material = new MeshLambertMaterial({
      map: drawFlag(kind),
      side: DoubleSide,
      flatShading: true,
    });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shared.uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float k = position.x / ${w.toFixed(2)};
          transformed.z += sin(position.x * 3.4 - uTime * 4.2) * 0.13 * k;
          transformed.y += sin(position.x * 2.3 - uTime * 3.1) * 0.035 * k;`,
        );
    };
    return { geometry, material };
  }, [kind]);
  return <mesh geometry={geometry} material={material} position={at} scale={SCALE} />;
}

// ---------------------------------------------------------------- signboard

/** The logo face of a signboard. Picks up a soft lamp glow as night falls. */
function Sign({ src, at }: { src: string; at: Vector3 }) {
  const texture = useTexture(src, (t) => {
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
  });
  const material = useMemo(
    () =>
      new MeshLambertMaterial({
        map: texture,
        emissiveMap: texture,
        emissive: new Color('#ffffff'),
        emissiveIntensity: 0.2,
      }),
    [texture],
  );
  useFrame(() => {
    material.emissiveIntensity = 0.2 + 0.55 * shared.uNight.value;
  });
  return (
    <mesh position={at} scale={SCALE} material={material}>
      <planeGeometry args={SIGN_SIZE} />
    </mesh>
  );
}

// ---------------------------------------------------------------- hackathon crew

const up = new Vector3(0, 1, 0);

/** Vertex-colors a primitive and moves it into place. */
function part(geo: BufferGeometry, color: string, x: number, y: number, z: number, q?: Quaternion) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  if (q) g.applyQuaternion(q);
  g.translate(x, y, z);
  const c = new Color(color);
  const arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) arr.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new BufferAttribute(arr, 3));
  return g;
}

/** A box from one point to another, for arms. */
function limb(from: Vector3, to: Vector3, thick: number, color: string) {
  const dir = to.clone().sub(from);
  const q = new Quaternion().setFromUnitVectors(up, dir.clone().normalize());
  const mid = from.clone().add(to).multiplyScalar(0.5);
  return part(new BoxGeometry(thick, dir.length(), thick), color, mid.x, mid.y, mid.z, q);
}

/** A low-poly person facing +z, feet at y = 0, about 1.4 units tall. */
function person(dx: number, shirt: string, skin: string, hands: [Vector3, Vector3]) {
  const parts = [
    part(new BoxGeometry(0.16, 0.55, 0.18), CC.pants, dx - 0.1, 0.275, 0),
    part(new BoxGeometry(0.16, 0.55, 0.18), CC.pants, dx + 0.1, 0.275, 0),
    part(new BoxGeometry(0.46, 0.5, 0.26), shirt, dx, 0.8, 0),
    part(new CylinderGeometry(0.06, 0.07, 0.1, 6), skin, dx, 1.1, 0),
    part(new IcosahedronGeometry(0.155, 1), skin, dx, 1.27, 0),
    part(
      new SphereGeometry(0.162, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2.6),
      CC.hair,
      dx,
      1.3,
      -0.015,
    ),
  ];
  hands.forEach((h, i) => {
    const shoulder = new Vector3(dx + (i ? 0.27 : -0.27), 0.98, 0);
    parts.push(limb(shoulder, h, 0.11, shirt));
    parts.push(part(new BoxGeometry(0.1, 0.1, 0.1), skin, h.x, h.y, h.z));
  });
  return parts;
}

function merge(parts: BufferGeometry[]) {
  const g = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  return g;
}

const CHECK = { w: 1.8, h: 0.8, y: 0.68, z: 0.3 };

function drawCheck() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 228;
  const g = c.getContext('2d')!;
  g.fillStyle = CC.check;
  g.fillRect(0, 0, 512, 228);
  g.strokeStyle = '#2f7a5c';
  g.lineWidth = 8;
  g.strokeRect(10, 10, 492, 208);
  g.fillStyle = '#1f5d45';
  g.font = '700 26px system-ui, sans-serif';
  g.fillText('HACKATHON', 30, 52);
  g.font = '800 74px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('1ST PRIZE', 256, 140);
  g.textAlign = 'left';
  g.font = '600 20px system-ui, sans-serif';
  g.fillText('PAY TO THE WINNING TEAM', 30, 196);
  g.fillRect(330, 190, 150, 3);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function trophyGeometry() {
  const gold = LC.gold;
  const handle = (side: number) =>
    part(
      new TorusGeometry(0.065, 0.018, 4, 8, Math.PI),
      gold,
      side * 0.12,
      0.27,
      0,
      new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (side * -Math.PI) / 2),
    );
  return merge([
    part(new BoxGeometry(0.2, 0.06, 0.2), LC.metalDark, 0, 0.03, 0),
    part(new CylinderGeometry(0.03, 0.05, 0.12, 6), gold, 0, 0.12, 0),
    part(new CylinderGeometry(0.13, 0.06, 0.2, 10), gold, 0, 0.28, 0),
    handle(1),
    handle(-1),
  ]);
}

/**
 * Two winners hold up the giant prize check, a third throws the trophy up and catches it.
 * Three draw calls plus the check face.
 */
function Crew({
  check,
  trophy,
  groundAt,
}: {
  check: Vector3;
  trophy: Vector3;
  groundAt: (p: Vector3) => number;
}) {
  const parts = useMemo(() => {
    const hy = CHECK.y + CHECK.h / 2 - 0.02;
    const hz = CHECK.z;
    const holders = merge([
      ...person(-0.5, CC.shirts[0], CC.skin[0], [
        new Vector3(-0.85, hy, hz),
        new Vector3(-0.25, hy, hz),
      ]),
      ...person(0.5, CC.shirts[1], CC.skin[1], [
        new Vector3(0.25, hy, hz),
        new Vector3(0.85, hy, hz),
      ]),
      part(new BoxGeometry(CHECK.w, CHECK.h, 0.04), CC.check, 0, CHECK.y, CHECK.z - 0.03),
    ]);
    const celebrant = merge(
      person(0, CC.shirts[2], CC.skin[2], [
        new Vector3(-0.14, 1.72, 0.06),
        new Vector3(0.14, 1.72, 0.06),
      ]),
    );
    return {
      holders,
      celebrant,
      trophy: trophyGeometry(),
      checkTexture: drawCheck(),
      material: new MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    };
  }, []);

  const checkGround = groundAt(check);
  const trophyGround = groundAt(trophy);
  const body = useRef<Group>(null);
  const cup = useRef<Group>(null);

  useFrame(() => {
    const t = shared.uTime.value;
    // toss for 0.9 s, then a happy dip after the catch
    const cycle = 1.5;
    const p = (t % cycle) / cycle;
    const air = 0.6;
    let h = 0;
    let spin = 0;
    let dip = 0;
    if (p < air) {
      const u = p / air;
      h = 4 * 0.85 * u * (1 - u);
      spin = u * Math.PI * 2;
    } else {
      dip = -0.06 * Math.sin(((p - air) / (1 - air)) * Math.PI);
    }
    if (body.current) body.current.position.y = dip;
    if (cup.current) {
      cup.current.position.y = 1.74 + h + dip;
      cup.current.rotation.y = spin;
    }
  });

  return (
    <>
      <group position={[check.x, checkGround, check.z]} scale={CREW_SCALE}>
        <mesh geometry={parts.holders} material={parts.material} />
        <mesh position={[0, CHECK.y, CHECK.z]}>
          <planeGeometry args={[CHECK.w, CHECK.h]} />
          <meshLambertMaterial map={parts.checkTexture} />
        </mesh>
      </group>
      <group position={[trophy.x, trophyGround, trophy.z]} scale={CREW_SCALE}>
        <group ref={body}>
          <mesh geometry={parts.celebrant} material={parts.material} />
        </group>
        <group ref={cup}>
          <mesh geometry={parts.trophy} material={parts.material} />
        </group>
      </group>
    </>
  );
}

/** Per-island props that sit on landmark anchors: flags, signboards and the crew. */
export function IslandProps({ b }: { b: BuiltIsland }) {
  const { anchors, content } = b;
  const groundAt = (p: Vector3) => b.island.heightAt(p.x - b.origin.x, p.z - b.origin.z);
  return (
    <>
      {content.flag && anchors.flag && <Flag kind={content.flag} at={anchors.flag} />}
      {content.sign && anchors.sign && <Sign src={content.sign} at={anchors.sign} />}
      {anchors.check && anchors.trophy && (
        <Crew check={anchors.check} trophy={anchors.trophy} groundAt={groundAt} />
      )}
    </>
  );
}
