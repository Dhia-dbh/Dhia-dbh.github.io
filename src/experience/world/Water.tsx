import { useMemo } from 'react';
import { PlaneGeometry, ShaderMaterial, UniformsLib, Vector4 } from 'three';
import { water as W } from '../../config/theme';
import { shared } from './atmosphere';
import { getWorld } from './world';

const vertex = /* glsl */ `
  #include <fog_pars_vertex>
  uniform float uTime;
  uniform float uWaveHeight;
  uniform float uWaveSpeed;
  varying vec3 vWorld;

  float wave(vec2 p, float t) {
    return sin(p.x * 0.11 + t * 1.1) * 0.5
         + sin(p.y * 0.13 - t * 0.9) * 0.5
         + sin((p.x + p.y) * 0.21 + t * 1.7) * 0.3
         + sin((p.x * 0.7 - p.y) * 0.33 - t * 1.3) * 0.2;
  }

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    wp.y += wave(wp.xz, uTime * uWaveSpeed) * uWaveHeight;
    vWorld = wp.xyz;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fragment = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform float uTime;
  uniform vec3 uWaterDeep;
  uniform vec3 uWaterShallow;
  uniform vec3 uWaterFoam;
  uniform vec3 uSunColor;
  uniform vec3 uSkyHorizon;
  uniform vec3 uLightDir;
  uniform float uSunIntensity;
  uniform float uWaterSpecular;
  uniform sampler2D uShallowMap;
  uniform vec4 uMapBounds;
  varying vec3 vWorld;

  void main() {
    // Faceted normal from screen-space derivatives: the low-poly look without extra vertices.
    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    if (n.y < 0.0) n = -n;

    vec2 muv = (vWorld.xz - uMapBounds.xy) / uMapBounds.zw;
    float coast = 0.0;
    if (muv.x > 0.0 && muv.x < 1.0 && muv.y > 0.0 && muv.y < 1.0) coast = texture2D(uShallowMap, muv).r;

    float shallow = smoothstep(0.25, 0.95, coast);
    vec3 base = mix(uWaterDeep, uWaterShallow, shallow);

    vec3 L = normalize(uLightDir);
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 H = normalize(L + V);
    float diff = max(dot(n, L), 0.0);
    float spec = pow(max(dot(n, H), 0.0), 220.0) * uWaterSpecular;
    float fres = pow(1.0 - max(dot(n, V), 0.0), 3.0);

    vec3 col = base * (0.62 + 0.38 * diff);
    col = mix(col, uSkyHorizon, fres * 0.28);
    col += uSunColor * spec * min(uSunIntensity, 1.5) * 0.45;

    // Foam: a lapping band on the shoreline plus slow rings moving outwards.
    float lap = 0.045 * sin(uTime * 1.25 + vWorld.x * 0.35 + vWorld.z * 0.27);
    float foam = smoothstep(0.86, 0.97, coast + lap);
    float rings = smoothstep(0.82, 1.0, sin(coast * 26.0 - uTime * 1.2)) * smoothstep(0.42, 0.8, coast);
    col = mix(col, uWaterFoam, clamp(foam + rings * 0.28 * (1.0 - foam), 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

/** Low-poly animated ocean with coastal foam driven by a precomputed shallow-water map. */
export function Water() {
  const world = getWorld();
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(W.size, W.size, W.segments, W.segments);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          ...UniformsLib.fog,
          uTime: shared.uTime,
          uWaveHeight: { value: W.waveHeight },
          uWaveSpeed: { value: W.waveSpeed },
          uWaterDeep: shared.uWaterDeep,
          uWaterShallow: shared.uWaterShallow,
          uWaterFoam: shared.uWaterFoam,
          uSunColor: shared.uSunColor,
          uSkyHorizon: shared.uSkyHorizon,
          uLightDir: shared.uLightDir,
          uSunIntensity: shared.uSunIntensity,
          uWaterSpecular: shared.uWaterSpecular,
          uShallowMap: { value: world.shallowMap },
          uMapBounds: { value: new Vector4(...world.mapBounds) },
        },
        vertexShader: vertex,
        fragmentShader: fragment,
        fog: true,
      }),
    [world],
  );
  return <mesh geometry={geometry} material={material} raycast={() => null} />;
}
