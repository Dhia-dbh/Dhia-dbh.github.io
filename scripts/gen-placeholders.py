"""Generate local placeholder assets for the portfolio.

Outputs (relative to the project root):
  public/portrait/portrait-a.png   photographic-looking placeholder bust
  public/portrait/portrait-b.png   stylized duotone version, identical silhouette
  public/textures/cloud.png        soft cloud puff sprite used by the cloud layer

Both portraits share one alpha mask, so they stay pixel-aligned. Replace them with
real photos of the same size and framing (see README).

Usage: python3 scripts/gen-placeholders.py
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
W, H = 1000, 1250
SS = 2  # supersampling for anti-aliased silhouette edges
rng = np.random.default_rng(7)


def ellipse_mask(cx, cy, rx, ry, size=(W, H)):
    img = Image.new("L", (size[0] * SS, size[1] * SS), 0)
    ImageDraw.Draw(img).ellipse(
        [(cx - rx) * SS, (cy - ry) * SS, (cx + rx) * SS, (cy + ry) * SS], fill=255
    )
    return np.asarray(img.resize(size, Image.LANCZOS), dtype=np.float32) / 255.0


def poly_mask(points):
    img = Image.new("L", (W * SS, H * SS), 0)
    ImageDraw.Draw(img).polygon([(x * SS, y * SS) for x, y in points], fill=255)
    return np.asarray(img.resize((W, H), Image.LANCZOS), dtype=np.float32) / 255.0


def blur(a, r):
    img = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    return np.asarray(img.filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255.0


yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

# ---- silhouette parts -------------------------------------------------------
HEAD = (500, 455, 160, 205)
TORSO = (500, 1280, 485, 470)
head = ellipse_mask(*HEAD)
ears = np.maximum(ellipse_mask(343, 478, 28, 48), ellipse_mask(657, 478, 28, 48))
neck = poly_mask([(430, 600), (570, 600), (590, 860), (410, 860)])
# superellipse torso: flat, wide shoulders instead of a round blob
tx = np.abs((xx - TORSO[0]) / TORSO[2])
ty = np.abs((yy - TORSO[1]) / TORSO[3])
torso = blur((tx**4 + ty**2 <= 1).astype(np.float32), 1.2)
trapezius = poly_mask([(425, 725), (575, 725), (770, 860), (230, 860)])
torso = np.maximum(torso, blur(trapezius, 6) * (yy > 700))
# hair: head-shaped cap above a curved hairline that drops toward the ears
cap = ellipse_mask(500, 440, 176, 222)
hairline = 330 + ((xx - 500) / 165) ** 2 * 140
hair = cap * (yy < hairline)
hair = blur(hair, 1.5)

alpha = np.clip(np.maximum.reduce([head, ears, neck, torso, hair]), 0, 1)


def ellipsoid_normal(cx, cy, rx, ry):
    nx = (xx - cx) / rx
    ny = (yy - cy) / ry
    nz = np.sqrt(np.clip(1 - nx**2 - ny**2, 0, 1))
    return nx, ny, nz


def lambert(nx, ny, nz, light=(-0.55, -0.55, 0.63)):
    lx, ly, lz = light
    return np.clip(nx * lx + ny * ly + nz * lz, 0, 1)


# ---- portrait A: soft, photographic-looking studio bust ---------------------
skin = np.array([0.74, 0.55, 0.44])
skin_shadow = np.array([0.36, 0.22, 0.19])
hair_col = np.array([0.11, 0.085, 0.075])
cloth = np.array([0.15, 0.2, 0.27])
cloth_shadow = np.array([0.04, 0.05, 0.08])

img = np.zeros((H, W, 3), dtype=np.float32)

# torso / sweater
tnx, tny, tnz = ellipsoid_normal(*TORSO)
t_light = lambert(tnx, tny * 0.4, tnz)
torso_rgb = cloth_shadow + (cloth - cloth_shadow) * (0.35 + 0.9 * t_light)[..., None]
# fabric folds: low-frequency stripes, blurred
folds = blur((np.sin(xx * 0.045 + yy * 0.012) * 0.5 + 0.5).astype(np.float32), 6)
torso_rgb *= (0.92 + 0.12 * folds)[..., None]
img = torso_rgb * torso[..., None]

# neck (cylinder) with a chin shadow
nnx = np.clip((xx - 500) / 92, -1, 1)
n_light = lambert(nnx, np.zeros_like(nnx), np.sqrt(1 - nnx**2))
chin_shadow = np.clip((yy - 610) / 110, 0, 1) ** 0.6
neck_rgb = skin_shadow + (skin - skin_shadow) * (0.25 + 0.75 * n_light * chin_shadow)[..., None]
img = img * (1 - neck[..., None]) + neck_rgb * neck[..., None]

# head
hnx, hny, hnz = ellipsoid_normal(*HEAD)
h_light = lambert(hnx, hny, hnz)
face = skin_shadow + (skin - skin_shadow) * (0.2 + 0.85 * h_light)[..., None]
# soft facial structure: eye sockets, nose shadow, mouth, cheek warmth
features = np.zeros((H, W), dtype=np.float32)
features += ellipse_mask(437, 470, 38, 18) * 0.55
features += ellipse_mask(563, 470, 38, 18) * 0.55
features += poly_mask([(500, 480), (513, 560), (534, 572), (500, 580)]) * 0.45
features += ellipse_mask(500, 610, 42, 8) * 0.5
features = blur(features, 9)
face *= (1 - 0.45 * features)[..., None]
brows = blur(ellipse_mask(435, 438, 46, 8) + ellipse_mask(565, 438, 46, 8), 3)
face = face * (1 - brows[..., None] * 0.6) + hair_col * brows[..., None] * 0.6
cheeks = blur(ellipse_mask(425, 540, 40, 30) + ellipse_mask(575, 540, 40, 30), 18)
cheeks *= 0.6
face += np.array([0.08, 0.0, -0.02]) * cheeks[..., None]
head_all = np.maximum(head, ears)
img = img * (1 - head_all[..., None]) + face * head_all[..., None]

# hair with strand noise
strands = blur(rng.random((H, W)).astype(np.float32), 1.2)
strands = np.clip((strands - 0.5) * 3 + 0.5, 0, 1)
hnx2, hny2, hnz2 = ellipsoid_normal(500, 420, 180, 222)
hair_light = lambert(hnx2, hny2, hnz2)
hair_rgb = hair_col * (0.6 + 0.9 * hair_light + 0.25 * strands)[..., None]
img = img * (1 - hair[..., None]) + hair_rgb * hair[..., None]

# cool rim light on the right edge, matching the night scene
edge = np.clip(alpha - blur(alpha, 10), 0, 1)
rim = edge * np.clip((xx - 500) / 300, 0, 1)
img += np.array([0.35, 0.5, 0.75]) * (rim * 1.6)[..., None]

img = np.stack([blur(img[..., c], 1.4) for c in range(3)], axis=-1)
img += rng.normal(0, 0.006, img.shape).astype(np.float32)  # light film grain
img = np.clip(img, 0, 1)


def save_rgba(rgb, a, path):
    rgba = np.dstack([rgb, a])
    out = Image.fromarray((rgba * 255).round().astype(np.uint8))
    # 256-colour palette keeps each placeholder well under 1 MB
    out = out.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    out.save(path, optimize=True)
    print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size // 1024} KB)")


save_rgba(img, alpha, ROOT / "public/portrait/portrait-a.png")

# ---- portrait B: duotone screen print with halftone -------------------------
lum = img @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
lum = (lum - lum[alpha > 0.5].min()) / (np.ptp(lum[alpha > 0.5]) + 1e-6)
lum = np.clip(lum, 0, 1)

# rotated halftone grid
ang = np.deg2rad(32)
u = xx * np.cos(ang) + yy * np.sin(ang)
v = -xx * np.sin(ang) + yy * np.cos(ang)
cell = 13.0
du = (u / cell) % 1.0 - 0.5
dv = (v / cell) % 1.0 - 0.5
dist = np.sqrt(du**2 + dv**2)
dot_r = 0.62 * np.sqrt(np.clip(lum, 0, 1))
dots = np.clip((dot_r - dist) * 8 + 0.5, 0, 1)

posterized = np.floor(lum * 4) / 3
# Floor lifted so even the darkest areas (the sweater) print as violet-rose with dots and
# stay clearly different from portrait A under the cursor reveal.
tone = 0.3 + 0.7 * np.clip(0.55 * posterized + 0.45 * dots, 0, 1)

ink = np.array([0.2, 0.12, 0.46])  # violet ink
mid = np.array([0.86, 0.29, 0.42])  # signal rose
paper = np.array([1.0, 0.8, 0.5])  # lamplight amber
t = tone[..., None]
duo = np.where(t < 0.5, ink + (mid - ink) * (t * 2), mid + (paper - mid) * ((t - 0.5) * 2))
save_rgba(np.clip(duo, 0, 1), alpha, ROOT / "public/portrait/portrait-b.png")

# ---- cloud puff sprite -----------------------------------------------------
# A few large soft lobes around the centre, eroded by low-frequency noise, fading to zero
# alpha well inside the sprite edge so billboards never show a border.
S = 256
cy, cx = np.mgrid[0:S, 0:S].astype(np.float32) / S
puff = np.zeros((S, S), dtype=np.float32)
for _ in range(6):
    px, py = 0.5 + rng.normal(0, 0.09, 2)
    sigma = rng.uniform(0.13, 0.2)
    puff += np.exp(-((cx - px) ** 2 + (cy - py) ** 2) / (2 * sigma**2))
puff /= puff.max()
noise = blur(rng.random((S, S)).astype(np.float32), 7)
noise = (noise - noise.min()) / (np.ptp(noise) + 1e-6)
puff = np.clip(puff * (0.5 + 1.0 * noise) - 0.16, 0, 1)
edge = np.clip(1 - np.sqrt((cx - 0.5) ** 2 + (cy - 0.5) ** 2) / 0.48, 0, 1) ** 0.8
puff = blur(np.clip(puff * edge * 1.25, 0, 1), 3)
cloud = np.dstack([np.ones((S, S, 3), np.float32), puff])
Image.fromarray((cloud * 255).astype(np.uint8)).save(
    ROOT / "public/textures/cloud.png", optimize=True
)
print("wrote public/textures/cloud.png")
