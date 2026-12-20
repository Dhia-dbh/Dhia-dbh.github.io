import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  MeshLambertMaterial,
  ShaderMaterial,
  UniformsLib,
} from 'three';
import { islandsStyle, timeline } from '../../config/theme';
import { useApp } from '../../lib/store';
import { scrollToTop, tl } from '../../lib/timeline';
import { shared } from './atmosphere';
import { IslandProps } from './Props';
import { getWorld, type BuiltIsland } from './world';

const hoverColor = new Color(islandsStyle.hoverEmissive);

function IslandMesh({ b }: { b: BuiltIsland }) {
  const id = b.content.id;
  const hovered = useApp((s) => s.hoveredId === id);
  const mode = useApp((s) => s.mode);
  const setHovered = useApp((s) => s.setHovered);
  const focus = useApp((s) => s.focus);

  const terrainMat = useMemo(
    () => new MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    [],
  );
  const landmarkMat = useMemo(
    () => new MeshLambertMaterial({ vertexColors: true, flatShading: true, side: DoubleSide }),
    [],
  );
  useEffect(() => {
    terrainMat.emissive.copy(hoverColor);
    landmarkMat.emissive.copy(hoverColor);
    return () => {
      terrainMat.dispose();
      landmarkMat.dispose();
    };
  }, [terrainMat, landmarkMat]);

  const lift = useRef(0);
  useFrame((_, dt) => {
    const target = hovered && mode === 'overview' ? islandsStyle.hoverIntensity : 0;
    lift.current += (target - lift.current) * Math.min(1, dt * 10);
    terrainMat.emissiveIntensity = lift.current;
    landmarkMat.emissiveIntensity = lift.current;
  });

  const interactive = mode !== 'scroll';
  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (interactive) setHovered(id);
  };
  const onOut = () => {
    if (useApp.getState().hoveredId === id) setHovered(null);
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    // ignore the end of a drag-to-orbit gesture
    if (e.delta > 6) return;
    if (interactive) focus(id);
    else if (tl.progress < timeline.holdEnd) {
      // the map is still on screen during the hold: go back to the top, then open it
      useApp.getState().requestFocus(id);
      scrollToTop();
    }
  };

  // Touch: the map's pan gesture swallows the browser's click, so a short tap that barely
  // moved opens the island instead.
  const tap = useRef<{ x: number; y: number; t: number } | null>(null);
  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === 'mouse') return;
    tap.current = { x: e.clientX, y: e.clientY, t: performance.now() };
  };
  const onUp = (e: ThreeEvent<PointerEvent>) => {
    const t = tap.current;
    tap.current = null;
    if (!t || e.pointerType === 'mouse' || !interactive) return;
    const moved = Math.hypot(e.clientX - t.x, e.clientY - t.y);
    if (moved < 10 && performance.now() - t.t < 500) {
      e.stopPropagation();
      focus(id);
    }
  };

  const showLabel = hovered && mode === 'overview';
  const lo = b.landmarkOrigin;

  return (
    <group
      onPointerOver={onOver}
      onPointerOut={onOut}
      onClick={onClick}
      onPointerDown={onDown}
      onPointerUp={onUp}
    >
      <mesh geometry={b.island.terrain} material={terrainMat} position={b.origin} />
      <mesh
        geometry={b.landmark.solid}
        material={landmarkMat}
        position={lo}
        scale={islandsStyle.landmarkScale}
      />
      <IslandProps b={b} />
      <Html
        position={[lo.x, b.top + 2.2, lo.z]}
        center
        pointerEvents="none"
        wrapperClass="island-label-wrap"
        zIndexRange={[20, 10]}
      >
        <div className="island-label" data-visible={showLabel} aria-hidden="true">
          <span className="island-label__title">{b.content.mapLabel}</span>
          <span className="island-label__sub">{b.content.org ?? b.content.period}</span>
        </div>
      </Html>
    </group>
  );
}

const lightsVertex = /* glsl */ `
  #include <fog_pars_vertex>
  attribute vec3 aGlow;
  attribute float aThreshold;
  uniform float uWindowLights;
  varying vec3 vGlow;
  varying float vOn;
  void main() {
    vGlow = aGlow;
    vOn = aThreshold < 0.0 ? 1.0 : smoothstep(aThreshold, aThreshold + 0.06, uWindowLights);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const lightsFragment = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform vec3 uWindowDay;
  uniform float uNight;
  varying vec3 vGlow;
  varying float vOn;
  void main() {
    // LEDs (always on) read dimmer in daylight
    float strength = mix(0.55, 1.0, uNight);
    vec3 col = mix(uWindowDay, vGlow * strength * 1.15, vOn);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

/** All windows, LEDs and signal rings in one draw call. They switch on one by one at dusk. */
function Lights() {
  const world = getWorld();
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          ...UniformsLib.fog,
          uWindowLights: shared.uWindowLights,
          uWindowDay: shared.uWindowDay,
          uNight: shared.uNight,
        },
        vertexShader: lightsVertex,
        fragmentShader: lightsFragment,
        fog: true,
        side: DoubleSide,
      }),
    [],
  );
  return <mesh geometry={world.lights} material={material} />;
}

const glowVertex = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aBlink;
  uniform float uWindowLights;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vColor = aColor;
    float blink = aBlink > 0.5 ? step(0.45, fract(uTime * 0.7 + aBlink)) : 1.0;
    vAlpha = smoothstep(0.25, 0.85, uWindowLights) * blink;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio * (260.0 / -mv.z);
  }
`;

const glowFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = pow(max(1.0 - d, 0.0), 2.2) * vAlpha;
    gl_FragColor = vec4(vColor * a, a);
    #include <colorspace_fragment>
  }
`;

/** Soft additive halos around lamps and beacons at night. */
function Glows() {
  const world = getWorld();
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    const n = world.glows.length;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const blink = new Float32Array(n);
    world.glows.forEach((gl, i) => {
      pos.set([gl.position.x, gl.position.y, gl.position.z], i * 3);
      col.set([gl.color.r, gl.color.g, gl.color.b], i * 3);
      size[i] = gl.size;
      blink[i] = gl.blink ? 0.6 + i * 0.13 : 0;
    });
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('aColor', new BufferAttribute(col, 3));
    g.setAttribute('aSize', new BufferAttribute(size, 1));
    g.setAttribute('aBlink', new BufferAttribute(blink, 1));
    return g;
  }, [world]);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uWindowLights: shared.uWindowLights,
          uTime: shared.uTime,
          uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        },
        vertexShader: glowVertex,
        fragmentShader: glowFragment,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [],
  );
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

export function Islands() {
  const world = getWorld();
  return (
    <>
      {world.islands.map((b) => (
        <IslandMesh key={b.content.id} b={b} />
      ))}
      <Lights />
      <Glows />
    </>
  );
}
