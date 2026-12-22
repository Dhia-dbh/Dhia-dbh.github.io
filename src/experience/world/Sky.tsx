import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Group,
  ShaderMaterial,
  SphereGeometry,
} from 'three';
import { celestial } from '../../config/theme';
import { mulberry32 } from '../../lib/random';
import { shared } from './atmosphere';

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_Position.z = gl_Position.w; // always at the far plane
  }
`;

const skyFragment = /* glsl */ `
  uniform vec3 uSkyTop;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSunGlow;
  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  uniform float uSunSize;
  uniform float uMoonSize;
  uniform float uMoonOpacity;
  varying vec3 vDir;

  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = mix(uSkyHorizon, uSkyTop, pow(clamp(h, 0.0, 1.0), 0.6));

    // Sun: wide glow plus a soft disc, fading once it sinks below the horizon.
    vec3 s = normalize(uSunDir);
    float sd = max(dot(d, s), 0.0);
    float above = smoothstep(-0.28, 0.04, s.y);
    col += uSunGlow * (pow(sd, 6.0) * 0.45 + pow(sd, 48.0) * 0.5) * above;
    float disc = smoothstep(cos(uSunSize), cos(uSunSize * 0.8), sd) * smoothstep(-0.04, 0.03, s.y);
    col = mix(col, uSunGlow * 1.25 + 0.15, disc * step(-0.01, h));

    // Moon: a crescent cut from two discs, with a faint halo.
    vec3 m = normalize(uMoonDir);
    float md = dot(d, m);
    float moon = smoothstep(cos(uMoonSize), cos(uMoonSize * 0.86), md);
    vec3 shadowDir = normalize(m + vec3(0.012, 0.006, 0.0));
    float cut = smoothstep(cos(uMoonSize * 0.95), cos(uMoonSize * 0.8), dot(d, shadowDir));
    float crescent = clamp(moon - cut * 0.9, 0.0, 1.0);
    col += vec3(0.95, 0.93, 0.85) * crescent * uMoonOpacity;
    col += vec3(0.35, 0.45, 0.8) * (pow(max(md, 0.0), 2500.0) * 0.35 + pow(max(md, 0.0), 60.0) * 0.035) * uMoonOpacity;

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const starVertex = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uStarOpacity;
  uniform float uTwinkle;
  uniform float uPixelRatio;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_Position.z = gl_Position.w * 0.9999;
    gl_PointSize = aSize * uPixelRatio;
    float tw = 0.5 + 0.5 * sin(uTime * (0.8 + aPhase * 1.6) + aPhase * 40.0);
    vAlpha = uStarOpacity * (1.0 - uTwinkle * 0.5 * tw) * smoothstep(0.0, 0.2, normalize(position).y);
  }
`;

export const starFragment = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = smoothstep(1.0, 0.2, d) * vAlpha;
    gl_FragColor = vec4(vec3(1.0, 0.97, 0.9) * a, a);
    #include <colorspace_fragment>
  }
`;

/** Gradient sky dome with sun and moon, plus a twinkling star field. Both follow the camera. */
export function Sky() {
  const group = useRef<Group>(null);

  const dome = useMemo(
    () => ({
      geometry: new SphereGeometry(1000, 32, 16),
      material: new ShaderMaterial({
        uniforms: {
          uSkyTop: shared.uSkyTop,
          uSkyHorizon: shared.uSkyHorizon,
          uSunGlow: shared.uSunGlow,
          uSunDir: shared.uSunDir,
          uMoonDir: shared.uMoonDir,
          uMoonOpacity: shared.uMoonOpacity,
          uSunSize: { value: celestial.sunSize },
          uMoonSize: { value: celestial.moonSize },
        },
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: BackSide,
        depthWrite: false,
      }),
    }),
    [],
  );

  const stars = useMemo(() => {
    const rand = mulberry32(2026);
    const n = 1800;
    const pos = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const phase = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      // uniform on the upper hemisphere
      const u = rand();
      const v = rand() * 0.98 + 0.02;
      const theta = u * Math.PI * 2;
      const y = v;
      const r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(theta) * r * 900, y * 900, Math.sin(theta) * r * 900], i * 3);
      const big = rand();
      size[i] = big > 0.985 ? 3.4 : big > 0.9 ? 2.4 : 1.4 + rand() * 0.6;
      phase[i] = rand();
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(pos, 3));
    geometry.setAttribute('aSize', new BufferAttribute(size, 1));
    geometry.setAttribute('aPhase', new BufferAttribute(phase, 1));
    const material = new ShaderMaterial({
      uniforms: {
        uTime: shared.uTime,
        uStarOpacity: shared.uStarOpacity,
        uTwinkle: shared.uTwinkle,
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      vertexShader: starVertex,
      fragmentShader: starFragment,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    return { geometry, material };
  }, []);

  useFrame(({ camera }) => {
    group.current?.position.copy(camera.position);
  });

  return (
    <group ref={group}>
      <mesh
        geometry={dome.geometry}
        material={dome.material}
        renderOrder={-2}
        frustumCulled={false}
        raycast={() => null}
      />
      <points
        geometry={stars.geometry}
        material={stars.material}
        renderOrder={-1}
        frustumCulled={false}
        raycast={() => null}
      />
    </group>
  );
}
