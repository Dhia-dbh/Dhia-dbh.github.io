import { AdditiveBlending, CanvasTexture, SpriteMaterial } from 'three';

/** A soft round glow, white: the material tints it. */
export function glowTexture() {
  const el = document.createElement('canvas');
  el.width = el.height = 128;
  const ctx = el.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.42)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(el);
}

export const glowMaterial = (map: CanvasTexture, color: string, opacity: number) =>
  new SpriteMaterial({
    map,
    color,
    opacity,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
