import {
  CanvasTexture,
  Color,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NormalBlending,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector4,
  WebGLRenderTarget,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { trail as T, ui } from '../../config/theme';
import { profile } from '../../content/site';
import { smoothstep } from '../../lib/random';
import {
  fullscreenVertex,
  nameFragment,
  portraitFragment,
  portraitVertex,
  trailFragment,
} from './shaders';

const DISPLAY_FONT = '"Big Shoulders Display", "Arial Narrow", sans-serif';

/**
 * Act 3 overlay, rendered as a second pass in the main renderer (no second WebGL context):
 * the name in large type, then the cut-out portrait with the liquid cursor reveal on top.
 */
export class PortraitPass {
  readonly scene = new Scene();
  readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private trailScene = new Scene();
  private targets: [WebGLRenderTarget, WebGLRenderTarget];
  private trailMat: ShaderMaterial;
  private portraitMat: ShaderMaterial;
  private nameMat: ShaderMaterial;
  private nameCanvas = document.createElement('canvas');
  private nameTexture: CanvasTexture;
  private quad = new PlaneGeometry(2, 2);
  private width = 1;
  private height = 1;
  private dpr = 1;
  private imageAspect: number;
  private time = 0;
  private pointer = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, seen: false, moved: false };
  /** The WebGL canvas: the trail only takes ink while the pointer is over it. */
  private canvas: HTMLElement | null = null;
  /** Canvas top at the last pointer sample: when it moves, the next stroke starts fresh. */
  private canvasTop = 0;
  /** Frames that stamped ink, exposed to the ?debug checks. */
  strokes = 0;
  private needsClear = true;
  /** Uniforms of the liquid mask, shared by the portrait and the name layer. */
  private liquid = {
    uTrail: { value: null as Texture | null },
    uAspect: { value: 1 },
    uTime: { value: 0 },
    uThreshold: { value: T.threshold },
    uEdge: { value: T.edge },
    uNoiseScale: { value: T.noiseScale },
    uNoiseAmount: { value: T.noiseAmount },
    uEnabled: { value: 1 },
  };

  constructor(texA: Texture, texB: Texture) {
    const img = texA.image as { width: number; height: number };
    this.imageAspect = img.width / img.height;
    const rt = () =>
      new WebGLRenderTarget(4, 4, {
        type: HalfFloatType,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: false,
      });
    this.targets = [rt(), rt()];
    this.liquid.uTrail.value = this.targets[0].texture;

    this.trailMat = new ShaderMaterial({
      uniforms: {
        uPrev: { value: null },
        uTexel: { value: new Vector2() },
        uFrom: { value: new Vector2(0.5, 0.5) },
        uTo: { value: new Vector2(0.5, 0.5) },
        uAspect: { value: 1 },
        uRadius: { value: T.radius },
        uStrength: { value: 0 },
        uDecay: { value: 0.97 },
        uSpread: { value: T.spread },
        uTime: { value: 0 },
      },
      vertexShader: fullscreenVertex,
      fragmentShader: trailFragment,
      depthTest: false,
      depthWrite: false,
    });
    const trailMesh = new Mesh(this.quad, this.trailMat);
    trailMesh.frustumCulled = false;
    this.trailScene.add(trailMesh);

    this.nameTexture = new CanvasTexture(this.nameCanvas);
    this.nameTexture.colorSpace = SRGBColorSpace;
    this.nameTexture.minFilter = LinearFilter;
    this.nameTexture.generateMipmaps = false;
    this.nameMat = new ShaderMaterial({
      uniforms: {
        ...this.liquid,
        uMap: { value: this.nameTexture },
        uOpacity: { value: 0 },
        uLift: { value: 0 },
        uTexel: { value: new Vector2(1, 1) },
        uLamp: { value: new Color(ui.lamp) },
        uSheen: { value: new Color(T.sheen) },
        uRefraction: { value: T.refraction },
      },
      vertexShader: fullscreenVertex,
      fragmentShader: nameFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const nameMesh = new Mesh(this.quad, this.nameMat);
    nameMesh.frustumCulled = false;
    nameMesh.renderOrder = 0;

    this.portraitMat = new ShaderMaterial({
      uniforms: {
        ...this.liquid,
        uA: { value: texA },
        uB: { value: texB },
        uRect: { value: new Vector4(-0.5, -1, 0.5, 0.8) },
        uResolution: { value: new Vector2(1, 1) },
        uOpacity: { value: 0 },
      },
      vertexShader: portraitVertex,
      fragmentShader: portraitFragment,
      transparent: true,
      blending: NormalBlending,
      depthTest: false,
      depthWrite: false,
    });
    const portraitMesh = new Mesh(this.quad, this.portraitMat);
    portraitMesh.frustumCulled = false;
    portraitMesh.renderOrder = 1;
    this.scene.add(nameMesh, portraitMesh);
  }

  /** Starts listening to the pointer. Safe to call again after dispose (React StrictMode). */
  attach(canvas: HTMLElement) {
    this.canvas = canvas;
    window.addEventListener('pointermove', this.onPointer, { passive: true });
  }

  private detach() {
    window.removeEventListener('pointermove', this.onPointer);
    this.canvas = null;
  }

  /**
   * Positions are taken relative to the canvas box, which scrolls away at the end of the
   * page. Outside that box the pointer leaves no ink, and the next stroke starts fresh. So
   * does a stroke after the canvas moved, so no line jumps across it. Scrolling while the
   * stage is pinned (the portrait hold) leaves the canvas still and the stroke going.
   */
  private onPointer = (e: PointerEvent) => {
    const r = this.canvas?.getBoundingClientRect();
    if (!r) return;
    if (r.top !== this.canvasTop) {
      this.canvasTop = r.top;
      this.pointer.seen = false;
    }
    const inside =
      e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom;
    if (!inside) {
      this.pointer.seen = false;
      return;
    }
    const x = (e.clientX - r.left) / r.width;
    const y = 1 - (e.clientY - r.top) / r.height;
    if (!this.pointer.seen) {
      this.pointer.px = x;
      this.pointer.py = y;
      this.pointer.seen = true;
    }
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.moved = true;
  };

  setSize(width: number, height: number, dpr: number) {
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    const tw = Math.max(16, Math.round(width * T.resolutionScale));
    const th = Math.max(16, Math.round(height * T.resolutionScale));
    this.targets.forEach((t) => t.setSize(tw, th));
    this.needsClear = true;
    this.trailMat.uniforms.uTexel.value.set(1 / tw, 1 / th);
    this.trailMat.uniforms.uAspect.value = width / height;
    this.liquid.uAspect.value = width / height;
    this.nameMat.uniforms.uTexel.value.set(1 / tw, 1 / th);
    this.portraitMat.uniforms.uResolution.value.set(width * dpr, height * dpr);

    // Portrait anchored to the bottom edge, centred, a fixed share of the viewport height.
    const ph = T.portraitHeight * 2;
    const pw = ((T.portraitHeight * height * this.imageAspect) / width) * 2;
    this.portraitMat.uniforms.uRect.value.set(-pw / 2, -1, pw / 2, -1 + ph);
    this.drawName();
  }

  /** Draws the full name once per resize into a canvas texture (crisp at device pixels). */
  drawName() {
    const scale = Math.min(this.dpr, 2);
    const W = Math.round(this.width * scale);
    const H = Math.round(this.height * scale);
    const c = this.nameCanvas;
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    const text = profile.name.toUpperCase();
    let size = H * 0.3;
    ctx.font = `900 ${size}px ${DISPLAY_FONT}`;
    const measured = ctx.measureText(text).width;
    size *= (W * 0.94) / measured;
    ctx.font = `900 ${size}px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ui.text;
    // above the head, which overlaps only the bottom of the middle letters
    ctx.fillText(text, W / 2, H * T.nameY);
    this.nameTexture.needsUpdate = true;
  }

  async compile(gl: WebGLRenderer) {
    const prev = this.portraitMat.uniforms.uOpacity.value;
    await gl.compileAsync(this.scene, this.camera);
    await gl.compileAsync(this.trailScene, this.camera);
    this.portraitMat.uniforms.uOpacity.value = prev;
  }

  /**
   * Advances the trail simulation and the reveal uniforms. The camera is still rising when
   * the portrait comes in, so everything settles downwards with the sky: the name from above,
   * the portrait by shrinking a little towards the bottom edge it stands on.
   */
  update(gl: WebGLRenderer, dt: number, opacity: number, reduced: boolean) {
    this.time += dt;
    const away = 1 - opacity;
    this.nameMat.uniforms.uOpacity.value = Math.min(1, opacity * 1.15) * 0.94;
    this.nameMat.uniforms.uLift.value = away * 0.3;
    // the planets are still sinking behind it when the name appears, so the portrait waits
    this.portraitMat.uniforms.uOpacity.value = smoothstep(0.4, 0.8, opacity);
    this.liquid.uTime.value = this.time;
    this.liquid.uEnabled.value = reduced ? 0 : 1;
    const rect = this.portraitMat.uniforms.uRect.value as Vector4;
    const ph = T.portraitHeight * 2 * (1 + away * 0.16);
    const half = (ph * this.imageAspect * this.height) / this.width / 2;
    rect.set(-half, -1, half, -1 + ph);

    if (reduced) return;

    const [read, write] = this.targets;
    if (this.needsClear) {
      for (const t of this.targets) {
        gl.setRenderTarget(t);
        gl.clear(true, false, false);
      }
      gl.setRenderTarget(null);
      this.needsClear = false;
    }

    const p = this.pointer;
    const u = this.trailMat.uniforms;
    const dist = Math.hypot((p.x - p.px) * (this.width / this.height), p.y - p.py);
    const strength = p.moved
      ? T.strength * Math.min(1, Math.max(0.25, dist / (T.radius * 0.8)))
      : 0;
    u.uFrom.value.set(p.px, p.py);
    u.uTo.value.set(p.x, p.y);
    // full strength once the portrait is 40% in, so the trail answers early
    u.uStrength.value = strength * Math.min(1, opacity * 2.5);
    if (strength > 0) this.strokes++;
    u.uDecay.value = Math.exp(-Math.min(dt, 0.05) / T.decay);
    u.uTime.value = this.time;
    u.uPrev.value = read.texture;
    p.px = p.x;
    p.py = p.y;
    p.moved = false;

    gl.setRenderTarget(write);
    gl.render(this.trailScene, this.camera);
    gl.setRenderTarget(null);
    this.targets = [write, read];
    this.liquid.uTrail.value = write.texture;
  }

  /** Draws the portrait and name once behind the loader, so their large textures are ready. */
  warmUp(gl: WebGLRenderer) {
    this.update(gl, 0, 1, false);
    this.render(gl);
    this.needsClear = true;
  }

  /** Called when the portrait is hidden so an old stroke does not flash on return. */
  reset() {
    this.needsClear = true;
    this.pointer.moved = false;
  }

  render(gl: WebGLRenderer) {
    gl.render(this.scene, this.camera);
  }

  dispose() {
    this.detach();
    this.targets.forEach((t) => t.dispose());
    [this.trailMat, this.portraitMat, this.nameMat].forEach((m) => m.dispose());
    this.nameTexture.dispose();
    this.quad.dispose();
  }
}
