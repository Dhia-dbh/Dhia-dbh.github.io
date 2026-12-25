import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  QuadraticBezierCurve3,
  Shape,
  TubeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { orbit as O } from '../../config/theme';
import { createRng, smoothstep, type Rng } from '../../lib/random';

/**
 * Low-poly planets and 3D logos of the project demos, in the style of the islands: flat faces,
 * one color per face. Every geometry has position, normal, color and aGlow (1 = lights itself).
 */

const a = new Vector3();
const b = new Vector3();
const c = new Vector3();
const mid = new Vector3();
const TURN = Math.PI * 2;

/** Smooth noise on the unit sphere, roughly -1 to 1. */
const noise3 = (rng: Rng, v: Vector3, f: number) =>
  (rng.noise(v.x * f + v.z * 0.6, v.y * f) +
    rng.noise(v.y * f + 7.3, v.z * f + v.x * 0.4) +
    rng.noise(v.z * f + 3.1, v.x * f - 5.7)) /
  2.2;

/** Un-indexes a geometry and gives every face the color `pick` returns for its centre. */
function paint(geo: BufferGeometry, pick: (centre: Vector3) => Color, glow = 0): BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  const p = g.attributes.position as BufferAttribute;
  const colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    const col = pick(mid.copy(a).add(b).add(c).divideScalar(3));
    for (let k = 0; k < 3; k++) colors.set([col.r, col.g, col.b], (i + k) * 3);
  }
  g.setAttribute('color', new BufferAttribute(colors, 3));
  g.setAttribute('aGlow', new BufferAttribute(new Float32Array(p.count).fill(glow), 1));
  return g;
}

const plain = (hex: string) => {
  const col = new Color(hex);
  return () => col;
};

/** Random pick from a palette, slightly lighter or darker per face. */
function facets(rng: Rng, hexes: string[], jitter = 0.09) {
  const cols = hexes.map((h) => new Color(h));
  const out = new Color();
  return () => out.copy(rng.pick(cols)).multiplyScalar(1 + (rng.next() - 0.5) * jitter);
}

/** A ball of unit radius, its surface moved in and out by `shape` (1 = unchanged). */
function ball(detail: number, shape: (v: Vector3) => number): BufferGeometry {
  const g = new IcosahedronGeometry(1, detail);
  const p = g.attributes.position as BufferAttribute;
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    v.multiplyScalar(shape(v));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** Plain planet: rolling ground with darker lowlands or patches. */
function ground(seed: number, body: string[], patch: string, amount = 0.08): BufferGeometry {
  const rng = createRng(seed);
  const base = facets(rng, body);
  const low = new Color(patch);
  const lowOut = new Color();
  return paint(
    ball(4, (v) => 1 + noise3(rng, v, 1.5) * amount),
    (m) => {
      const n = noise3(rng, m.clone().normalize(), 1.5);
      if (n < -0.32) return lowOut.copy(low).multiplyScalar(1 + (rng.next() - 0.5) * 0.08);
      return base();
    },
  );
}

/** Pomdora: a tomato with its leaves. */
export function tomatoGeometry(): BufferGeometry {
  const rng = createRng(25);
  const skin = facets(rng, O.tomato.skin);
  const body = paint(
    ball(4, (v) => {
      const around = Math.atan2(v.z, v.x);
      const equator = 1 - v.y * v.y;
      const lobes = 1 - 0.075 * Math.pow(Math.abs(Math.cos(around * 2.5)), 6) * equator;
      const dent = 1 - 0.24 * smoothstep(0.72, 1, v.y) - 0.1 * smoothstep(0.8, 1, -v.y);
      return lobes * dent * (1 + noise3(rng, v, 2) * 0.012);
    }).scale(1.06, 0.9, 1.06),
    skin,
  );
  const leaf = facets(rng, O.tomato.leaf);
  const leaves: BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.3;
    const g = new ConeGeometry(0.15, 0.74, 4);
    g.scale(1, 1, 0.36);
    g.translate(0, 0.37, 0);
    g.rotateX(1.62 + (i % 2) * 0.14); // lies on the fruit, tip slightly down
    g.rotateY(angle);
    g.translate(0, 0.74, 0);
    leaves.push(paint(g, leaf));
  }
  const stem = new CylinderGeometry(0.05, 0.085, 0.36, 5);
  stem.rotateZ(-0.22);
  stem.translate(0.03, 0.86, 0);
  leaves.push(paint(stem, plain(O.tomato.leaf[0])));
  return mergeGeometries([body, ...leaves])!;
}

/** Pomdora's ring: a focus timer of 12 blocks, two thirds of it done. */
export function timerRingGeometry(): BufferGeometry {
  const blocks = 12;
  const lit = 8;
  const pieces = 4;
  const parts: BufferGeometry[] = [];
  const done = plain(O.tomato.ring);
  const left = plain(O.tomato.ringOff);
  for (let i = 0; i < blocks; i++) {
    for (let k = 0; k < pieces; k++) {
      const at = (i + 0.12 + ((k + 0.5) / pieces) * 0.76) / blocks;
      const length = ((Math.PI * 2 * 1.62) / blocks) * (0.76 / pieces) * 1.06;
      const g = new BoxGeometry(0.2, 0.05, length);
      g.translate(1.52, 0, 0);
      g.rotateY(-at * Math.PI * 2);
      parts.push(paint(g, i < lit ? done : left, 1));
    }
  }
  return mergeGeometries(parts)!;
}

/* ---------- 3D logos ---------- */

/** A shape as a solid of this thickness with rounded edges, centred on z = 0. */
function solid(shape: Shape, thickness: number, bevel: number): BufferGeometry {
  const g = new ExtrudeGeometry(shape, {
    depth: thickness - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
    curveSegments: 10,
  });
  return g.translate(0, 0, -(thickness - bevel * 2) / 2);
}

/** A square with round corners around the origin, `half` its half width. */
function roundedSquare(half: number, radius: number): Shape {
  const s = new Shape();
  const k = half - radius;
  s.moveTo(-k, -half);
  s.absarc(k, -k, radius, -Math.PI / 2, 0, false);
  s.absarc(k, k, radius, 0, Math.PI / 2, false);
  s.absarc(-k, k, radius, Math.PI / 2, Math.PI, false);
  s.absarc(-k, -k, radius, Math.PI, Math.PI * 1.5, false);
  return s;
}

/**
 * TwinKO's logo, Ko: a thick rounded tile with a dark edge, one eye winking and one crossed
 * out. The numbers are those of the logo file (256 x 256). It has a face on both sides, so
 * there is always one to see while it turns.
 */
export function koGeometry(): BufferGeometry {
  const u = (n: number) => n / 128;
  const at = (x: number, y: number, z: number) => new Vector3(u(x - 128), u(128 - y), z);
  const front = 0.36;
  const ink = plain(O.ko.ink);
  /** A round stroke through the points, half sunk into the face. */
  const stroke = (width: number, from: number[], bend: number[], to: number[]) => {
    const [p, q, r] = [from, bend, to].map(([x, y]) => at(x, y, front));
    const tube = new TubeGeometry(new QuadraticBezierCurve3(p, q, r), 14, u(width) / 2, 8);
    const ends = [p, r].map((e) =>
      new IcosahedronGeometry(u(width) / 2, 2).translate(e.x, e.y, e.z),
    );
    return [tube, ...ends].map((g) => paint(g, ink));
  };
  const cheek = (x: number) => {
    const { x: cx, y: cy } = at(x, 168, 0);
    const g = new IcosahedronGeometry(1, 3).scale(u(17), u(9), 0.03).translate(cx, cy, front);
    return paint(g, plain(O.ko.cheek), 0.6);
  };
  const face = mergeGeometries([
    ...stroke(15, [68, 130], [90, 100], [112, 130]),
    ...stroke(23, [145, 101], [166, 122], [187, 143]),
    ...stroke(23, [187, 101], [166, 122], [145, 143]),
    ...stroke(11, [108, 176], [128, 198], [148, 176]),
    cheek(66),
    cheek(190),
  ])!;
  return mergeGeometries([
    paint(solid(roundedSquare(1, u(70)), 0.5, 0.06), plain(O.ko.edge)),
    paint(solid(roundedSquare(u(104), u(56)), front * 2, 0.05), plain(O.ko.face), 0.6),
    face,
    face.clone().rotateY(Math.PI),
  ])!;
}

/** Outlines of GNOME's foot, from the logo's SVG: the big toe, the other toes, the sole. */
const FOOT = [
  'm86.068 0c-24.602 0-29.217 35.041-15.377 35.041 13.838 0 39.98-35.041 15.377-35.041z',
  'm45.217 30.699c7.369 0.45 15.454-28.122 1.604-26.325-13.845 1.797-8.976 25.875-1.604 26.325z',
  'm11.445 48.453c5.241-2.307 0.675-24.872-8.237-18.718-8.908 6.155 2.996 21.024 8.237 18.718z',
  'm26.212 36.642c6.239-1.272 6.581-26.864-4.545-22.273-11.128 4.592-1.689 23.547 4.545 22.273z',
  'm58.791 93.913c1.107 8.454-6.202 12.629-13.36 7.179-22.787-17.349 37.729-26.004 33.74-49.706-3.311-19.674-63.676-13.617-70.55 17.167-4.653 20.821 19.153 49.707 43.993 49.707 12.22 0 26.315-11.034 28.952-25.012 2.014-10.659-23.699-6.388-22.775 0.665z',
];

/** Shape of an outline made of one move and relative curves only, like those above. */
function outline(d: string): Shape {
  const n = d.match(/-?\d*\.?\d+/g)!.map(Number);
  // centred, half the foot's height is 1, and y goes up instead of down
  const x = (v: number) => (v - 50) / 59.2;
  const y = (v: number) => (59.2 - v) / 59.2;
  const s = new Shape();
  let [px, py] = n;
  s.moveTo(x(px), y(py));
  for (let i = 2; i + 5 < n.length; i += 6) {
    const [ax, ay, bx, by, ex, ey] = n.slice(i, i + 6);
    s.bezierCurveTo(x(px + ax), y(py + ay), x(px + bx), y(py + by), x(px + ex), y(py + ey));
    px += ex;
    py += ey;
  }
  return s;
}

/** The session tracker lives in the GNOME desktop: GNOME's foot, as thick as a cookie. */
export function gnomeGeometry(): BufferGeometry {
  return mergeGeometries(
    FOOT.map((d) => paint(solid(outline(d), 0.5, 0.09), plain(O.gnome.foot), 0.3)),
  )!;
}

/** One ring of a limb: its centre and its radius, `flat` narrows it from side to side. */
type Ring = [x: number, y: number, z: number, radius: number, flat?: number];

/** A rounded limb through the rings, bent only up, down, forwards and backwards. */
function limb(rings: Ring[], sides = 8): BufferGeometry {
  const points: number[] = [];
  const index: number[] = [];
  rings.forEach(([x, y, z, radius, flat = 1], i) => {
    const [x0, y0] = rings[Math.max(0, i - 1)];
    const [x1, y1] = rings[Math.min(rings.length - 1, i + 1)];
    const length = Math.hypot(x1 - x0, y1 - y0) || 1;
    for (let k = 0; k < sides; k++) {
      const at = ((k + 0.5) / sides) * TURN;
      const up = Math.cos(at) * radius;
      points.push(x - ((y1 - y0) / length) * up, y + ((x1 - x0) / length) * up);
      points.push(z + Math.sin(at) * radius * flat);
      if (i === 0) continue;
      const [p, q] = [(i - 1) * sides + k, (i - 1) * sides + ((k + 1) % sides)];
      index.push(p, q, p + sides, q, q + sides, p + sides);
    }
  });
  // both ends are closed with a fan around their centre
  for (const end of [0, rings.length - 1]) {
    const centre = points.length / 3;
    points.push(...(rings[end].slice(0, 3) as number[]));
    for (let k = 0; k < sides; k++) {
      const [p, q] = [end * sides + k, end * sides + ((k + 1) % sides)];
      index.push(centre, ...(end ? [p, q] : [q, p]));
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  g.setIndex(index);
  return g;
}

/**
 * Casement's sausage dog, from the game on its website: long back, short legs, big ears and
 * the lime collar. He looks along +x and stands on y = -1. His tail is separate, so it can wag.
 */
export function dachshundGeometry(): BufferGeometry {
  const D = O.dachshund;
  const rng = createRng(12);
  const coat = facets(rng, D.coat, 0.07);
  const tan = facets(rng, D.tan, 0.06);
  const dark = facets(rng, D.ear, 0.08);
  const ink = plain(D.ink);
  const blob = (r: number, x: number, y: number, z: number, detail = 1) =>
    new IcosahedronGeometry(r, detail).translate(x, y, z);

  const body = limb(
    [
      [-1.5, -0.3, 0, 0.14],
      [-1.4, -0.31, 0, 0.29],
      [-1.12, -0.32, 0, 0.38],
      [-0.6, -0.32, 0, 0.36],
      [-0.05, -0.33, 0, 0.35],
      [0.45, -0.33, 0, 0.39],
      [0.85, -0.3, 0, 0.42],
      [1.1, -0.22, 0, 0.33],
      [1.22, -0.16, 0, 0.16],
    ],
    10,
  );
  const parts = [
    // a tan bib under the neck
    paint(body, (m) => (m.x > 0.98 && m.y < -0.2 ? tan() : coat())),
    paint(
      limb([
        [0.78, -0.2, 0, 0.34],
        [0.98, 0.08, 0, 0.28],
        [1.13, 0.34, 0, 0.24],
        [1.22, 0.52, 0, 0.22],
      ]),
      coat,
    ),
    paint(
      limb([
        [0.945, 0.115, 0, 0.32],
        [1.005, 0.215, 0, 0.305],
      ]),
      plain(D.collar),
      0.55,
    ),
    // skull, brow and the long nose, tan underneath
    paint(
      limb(
        [
          [0.96, 0.6, 0, 0.12],
          [1.04, 0.62, 0, 0.25],
          [1.24, 0.63, 0, 0.31],
          [1.46, 0.58, 0, 0.27],
          [1.66, 0.51, 0, 0.18],
          [1.95, 0.45, 0, 0.145],
          [2.12, 0.43, 0, 0.1],
        ],
        10,
      ),
      (m) => (m.x > 1.36 && m.y < 0.5 ? tan() : coat()),
    ),
    paint(blob(0.095, 2.15, 0.5, 0), ink),
  ];
  for (const side of [-1, 1]) {
    parts.push(
      paint(blob(0.062, 1.5, 0.7, side * 0.205), ink),
      paint(blob(0.02, 1.535, 0.735, side * 0.255, 0), plain('#ffffff'), 1),
      // the ear hangs from the top of the head
      paint(
        limb([
          [1.16, 0.83, side * 0.2, 0.06, 0.9],
          [1.12, 0.7, side * 0.31, 0.16, 0.4],
          [1.08, 0.42, side * 0.355, 0.2, 0.26],
          [1.07, 0.16, side * 0.35, 0.17, 0.26],
          [1.08, 0.05, side * 0.34, 0.08, 0.4],
        ]),
        dark,
      ),
    );
    for (const x of [-1.12, 0.8]) {
      const z = side * 0.23;
      const hind = x < 0;
      parts.push(
        paint(
          limb([
            [x, -0.32, z, hind ? 0.27 : 0.22, 0.6],
            [x + (hind ? -0.03 : 0.02), -0.62, z, hind ? 0.19 : 0.16, 0.8],
            [x, -0.84, z, 0.115],
            [x + 0.01, -0.93, z, 0.11],
          ]),
          coat,
        ),
        paint(
          blob(1, 0, 0, 0)
            .scale(0.18, 0.085, 0.125)
            .translate(x + 0.07, -0.915, z),
          tan,
        ),
      );
    }
  }
  return mergeGeometries(parts)!;
}

/** The dachshund's tail, starting at the origin. */
export function tailGeometry(): BufferGeometry {
  return paint(
    limb(
      [
        [0.1, -0.04, 0, 0.12],
        [-0.12, 0.05, 0, 0.1],
        [-0.34, 0.22, 0, 0.075],
        [-0.5, 0.46, 0, 0.05],
        [-0.57, 0.68, 0, 0.022],
      ],
      6,
    ),
    facets(createRng(4), O.dachshund.coat, 0.07),
  );
}

/** A small light on its way around the planet. */
export const lightGeometry = (hex: string) => paint(new IcosahedronGeometry(1, 1), plain(hex), 1);

export function rockyGeometry(seed: number, hex: string): BufferGeometry {
  const col = new Color(hex);
  const shade = (k: number) => `#${col.clone().multiplyScalar(k).getHexString()}`;
  return ground(seed, [hex, shade(0.92), shade(1.08)], shade(0.62), 0.1);
}

/** The sun lights itself, a little brighter or deeper per face. */
export function sunGeometry(): BufferGeometry {
  const rng = createRng(7);
  return paint(
    ball(2, (v) => 1 + noise3(rng, v, 1.4) * 0.03),
    facets(rng, O.sun, 0.06),
    1,
  );
}
