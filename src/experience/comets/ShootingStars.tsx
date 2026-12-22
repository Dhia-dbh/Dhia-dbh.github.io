import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { camera as CAM, shootingStars as S, timeline, ui } from '../../config/theme';
import { profile } from '../../content/site';
import { mulberry32, smoothstep } from '../../lib/random';
import { tl } from '../../lib/timeline';
import { pathPose } from '../camera/path';
import { glowMaterial, glowTexture } from '../glow';
import { shared } from '../world/atmosphere';
import { starFragment, starVertex } from '../world/Sky';
import { NEAR_LAYER, starsLive } from './live';

const TURN = Math.PI * 2;
const FONT = '900 84px "Big Shoulders Display", "Arial Narrow", sans-serif';
const LABEL = { width: 512, height: 128 };

// The tail is a ribbon along the orbit behind the head. Its points are worked out here from
// the orbit's middle and two half axes, and it is widened on the screen, so it stays smooth
// and equally thin from every side.
const tailVertex = /* glsl */ `
  attribute float aBack;
  attribute float aSide;
  uniform vec3 uMiddle;
  uniform vec3 uAcross;
  uniform vec3 uUp;
  uniform float uAngle;
  uniform float uLength;
  uniform float uWidth;
  uniform float uAspect;
  varying float vBack;
  varying float vSide;
  varying float vFar;
  vec4 at(float a) {
    vec3 p = uMiddle + cos(a) * uAcross + sin(a) * uUp;
    return projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
  void main() {
    float a = uAngle - aBack * uLength;
    vec4 here = at(a);
    vec4 next = at(a + 0.01);
    vec2 way = (next.xy / next.w - here.xy / here.w) * vec2(uAspect, 1.0);
    way = normalize(way + 1e-6);
    vec2 side = vec2(-way.y / uAspect, way.x);
    float nearer = ${S.distance.toFixed(1)} / here.w;
    here.xy += side * aSide * uWidth * nearer * (1.0 - aBack * 0.85) * here.w;
    vBack = aBack;
    vSide = aSide;
    vFar = sin(a);
    gl_Position = here;
  }
`;

const tailFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uHalf;
  varying float vBack;
  varying float vSide;
  varying float vFar;
  void main() {
    // drawn twice: the far half of the orbit behind the portrait, the near half in front
    if (vFar * uHalf < 0.0) discard;
    float along = pow(1.0 - vBack, 2.2);
    float core = 1.0 - abs(vSide);
    vec3 col = mix(uColor, vec3(1.0), along * core * 0.7);
    gl_FragColor = vec4(col * along * core * core * uOpacity, 1.0);
    #include <colorspace_fragment>
  }
`;

function tailGeometry(steps = 72) {
  const back = new Float32Array((steps + 1) * 2);
  const side = new Float32Array((steps + 1) * 2);
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    back[i * 2] = back[i * 2 + 1] = i / steps;
    side[i * 2] = -1;
    side[i * 2 + 1] = 1;
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(back.length * 3), 3));
  g.setAttribute('aBack', new BufferAttribute(back, 1));
  g.setAttribute('aSide', new BufferAttribute(side, 1));
  g.setIndex(index);
  return g;
}

/** A word drawn into a texture, so the portrait can cover it like everything else out there. */
function wordTexture(word: string) {
  const canvas = document.createElement('canvas');
  canvas.width = LABEL.width;
  canvas.height = LABEL.height;
  const ctx = canvas.getContext('2d')!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  let width = 0;
  const draw = () => {
    ctx.clearRect(0, 0, LABEL.width, LABEL.height);
    ctx.font = FONT;
    ctx.letterSpacing = '3px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ui.text;
    ctx.fillText(word.toUpperCase(), LABEL.width / 2, LABEL.height / 2 + 4);
    width = ctx.measureText(word.toUpperCase()).width / LABEL.width;
    texture.needsUpdate = true;
  };
  draw();
  // again once the display font is there (the loader waits for it too)
  document.fonts.load(FONT).then(draw, () => {});
  /** Share of the texture's width the word takes. */
  return { texture, share: () => width };
}

/** Small stars in space itself, not on the sky, so they stream past as the camera climbs. */
function passingStars(opacity: { value: number }) {
  const rand = mulberry32(4711);
  const n = S.passing;
  const pos = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const phase = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const depth = 40 + rand() * 170;
    pos.set([(rand() - 0.5) * depth * 2, 236 + rand() * 260, 26 - depth], i * 3);
    size[i] = 1.2 + (rand() * 130) / depth;
    phase[i] = rand();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(pos, 3));
  geometry.setAttribute('aSize', new BufferAttribute(size, 1));
  geometry.setAttribute('aPhase', new BufferAttribute(phase, 1));
  const material = new ShaderMaterial({
    uniforms: {
      uTime: shared.uTime,
      uStarOpacity: opacity,
      uTwinkle: shared.uTwinkle,
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: starVertex,
    fragmentShader: starFragment,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const points = new Points(geometry, material);
  points.raycast = () => {};
  points.frustumCulled = false;
  return points;
}

/**
 * The last stop of the climb, beyond the project planets: three shooting stars on wide orbits
 * around the portrait, each with a word. The far half of an orbit runs behind the portrait and
 * the name, the near half, where the stars are biggest, in front.
 */
export function ShootingStars() {
  const group = useRef<Group>(null);
  const size = useThree((s) => s.size);
  const aspect = size.width / size.height;

  const sky = useMemo(() => {
    const trash: { dispose: () => void }[] = [];
    const keep = <T extends { dispose: () => void }>(o: T) => {
      trash.push(o);
      return o;
    };
    const passingOpacity = { value: 0 };
    const passing = passingStars(passingOpacity);
    keep(passing.geometry);
    keep(passing.material);

    const glow = keep(glowTexture());
    const ribbon = keep(tailGeometry());
    const root = new Group();
    const stars = profile.steps.map((word, i) => {
      const { color } = S.orbits[i % S.orbits.length];
      const orbit = { middle: new Vector3(), across: new Vector3(), up: new Vector3() };
      const tail = {
        uMiddle: { value: orbit.middle },
        uAcross: { value: orbit.across },
        uUp: { value: orbit.up },
        uAngle: { value: 0 },
        uLength: { value: S.tail * TURN },
        uWidth: { value: S.tailWidth / 900 },
        uAspect: { value: 1 },
        uColor: { value: new Color(color) },
        uOpacity: { value: 0 },
      };
      const routeMaterial = keep(
        new PointsMaterial({
          color,
          size: 0.3,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          fog: false,
        }),
      );
      // tail and dotted route in two halves, the far one first
      const halves = [1, -1].map((half) => {
        const ribbonHalf = new Mesh(
          ribbon,
          keep(
            new ShaderMaterial({
              uniforms: { ...tail, uHalf: { value: half } },
              vertexShader: tailVertex,
              fragmentShader: tailFragment,
              transparent: true,
              depthWrite: false,
              depthTest: false,
              blending: AdditiveBlending,
            }),
          ),
        );
        const route = new Points(keep(new BufferGeometry()), routeMaterial);
        if (half < 0) {
          ribbonHalf.layers.set(NEAR_LAYER);
          route.layers.set(NEAR_LAYER);
        }
        return { ribbonHalf, route };
      });
      const halo = new Sprite(keep(glowMaterial(glow, color, 0)));
      halo.scale.setScalar(9);
      const heart = new Sprite(keep(glowMaterial(glow, '#ffffff', 0)));
      heart.scale.setScalar(3);
      const text = wordTexture(word);
      keep(text.texture);
      const label = new Sprite(
        keep(
          new SpriteMaterial({
            map: text.texture,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            depthTest: false,
            fog: false,
          }),
        ),
      );
      // the word fills two thirds of its texture's height
      const height = (S.word * LABEL.height) / 84;
      const width = (height * LABEL.width) / LABEL.height;
      label.scale.set(width, height, 1);
      const parts = [...halves.flatMap((h) => [h.route, h.ribbonHalf]), halo, heart, label];
      for (const o of parts) {
        o.raycast = () => {};
        o.frustumCulled = false;
      }
      root.add(...parts);
      return { orbit, tail, halves, routeMaterial, halo, heart, label, width, text };
    });
    return {
      passing,
      passingOpacity,
      root,
      stars,
      dispose: () => trash.forEach((o) => o.dispose()),
    };
  }, []);
  useEffect(
    () => () => {
      starsLive.root = null;
      sky.dispose();
    },
    [sky],
  );

  // Hung in front of the camera's last pose, so the climb brings them down into view
  const frame = useMemo(() => {
    const cam = new PerspectiveCamera();
    const target = new Vector3();
    pathPose(timeline.rise[1], cam.position, target);
    cam.lookAt(target);
    return cam;
  }, []);

  useEffect(() => {
    const halfH = Math.tan((CAM.fov * Math.PI) / 360) * aspect;
    // the orbit looks widest where it is nearer than its middle
    const reach = S.reach * halfH * Math.sqrt(S.distance ** 2 - S.depth ** 2);
    const dots = 75; // per half
    sky.stars.forEach(({ orbit, tail, halves }, i) => {
      const lean = MathUtils.degToRad(S.orbits[i % S.orbits.length].lean);
      orbit.middle.set(0, S.middle, -S.distance);
      orbit.across.set(reach, Math.tan(lean) * Math.min(reach, 62), 0);
      orbit.up.set(0, S.rise, -S.depth);
      tail.uAspect.value = aspect;
      const p = new Vector3();
      halves.forEach(({ route }, half) => {
        const at = new Float32Array(dots * 3);
        for (let k = 0; k < dots; k++) {
          place(p, orbit, (half + k / dots) * Math.PI).toArray(at, k * 3);
        }
        route.geometry.setAttribute('position', new BufferAttribute(at, 3));
      });
    });
  }, [sky, aspect]);

  const head = useMemo(() => new Vector3(), []);
  useFrame(({ camera }) => {
    const g = group.current;
    if (!g) return;
    starsLive.root = null;
    g.visible = tl.orbit > 0.6;
    if (!g.visible) return;
    sky.passingOpacity.value = smoothstep(0.6, 1, tl.orbit);
    const shown = smoothstep(0.82, 1, tl.rise);
    sky.root.visible = shown > 0;
    if (!sky.root.visible) return;
    starsLive.root = sky.root;

    const turn = (shared.uTime.value / S.period + S.start / 360) * TURN;
    sky.stars.forEach((star, i) => {
      const a = turn - (i / sky.stars.length) * TURN;
      place(head, star.orbit, a);
      star.halo.position.copy(head);
      star.heart.position.copy(head);
      star.tail.uAngle.value = a;
      star.tail.uOpacity.value = shown;
      star.routeMaterial.opacity = shown * 0.3;
      star.halo.material.opacity = shown * 0.85;
      star.heart.material.opacity = shown;
      star.label.material.opacity = shown;
      // it changes sides at the ends of the orbit, where there is nothing to jump over
      const near = Math.sin(a) < 0;
      for (const o of [star.halo, star.heart, star.label]) o.layers.set(near ? NEAR_LAYER : 0);
      // the word rides beside the star at the ends of the orbit and under it in between, so in
      // front it crosses the chest and not the face
      star.label.position.set(
        head.x - Math.cos(a) * ((star.width * star.text.share()) / 2 + 2.2),
        head.y - Math.sin(a) ** 2 * (S.word / 2 + 1.7),
        head.z,
      );
      const distance = -head.z;
      head.applyMatrix4(sky.root.matrixWorld).project(camera);
      starsLive.heads[i] = [head.x, head.y, distance, near ? 1 : 0];
    });
  });

  return (
    <group ref={group} visible={false}>
      <primitive object={sky.passing} />
      <group position={frame.position} quaternion={frame.quaternion}>
        <primitive object={sky.root} />
      </group>
    </group>
  );
}

/** Point of an orbit: 0 is its right end, a quarter turn later it is at its far side. */
function place(out: Vector3, o: { middle: Vector3; across: Vector3; up: Vector3 }, a: number) {
  return out
    .copy(o.middle)
    .addScaledVector(o.across, Math.cos(a))
    .addScaledVector(o.up, Math.sin(a));
}
