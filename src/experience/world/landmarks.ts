import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { landmarkColors as C, windowGlow } from '../../config/theme';
import type { LandmarkKind } from '../../content/site';
import { createRng, type Rng } from '../../lib/random';

export interface Glow {
  position: Vector3;
  color: Color;
  size: number;
  /** Blinks instead of glowing steadily. */
  blink?: boolean;
}

export interface LandmarkBuild {
  /** Merged, vertex-colored, flat-shaded body. */
  solid: BufferGeometry;
  /** Windows and LEDs: position, aGlow (color when lit), aThreshold (night level to switch on). */
  lights: BufferGeometry;
  glows: Glow[];
  height: number;
  /** Named points in landmark space for separate props (flags, signs, the crew). */
  anchors: Record<string, Vector3>;
  /** Circles (x, z, radius) in landmark space where no trees may grow. */
  clearings: [number, number, number][];
}

type Face = 'front' | 'back' | 'left' | 'right';

const m4 = new Matrix4();
const q = new Quaternion();
const e = new Euler();
const s1 = new Vector3(1, 1, 1);

/** Collects primitives, bakes their transforms and colors, then merges them. */
class Kit {
  private solids: BufferGeometry[] = [];
  private lights: BufferGeometry[] = [];
  glows: Glow[] = [];
  height = 0;
  anchors: Record<string, Vector3> = {};
  clearings: [number, number, number][] = [];
  readonly rng: Rng;

  constructor(seed: number) {
    this.rng = createRng(seed);
  }

  private bake(geo: BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    e.set(rx, ry, rz);
    q.setFromEuler(e);
    m4.compose(new Vector3(x, y, z), q, s1);
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    g.applyMatrix4(m4);
    g.deleteAttribute('uv');
    g.computeBoundingBox();
    this.height = Math.max(this.height, g.boundingBox!.max.y);
    return g;
  }

  add(geo: BufferGeometry, color: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    const g = this.bake(geo, x, y, z, rx, ry, rz);
    const c = new Color(color);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new BufferAttribute(arr, 3));
    if (!g.attributes.normal) g.computeVertexNormals();
    this.solids.push(g);
    return this;
  }

  box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, ry = 0) {
    return this.add(new BoxGeometry(w, h, d), color, x, y + h / 2, z, 0, ry);
  }

  cyl(
    rt: number,
    rb: number,
    h: number,
    seg: number,
    color: string,
    x: number,
    y: number,
    z: number,
    rx = 0,
    rz = 0,
  ) {
    return this.add(new CylinderGeometry(rt, rb, h, seg), color, x, y + h / 2, z, rx, 0, rz);
  }

  cone(r: number, h: number, seg: number, color: string, x: number, y: number, z: number, ry = 0) {
    return this.add(new ConeGeometry(r, h, seg), color, x, y + h / 2, z, 0, ry);
  }

  /** Gable roof: triangular prism, ridge along x. */
  prism(w: number, h: number, d: number, color: string, x: number, y: number, z: number, ry = 0) {
    const hw = w / 2;
    const hd = d / 2;
    const v = [
      [-hw, 0, -hd],
      [-hw, 0, hd],
      [-hw, h, 0],
      [hw, 0, -hd],
      [hw, 0, hd],
      [hw, h, 0],
    ];
    const tris = [
      [0, 1, 2],
      [3, 5, 4],
      [1, 4, 5],
      [1, 5, 2],
      [0, 2, 5],
      [0, 5, 3],
      [0, 3, 4],
      [0, 4, 1],
    ];
    const pos = new Float32Array(tris.flatMap((t) => t.flatMap((i) => v[i])));
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return this.add(g, color, x, y, z, 0, ry);
  }

  /** A light (window, LED, ring). Lit color `glow`, switches on when night passes `threshold`. */
  light(
    geo: BufferGeometry,
    x: number,
    y: number,
    z: number,
    ry = 0,
    glow = windowGlow,
    threshold?: number,
  ) {
    const g = this.bake(geo, x, y, z, 0, ry);
    const n = g.attributes.position.count;
    const c = new Color(glow);
    const th = threshold ?? this.rng.range(0.2, 0.85);
    const glowArr = new Float32Array(n * 3);
    const thArr = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      glowArr.set([c.r, c.g, c.b], i * 3);
      thArr[i] = th;
    }
    g.setAttribute('aGlow', new BufferAttribute(glowArr, 3));
    g.setAttribute('aThreshold', new BufferAttribute(thArr, 1));
    g.deleteAttribute('normal');
    this.lights.push(g);
    return this;
  }

  /** Grid of windows on the faces of a box centred at (cx, cz) with footprint w x d. */
  facade(
    cx: number,
    cz: number,
    w: number,
    d: number,
    faces: Face[],
    opts: {
      y0: number;
      rows: number;
      rowH: number;
      cols: number;
      winW: number;
      winH: number;
      glow?: string;
    },
  ) {
    for (const f of faces) {
      const along = f === 'front' || f === 'back' ? w : d;
      for (let r = 0; r < opts.rows; r++) {
        for (let c = 0; c < opts.cols; c++) {
          const t = opts.cols === 1 ? 0 : (c / (opts.cols - 1) - 0.5) * along * 0.7;
          const y = opts.y0 + r * opts.rowH;
          const plane = new PlaneGeometry(opts.winW, opts.winH);
          const off = 0.03;
          if (f === 'front') this.light(plane, cx + t, y, cz + d / 2 + off, 0, opts.glow);
          if (f === 'back') this.light(plane, cx - t, y, cz - d / 2 - off, Math.PI, opts.glow);
          if (f === 'right') this.light(plane, cx + w / 2 + off, y, cz - t, Math.PI / 2, opts.glow);
          if (f === 'left') this.light(plane, cx - w / 2 - off, y, cz + t, -Math.PI / 2, opts.glow);
        }
      }
    }
    return this;
  }

  glow(x: number, y: number, z: number, color: string, size: number, blink = false) {
    this.glows.push({ position: new Vector3(x, y, z), color: new Color(color), size, blink });
    return this;
  }

  anchor(name: string, x: number, y: number, z: number) {
    this.anchors[name] = new Vector3(x, y, z);
    return this;
  }

  /** Keeps trees out of a circle, so props and facades stay visible. */
  clear(x: number, z: number, r: number) {
    this.clearings.push([x, z, r]);
    return this;
  }

  build(): LandmarkBuild {
    const solid = mergeGeometries(this.solids, false)!;
    const lights = mergeGeometries(this.lights, false)!;
    this.solids.forEach((g) => g.dispose());
    this.lights.forEach((g) => g.dispose());
    solid.computeBoundingSphere();
    return {
      solid,
      lights,
      glows: this.glows,
      height: this.height,
      anchors: this.anchors,
      clearings: this.clearings,
    };
  }
}

/** A neoclassical university hall: portico and pediment, two wings, a copper dome. */
function university(k: Kit) {
  // stepped plinth and front stairs
  k.box(9.2, 0.3, 6.0, C.stoneDark, 0, 0, 0.1).box(8.6, 0.3, 5.4, C.stone, 0, 0.3, 0);
  k.box(3.6, 0.2, 0.45, C.stone, 0, 0.2, 2.9).box(3.8, 0.2, 0.45, C.stoneDark, 0, 0, 3.3);

  // central hall
  k.box(3.8, 3.3, 3.6, C.stone, 0, 0.6, -0.5);
  k.box(4.1, 0.3, 3.9, C.stoneDark, 0, 3.9, -0.5);
  k.box(0.9, 1.6, 0.05, C.metalDark, 0, 0.6, 1.32);

  // wings with gabled roofs facing the front
  for (const sx of [-1, 1]) {
    const x = sx * 3.05;
    k.box(2.3, 2.6, 3.2, C.stone, x, 0.6, -0.6);
    k.box(2.5, 0.22, 3.4, C.stoneDark, x, 3.2, -0.6);
    k.prism(3.4, 0.75, 2.5, C.roof, x, 3.42, -0.6, Math.PI / 2);
    k.facade(x, -0.6, 2.3, 3.2, ['front'], {
      y0: 1.35,
      rows: 2,
      rowH: 0.95,
      cols: 2,
      winW: 0.42,
      winH: 0.62,
    });
    k.facade(x, -0.6, 2.3, 3.2, [sx < 0 ? 'left' : 'right'], {
      y0: 1.35,
      rows: 2,
      rowH: 0.95,
      cols: 3,
      winW: 0.42,
      winH: 0.62,
    });
  }

  // portico: four columns, entablature, triangular pediment with a round window
  for (let i = 0; i < 4; i++) k.cyl(0.19, 0.22, 2.75, 8, C.column, -1.35 + i * 0.9, 0.6, 2.2);
  k.box(3.9, 0.4, 1.55, C.stoneDark, 0, 3.35, 1.75);
  k.prism(1.55, 0.85, 3.9, C.stone, 0, 3.75, 1.75, Math.PI / 2);
  k.light(
    new CylinderGeometry(0.26, 0.26, 0.05, 14).rotateX(Math.PI / 2),
    0,
    4.08,
    2.54,
    0,
    '#fff1c4',
    0.3,
  );
  k.facade(0, -0.5, 3.8, 3.6, ['left', 'right'], {
    y0: 1.6,
    rows: 2,
    rowH: 1.05,
    cols: 2,
    winW: 0.45,
    winH: 0.7,
  });

  // dome on a drum, lantern and flagpole
  k.cyl(1.25, 1.3, 0.85, 14, C.stone, 0, 4.2, -0.5);
  k.box(2.9, 0.12, 0.12, C.stoneDark, 0, 4.85, -0.5);
  k.add(new SphereGeometry(1.25, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), C.copper, 0, 5.05, -0.5);
  k.cyl(0.24, 0.28, 0.45, 8, C.stone, 0, 6.25, -0.5);
  k.cone(0.32, 0.4, 8, C.copper, 0, 6.7, -0.5);
  k.cyl(0.035, 0.035, 2.3, 5, C.metalDark, 0, 7.0, -0.5);
  k.anchor('flag', 0, 9.25, -0.5);

  k.glow(0, 4.08, 2.7, '#fff1c4', 1.8);
  k.clear(0, 3.6, 3.2);
}

function observatory(k: Kit) {
  // lab building
  k.box(5.2, 2.4, 3.2, C.wallLight, -1.6, 0, 0.8).box(5.5, 0.25, 3.5, C.metalDark, -1.6, 2.4, 0.8);
  k.facade(-1.6, 0.8, 5.2, 3.2, ['front', 'left'], {
    y0: 1.3,
    rows: 1,
    rowH: 1,
    cols: 4,
    winW: 0.75,
    winH: 0.9,
  });
  // observatory tower and dome
  k.cyl(1.8, 1.9, 3.0, 12, C.wallLight, 2.3, 0, -0.9);
  k.add(new SphereGeometry(1.9, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), C.dome, 2.3, 3.0, -0.9);
  k.box(0.5, 0.6, 1.9, C.metalDark, 2.3, 4.25, 0.05);
  k.add(new CylinderGeometry(0.3, 0.36, 2.6, 8), C.metalDark, 2.3, 4.6, 0.6, 0.9, 0, 0);
  k.facade(2.3, -0.9, 3.6, 3.6, ['front'], {
    y0: 1.5,
    rows: 1,
    rowH: 1,
    cols: 1,
    winW: 0.6,
    winH: 0.9,
  });
  // flagpole on the lab roof
  k.cyl(0.04, 0.04, 2.6, 5, C.metalDark, -3.8, 2.65, -0.3);
  k.anchor('flag', -3.8, 5.2, -0.3);
  // signboard for the university and lab logos, lit at night (posts reach into the slope)
  for (const px of [0.15, 3.95]) k.cyl(0.08, 0.08, 2.0, 6, C.metalDark, px, -1.1, 3.0);
  k.box(4.9, 2.2, 0.12, C.metalDark, 2.05, 0.75, 3.0);
  k.anchor('sign', 2.05, 1.85, 3.07);
  k.glow(2.05, 3.15, 3.4, '#fff1c4', 1.6);
  k.clear(-2.1, 4.4, 2.8).clear(2.05, 4.8, 3.2);
  // battery cells: the thesis was about battery state of charge
  for (let i = 0; i < 3; i++) {
    const x = -3.2 + i * 1.1;
    k.cyl(0.42, 0.42, 1.6, 10, C.battery, x, 0, 3.4);
    k.cyl(0.42, 0.42, 0.22, 10, C.batteryCap, x, 1.6, 3.4);
    k.cyl(0.16, 0.16, 0.16, 8, C.batteryCap, x, 1.82, 3.4);
    // charge indicator, lights up at night
    k.light(new PlaneGeometry(0.34, 0.9 - i * 0.22), x, 0.65 - i * 0.11, 3.83, 0, C.ledGreen, -1);
  }
  k.glow(2.3, 4.5, 0.2, '#bfe0ff', 2.0);
}

function office(k: Kit) {
  k.box(6.2, 1.2, 4.6, C.wallLight, 0, 0, 0.4);
  k.box(2.7, 7.6, 2.7, C.glassBlue, -1.2, 1.2, -0.6);
  k.box(2.9, 0.3, 2.9, C.metalDark, -1.2, 8.8, -0.6);
  k.cyl(0.05, 0.08, 2.4, 5, C.metal, -1.2, 9.1, -0.6);
  k.box(2.3, 5.0, 2.3, C.glassBlueLight, 1.9, 1.2, 0.9);
  k.box(2.5, 0.28, 2.5, C.metalDark, 1.9, 6.2, 0.9);
  k.facade(-1.2, -0.6, 2.7, 2.7, ['front', 'left', 'right'], {
    y0: 2.0,
    rows: 8,
    rowH: 0.82,
    cols: 3,
    winW: 0.5,
    winH: 0.45,
  });
  k.facade(1.9, 0.9, 2.3, 2.3, ['front', 'right', 'left'], {
    y0: 2.0,
    rows: 5,
    rowH: 0.82,
    cols: 3,
    winW: 0.45,
    winH: 0.45,
  });
  k.facade(0, 0.4, 6.2, 4.6, ['front'], {
    y0: 0.55,
    rows: 1,
    rowH: 1,
    cols: 5,
    winW: 0.7,
    winH: 0.5,
  });
  // document conveyor: automation pipelines
  k.box(5.2, 0.35, 0.9, C.metalDark, 0.4, 0, 3.6);
  for (let i = 0; i < 3; i++) k.box(0.7, 0.6, 0.6, C.crate, -1.3 + i * 1.7, 0.35, 3.6, 0.2 * i);
  k.glow(-1.2, 11.5, -0.6, C.signalRed, 1.6, true);
}

function antenna(k: Kit) {
  // radio dish listening to signals, tilted up towards the viewer
  k.cyl(0.6, 0.9, 1.4, 8, C.wallLight, -1.6, 0, 0.6);
  k.cyl(0.18, 0.18, 1.5, 6, C.metal, -1.6, 1.4, 0.6);
  const tilt = Math.PI - 0.75;
  k.add(
    new SphereGeometry(2.4, 14, 5, 0, Math.PI * 2, 0, 0.95),
    C.dome,
    -1.6,
    4.65,
    2.23,
    -tilt,
    0,
    0,
  );
  k.add(new CylinderGeometry(0.06, 0.06, 1.6, 5), C.metal, -1.6, 3.49, 1.15, 0.75, 0, 0);
  k.add(new SphereGeometry(0.22, 8, 6), C.metalDark, -1.6, 4.07, 1.69);
  // lattice mast with red and white bands
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    const r0 = 0.55 - i * 0.07;
    k.cyl(r0 - 0.07, r0, 1.5, 4, i % 2 ? C.mastWhite : C.mastRed, 2.6, i * 1.5, -1.2);
  }
  // signal rings light up at night: brain waves on the air
  for (let i = 0; i < 3; i++) {
    const ring = new TorusGeometry(0.9 + i * 0.45, 0.05, 4, 20);
    ring.rotateX(Math.PI / 2);
    k.light(ring, 2.6, 6.0 + i * 0.9, -1.2, 0, C.ledCyan, 0.3 + i * 0.12);
  }
  // control hut and a podium with a trophy
  k.box(2.0, 1.4, 1.6, C.wallWarm, 2.4, 0, 1.9).prism(2.1, 0.6, 1.7, C.roof, 2.4, 1.4, 1.9);
  k.facade(2.4, 1.9, 2.0, 1.6, ['front'], {
    y0: 0.8,
    rows: 1,
    rowH: 1,
    cols: 2,
    winW: 0.45,
    winH: 0.45,
  });
  k.box(0.8, 0.9, 0.8, C.stone, 0.2, 0, 3.4)
    .box(0.8, 0.6, 0.8, C.stone, -0.6, 0, 3.4)
    .box(0.8, 0.4, 0.8, C.stone, 1.0, 0, 3.4);
  k.cyl(0.1, 0.18, 0.2, 6, C.gold, 0.2, 0.9, 3.4).cyl(0.34, 0.12, 0.45, 8, C.gold, 0.2, 1.1, 3.4);
  k.glow(2.6, 9.2, -1.2, C.signalRed, 1.8, true);
}

function workshop(k: Kit) {
  k.box(4.8, 2.5, 3.4, C.wallWarm, -0.9, 0, 0.3);
  k.prism(5.1, 1.3, 3.8, C.roof, -0.9, 2.5, 0.3);
  k.box(1.5, 1.8, 0.1, C.metalDark, -0.9, 0, 2.02);
  k.facade(-0.9, 0.3, 4.8, 3.4, ['front'], {
    y0: 1.5,
    rows: 1,
    rowH: 1,
    cols: 2,
    winW: 0.6,
    winH: 0.6,
  });
  k.facade(-0.9, 0.3, 4.8, 3.4, ['left', 'right'], {
    y0: 1.4,
    rows: 1,
    rowH: 1,
    cols: 2,
    winW: 0.6,
    winH: 0.6,
  });
  // crane
  k.box(0.35, 7.0, 0.35, C.crane, 2.8, 0, -0.8);
  k.box(6.0, 0.3, 0.3, C.crane, 1.8, 7.0, -0.8);
  k.box(0.9, 0.6, 0.6, C.metalDark, -0.8, 6.7, -0.8);
  k.cyl(0.02, 0.02, 2.6, 4, C.metalDark, 4.3, 4.4, -0.8);
  k.box(0.8, 0.7, 0.8, C.crate, 4.3, 3.7, -0.8, 0.3);
  // gear
  const gx = -3.9;
  const gz = 2.6;
  k.add(new CylinderGeometry(0.9, 0.9, 0.3, 12), C.metal, gx, 1.25, gz, Math.PI / 2, 0, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    k.add(
      new BoxGeometry(0.32, 0.32, 0.3),
      C.metal,
      gx + Math.cos(a) * 1.0,
      1.25 + Math.sin(a) * 1.0,
      gz,
      0,
      0,
      a,
    );
  }
  k.box(0.6, 0.35, 0.6, C.metalDark, gx, 0, gz);
  k.box(0.9, 0.9, 0.9, C.crate, 3.4, 0, 1.6, 0.4).box(0.7, 0.7, 0.7, C.crate, 3.5, 0.9, 1.5, 0.1);
  k.glow(2.8, 7.4, -0.8, C.signalRed, 1.4, true);
  // the hackathon crew stands here: two hold the prize check, one tosses the trophy
  k.anchor('check', -1.0, 0, 2.95).anchor('trophy', 2.05, 0, 3.15);
  k.clear(0.4, 3.6, 3.6);
}

function servers(k: Kit) {
  k.box(5.4, 1.8, 3.4, C.wallLight, 0, 0, -0.9);
  k.box(5.6, 0.2, 3.6, C.metalDark, 0, 1.8, -0.9);
  for (let i = 0; i < 3; i++) k.cyl(0.42, 0.42, 0.35, 10, C.metal, -1.6 + i * 1.6, 2.0, -0.9);
  k.facade(0, -0.9, 5.4, 3.4, ['left', 'right'], {
    y0: 1.0,
    rows: 1,
    rowH: 1,
    cols: 3,
    winW: 0.5,
    winH: 0.4,
  });
  // rack row with LEDs
  for (let i = 0; i < 4; i++) {
    const x = -2.1 + i * 1.4;
    k.box(1.05, 2.8, 1.1, C.serverRack, x, 0, 2.2);
    for (let r = 0; r < 6; r++) {
      const led = r % 3 === 0 ? C.ledCyan : C.ledGreen;
      k.light(new PlaneGeometry(0.7, 0.1), x, 0.5 + r * 0.38, 2.77, 0, led, -1);
    }
  }
  // cable trunk and cooling tower
  k.box(5.0, 0.25, 0.4, C.metalDark, 0, 2.8, 1.2);
  k.cyl(0.7, 0.9, 2.6, 10, C.metal, 3.6, 0, -1.6);
  k.glow(0, 2.2, 3.1, C.ledCyan, 3.0);
}

function books(k: Kit) {
  const colors = C.books;
  let y = 0;
  for (let i = 0; i < 7; i++) {
    const w = 3.6 - i * 0.18;
    const d = 2.5 - i * 0.1;
    const h = k.rng.range(0.55, 0.85);
    const ry = k.rng.range(-0.35, 0.35);
    k.box(w, h, d, colors[i % colors.length], 0, y, 0, ry);
    // page block, set back from the spine side
    k.box(
      w - 0.2,
      h * 0.7,
      d + 0.03,
      C.pages,
      0.1 * Math.cos(ry),
      y + h * 0.15,
      -0.1 * Math.sin(ry),
      ry,
    );
    y += h;
  }
  // reading-lamp lighthouse on top
  k.cyl(0.55, 0.65, 1.2, 8, C.mastWhite, 0, y, 0);
  k.cyl(0.62, 0.62, 0.12, 8, C.metalDark, 0, y + 1.2, 0);
  k.light(new CylinderGeometry(0.45, 0.45, 0.8, 8), 0, y + 1.72, 0, 0, '#fff0b8', 0.25);
  k.cone(0.7, 0.8, 8, C.roofWarm, 0, y + 2.12, 0);
  k.glow(0, y + 1.72, 0, '#ffe3a0', 4.5);
  // an open book at the foot of the tower
  k.add(new BoxGeometry(1.3, 0.08, 1.7), C.pages, -2.4, 0.25, 2.3, 0, 0.3, 0.18);
  k.add(new BoxGeometry(1.3, 0.08, 1.7), C.pages, -1.15, 0.25, 2.65, 0, 0.3, -0.18);
}

const builders: Record<LandmarkKind, (k: Kit) => void> = {
  university,
  observatory,
  office,
  antenna,
  workshop,
  servers,
  books,
};

export function buildLandmark(kind: LandmarkKind, seed: number): LandmarkBuild {
  const k = new Kit(seed * 31 + 5);
  builders[kind](k);
  return k.build();
}
