/** Shared value-noise helpers for the trail and reveal shaders. */
const noise = /* glsl */ `
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
               mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float s = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      s += a * vnoise(p);
      p = p * 2.03 + 17.1;
      a *= 0.5;
    }
    return s;
  }
`;

export const fullscreenVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Trail simulation, one ping-pong step: the previous frame drifts along a slow noise flow,
 * diffuses, decays, and a soft brush is stamped along the pointer's path this frame.
 * Using a segment (not a dot) keeps fast strokes continuous; the gaussian keeps them soft.
 */
export const trailFragment = /* glsl */ `
  uniform sampler2D uPrev;
  uniform vec2 uTexel;
  uniform vec2 uFrom;
  uniform vec2 uTo;
  uniform float uAspect;
  uniform float uRadius;
  uniform float uStrength;
  uniform float uDecay;
  uniform float uSpread;
  uniform float uTime;
  varying vec2 vUv;
  ${noise}
  void main() {
    vec2 flow = vec2(vnoise(vUv * 5.0 + uTime * 0.25), vnoise(vUv * 5.0 + 31.7 - uTime * 0.2)) - 0.5;
    vec2 uv = vUv - flow * uTexel * 3.0 + vec2(0.0, uTexel.y * 0.6);
    float c = texture2D(uPrev, uv).r;
    float n = texture2D(uPrev, uv + vec2(uTexel.x, 0.0)).r
            + texture2D(uPrev, uv - vec2(uTexel.x, 0.0)).r
            + texture2D(uPrev, uv + vec2(0.0, uTexel.y)).r
            + texture2D(uPrev, uv - vec2(0.0, uTexel.y)).r;
    c = mix(c, n * 0.25, uSpread);
    c = max(c * uDecay - 0.0015, 0.0);

    vec2 asp = vec2(uAspect, 1.0);
    vec2 p = vUv * asp;
    vec2 a = uFrom * asp;
    vec2 b = uTo * asp;
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    float d = length(pa - ba * h);
    float brush = exp(-(d * d) / (uRadius * uRadius)) * uStrength;
    c = c + brush * (1.0 - c);
    gl_FragColor = vec4(c, 0.0, 0.0, 1.0);
  }
`;

/** Places the portrait quad inside a rectangle given in clip space. */
export const portraitVertex = /* glsl */ `
  uniform vec4 uRect;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec2 p = mix(uRect.xy, uRect.zw, uv);
    gl_Position = vec4(p, 0.0, 1.0);
  }
`;

/**
 * Liquid reveal: the trail buffer is read in screen space, wobbled by animated fbm, and
 * thresholded into a soft-edged mask that blends portrait A into portrait B. Both alphas
 * are respected, and a faint meniscus brightens the moving edge.
 */
export const portraitFragment = /* glsl */ `
  uniform sampler2D uA;
  uniform sampler2D uB;
  uniform sampler2D uTrail;
  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uLift;
  uniform float uThreshold;
  uniform float uEdge;
  uniform float uNoiseScale;
  uniform float uNoiseAmount;
  uniform float uEnabled;
  varying vec2 vUv;
  ${noise}
  void main() {
    vec2 uv = vUv;
    vec4 a = texture2D(uA, uv);
    vec4 b = texture2D(uB, uv);

    vec2 suv = gl_FragCoord.xy / uResolution;
    vec2 q = suv * vec2(uResolution.x / uResolution.y, 1.0) * uNoiseScale;
    float n = fbm(q + vec2(uTime * 0.18, -uTime * 0.13));
    float n2 = fbm(q * 1.7 - vec2(uTime * 0.11, uTime * 0.16));
    vec2 wobble = (vec2(n, n2) - 0.5) * 0.035;
    float t = texture2D(uTrail, suv + wobble).r;
    float m = smoothstep(uThreshold - uEdge, uThreshold + uEdge, t + (n - 0.5) * uNoiseAmount * smoothstep(0.02, 0.25, t));
    m *= uEnabled;

    vec4 col = mix(a, b, m);
    float rim = smoothstep(0.0, 0.5, m) * smoothstep(1.0, 0.5, m);
    col.rgb += rim * 0.18 * vec3(1.0, 0.85, 0.6);
    col.a *= uOpacity;
    gl_FragColor = col;
    #include <colorspace_fragment>
  }
`;

/** Full-screen name texture behind the portrait. */
export const nameFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uLift;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(uMap, vUv - vec2(0.0, uLift));
    // soft vertical falloff so the type sinks into the night towards the bottom
    float fade = mix(0.55, 1.0, smoothstep(0.15, 0.6, vUv.y));
    gl_FragColor = vec4(c.rgb, c.a * uOpacity * fade);
    #include <colorspace_fragment>
  }
`;
