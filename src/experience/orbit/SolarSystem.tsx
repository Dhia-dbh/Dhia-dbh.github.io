import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  ShaderMaterial,
  Sprite,
  Vector3,
} from 'three';
import { orbit as O } from '../../config/theme';
import { projects, type Planet } from '../../content/site';
import { orbitLive, STEP, type OrbitLayout } from '../../lib/orbit';
import { smoothstep } from '../../lib/random';
import { useApp } from '../../lib/store';
import { tl } from '../../lib/timeline';
import { demosPosition, demosTarget } from '../camera/path';
import { glowMaterial, glowTexture } from '../glow';
import { shared } from '../world/atmosphere';
import {
  dachshundGeometry,
  gnomeGeometry,
  koGeometry,
  lightGeometry,
  rockyGeometry,
  sunGeometry,
  tailGeometry,
  timerRingGeometry,
  tomatoGeometry,
} from './planets';

const planetVertex = /* glsl */ `
  attribute vec3 color;
  attribute float aGlow;
  varying vec3 vColor;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  varying float vGlow;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vColor = color;
    vGlow = aGlow;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

// Lit by the sun of the system instead of the scene's moonlight. The planet in front is lit
// from behind, so a soft light from the camera's side keeps its face readable.
const planetFragment = /* glsl */ `
  uniform vec3 uSunPos;
  uniform vec3 uSunColor;
  uniform vec3 uFill;
  uniform vec3 uShade;
  uniform float uDim;
  varying vec3 vColor;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  varying float vGlow;
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 v = normalize(cameraPosition - vWorld);
    vec3 l = normalize(uSunPos - vWorld);
    float key = smoothstep(-0.3, 0.9, dot(n, l));
    float fill = smoothstep(-0.2, 1.0, dot(n, normalize(v + vec3(-0.45, 0.7, 0.0))));
    float rim = pow(1.0 - max(dot(n, v), 0.0), 2.5) * smoothstep(-0.1, 0.7, dot(n, l));
    vec3 lit = vColor * (uShade + uFill * fill * 0.8 + uSunColor * key * 0.7)
             + uSunColor * rim * 0.35;
    gl_FragColor = vec4(mix(lit, vColor, vGlow) * uDim, 1.0);
    #include <colorspace_fragment>
  }
`;

const TURN = Math.PI * 2;
const sunPos = { value: new Vector3() };

function planetMaterial(dim = 1) {
  return new ShaderMaterial({
    uniforms: {
      uSunPos: sunPos,
      uSunColor: { value: new Color('#ffd9a0') },
      uFill: { value: new Color(O.fill) },
      uShade: { value: new Color(O.shade) },
      uDim: { value: dim },
    },
    vertexShader: planetVertex,
    fragmentShader: planetFragment,
  });
}

/** One planet: a root the orbit moves, and `tick` for its own idle motion. */
interface Body {
  root: Group;
  /** `near` is 1 in front and -1 at the far side of the orbit. */
  tick: (t: number, near: number) => void;
}

type MeshFactory = (g: BufferGeometry, dim?: number) => Mesh;

function buildPlanet(planet: Planet, index: number, mesh: MeshFactory, glow: CanvasTexture): Body {
  const root = new Group();
  const spin = new Group();
  root.add(spin);

  if (planet.kind === 'tomato') {
    spin.add(mesh(tomatoGeometry()));
    const tilt = new Group();
    const ring = mesh(timerRingGeometry());
    tilt.add(ring);
    tilt.rotation.set(0.42, 0, -0.3);
    root.add(tilt);
    spin.rotation.set(0.22, 0, 0.1);
    return {
      root,
      tick: (t) => {
        spin.rotation.y = t * 0.16;
        ring.rotation.y = -t * 0.1;
      },
    };
  }

  if (planet.kind !== 'rocky') {
    // stands on the window, which would cover the lower half of anything centred here
    const stand = new Group();
    root.add(stand);
    stand.add(spin);
    spin.position.y = O.logoSize + 0.04;
    spin.scale.setScalar(O.logoSize);
    spin.rotation.x = 0.1;
    // In front it turns all the way round, a little slower while its face is showing. Beside
    // the front it finishes its turn and waits, so a logo always arrives face first.
    let turned = 0;
    let before = 0;
    const turn = (t: number, near: number) => {
      const step = Math.min(Math.max(t - before, 0), 0.1) * O.logoTurn;
      before = t;
      const rest = Math.ceil(turned / TURN - 1e-6) * TURN;
      turned = near > 0.9 ? turned + step : Math.min(turned + step * 4, rest);
      spin.rotation.y = turned - 0.6 * Math.sin(turned) + 0.22 * Math.sin(t * 0.8 + index);
      // smaller at the sides, clear of the title and the links in the corners
      stand.scale.setScalar(O.logoAside + (1 - O.logoAside) * smoothstep(-0.4, 0.9, near));
    };
    if (planet.kind === 'ko') {
      spin.add(mesh(koGeometry()));
      return { root, tick: turn };
    }

    if (planet.kind === 'dachshund') {
      // he faces sideways, his nose a little towards the visitor
      const dog = new Group();
      dog.scale.setScalar(O.dachshund.size);
      dog.position.y = O.dachshund.size - 1; // paws on the window
      dog.rotation.y = -0.42;
      const tail = mesh(tailGeometry());
      tail.position.set(-1.4, -0.2, 0);
      dog.add(mesh(dachshundGeometry()), tail);
      spin.add(dog);
      return {
        root,
        tick: (t, near) => {
          turn(t, near);
          // happier in front
          const joy = smoothstep(-0.2, 0.9, near);
          tail.rotation.y = Math.sin(t * 9) * (0.12 + 0.38 * joy);
        },
      };
    }

    spin.add(mesh(gnomeGeometry()));
    const lights = O.gnome.lights.map((hex, i) => {
      const holder = new Group();
      const light = mesh(lightGeometry(hex));
      light.scale.setScalar(0.15);
      const halo = new Sprite(glowMaterial(glow, hex, 0.75));
      halo.scale.setScalar(0.95);
      holder.add(light, halo);
      stand.add(holder);
      return { holder, halo, phase: (i / O.gnome.lights.length) * Math.PI * 2 };
    });
    const last = lights.length - 1;
    return {
      root,
      tick: (t, near) => {
        turn(t, near);
        lights.forEach(({ holder, halo, phase }, i) => {
          const at = phase + t * 0.32;
          holder.position.set(
            Math.cos(at) * 1.35,
            spin.position.y - Math.sin(at) * 0.2,
            Math.sin(at) * 1.35,
          );
          // the last light needs you: it blinks, like in the top bar
          const beat = i === last ? 0.55 + 0.45 * Math.sin(t * 3.2) : 1;
          halo.material.opacity = 0.75 * beat;
        });
      },
    };
  }

  spin.add(mesh(rockyGeometry(index * 31 + 5, planet.color)));
  return { root, tick: (t) => (spin.rotation.y = t * 0.14) };
}

/**
 * The project demos' solar system, high above the clouds: a low-poly sun, a dotted orbit and
 * one planet per project. It is built in the frame of the camera at the end of its climb, so
 * the planets land exactly where the layout wants them on screen. Each HTML window of the
 * carousel is hung under its planet here, every frame.
 */
export function SolarSystem() {
  const group = useRef<Group>(null);
  const reduced = useApp((s) => s.reducedMotion);

  const system = useMemo(() => {
    const trash: { dispose: () => void }[] = [];
    const keep = <T extends { dispose: () => void }>(o: T) => {
      trash.push(o);
      return o;
    };
    const glow = keep(glowTexture());
    const root = new Group();

    // plain Three.js objects, never hit by the pointer: the HTML windows take the clicks
    const mesh: MeshFactory = (g, dim = 1) => {
      const m = new Mesh(keep(g), keep(planetMaterial(dim)));
      m.raycast = () => {};
      return m;
    };
    const bodies = projects.map((p, i) => buildPlanet(p.planet, i, mesh, glow));
    for (const body of bodies) root.add(body.root);

    const sun = new Group();
    const sunBall = mesh(sunGeometry());
    const corona = new Sprite(keep(glowMaterial(glow, O.sun[0], 0.85)));
    corona.scale.setScalar(5.6);
    corona.position.z = -0.5;
    sun.add(sunBall, corona);
    root.add(sun);

    const dots = new BufferGeometry();
    dots.setAttribute('position', new BufferAttribute(new Float32Array(O.dots * 3), 3));
    keep(dots);
    const route = new Points(
      dots,
      keep(
        new PointsMaterial({
          color: O.route,
          size: 0.26,
          transparent: true,
          opacity: 0.6,
          depthWrite: false,
          fog: false,
        }),
      ),
    );
    route.frustumCulled = false;
    route.raycast = () => {};
    root.add(route);

    return { root, bodies, sun, sunBall, dots, dispose: () => trash.forEach((o) => o.dispose()) };
  }, []);
  useEffect(() => () => system.dispose(), [system]);

  /** Frame of the camera at the end of the climb. */
  const frame = useMemo(() => {
    const cam = new PerspectiveCamera();
    cam.position.copy(demosPosition);
    cam.lookAt(demosTarget);
    cam.updateMatrixWorld();
    return cam;
  }, []);

  const placed = useRef<OrbitLayout | null>(null);
  const fallen = useRef(0);
  const tmp = useMemo(() => new Vector3(), []);

  useFrame(({ camera }, dt) => {
    const g = group.current;
    const layout = orbitLive.layout;
    if (!g) return;
    g.visible = tl.orbit > 0.01 && tl.rise < 0.95 && layout !== null;
    if (!g.visible || !layout) return;

    const b = O.depth;
    if (placed.current !== layout) {
      placed.current = layout;
      const dots = system.dots.attributes.position as BufferAttribute;
      for (let i = 0; i < O.dots; i++) {
        const t = (i / O.dots) * Math.PI * 2;
        const z = b * Math.cos(t);
        const x = layout.shiftAt(z) + layout.radiusX * Math.sin(t);
        dots.setXYZ(i, x, layout.heightAt(z), z - layout.centre);
      }
      dots.needsUpdate = true;
      system.sun.position.set(layout.shiftAt(0), layout.sun.y, -layout.centre);
      system.sun.scale.setScalar(layout.sun.radius);
      for (const body of system.bodies) body.root.scale.setScalar(layout.planetRadius);
    }

    const target = useApp.getState().orbitSlot + orbitLive.drag;
    if (reduced) orbitLive.turn = target;
    else orbitLive.turn += (target - orbitLive.turn) * (1 - Math.exp(-dt * O.settle));

    // Rising past the planets, the windows sink with them: the texts and buttons follow
    if (orbitLive.root) {
      tmp.set(layout.shiftAt(b), layout.heightAt(b), b - layout.centre);
      tmp.applyMatrix4(frame.matrixWorld).project(camera);
      const fall = tl.rise > 0 ? ((1 - tmp.y) / 2) * layout.height - layout.window.top : 0;
      if (fall !== fallen.current) {
        fallen.current = fall;
        orbitLive.root.style.setProperty('--fall', `${fall.toFixed(1)}px`);
      }
    }

    const t = shared.uTime.value;
    system.sunBall.rotation.y = t * 0.05;
    camera.updateMatrixWorld();
    sunPos.value.copy(system.sun.position).applyMatrix4(frame.matrixWorld);

    system.bodies.forEach((body, i) => {
      const angle = (i - orbitLive.turn) * STEP;
      const near = Math.cos(angle);
      const z = b * near;
      body.root.position.set(
        layout.shiftAt(z) + layout.radiusX * Math.sin(angle),
        layout.heightAt(z),
        z - layout.centre,
      );
      body.tick(t + i * 9, near);

      const el = orbitLive.windows[i];
      if (!el) return;
      tmp.copy(body.root.position).applyMatrix4(frame.matrixWorld);
      tmp.applyMatrix4(camera.matrixWorldInverse);
      const depth = Math.max(1, -tmp.z);
      tmp.applyMatrix4(camera.projectionMatrix);
      const s = layout.front / depth;
      const x = ((tmp.x + 1) / 2) * layout.width - (layout.window.width * s) / 2;
      const y = ((1 - tmp.y) / 2) * layout.height;
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
      el.style.zIndex = String(Math.round((near + 1) * 10));
      // windows fade as they pass behind the sun, and darken away from the front
      el.style.opacity = smoothstep(-0.95, -0.6, near).toFixed(3);
      el.style.setProperty('--dim', (1 - smoothstep(-0.2, 0.95, near)).toFixed(3));
    });
  });

  return (
    <group ref={group} position={frame.position} quaternion={frame.quaternion} visible={false}>
      <primitive object={system.root} />
    </group>
  );
}
