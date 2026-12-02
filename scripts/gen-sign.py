"""Builds public/textures/sign-tuc-mst.png, the signboard on the research island.

Usage: python3 scripts/gen-sign.py <tu-chemnitz-logo.png> <mst-logo.png>
Logos: TU Chemnitz (Kulturhauptstadt 2025 version) and the MST lab logo.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
W, H = 1024, 439  # matches the 4.2 x 1.8 sign face
PAD = 34

tuc = Image.open(sys.argv[1]).convert("RGBA")
mst = Image.open(sys.argv[2]).convert("RGBA")

board = Image.new("RGBA", (W, H), (247, 248, 250, 255))
draw = ImageDraw.Draw(board)
draw.rounded_rectangle((10, 10, W - 11, H - 11), radius=22, outline=(4, 94, 77, 255), width=6)


def fit(img, box_w, box_h):
    bbox = img.getbbox()
    img = img.crop(bbox) if bbox else img
    s = min(box_w / img.width, box_h / img.height)
    return img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)


split = 650  # TU Chemnitz on the left, the lab on the right
tuc_fit = fit(tuc, split - 2 * PAD, H - 2 * PAD)
board.alpha_composite(tuc_fit, (PAD + (split - 2 * PAD - tuc_fit.width) // 2, (H - tuc_fit.height) // 2))
draw.line((split, PAD + 20, split, H - PAD - 20), fill=(200, 205, 212, 255), width=4)
mst_fit = fit(mst, W - split - 2 * PAD, H - 2 * PAD - 40)
board.alpha_composite(mst_fit, (split + (W - split - mst_fit.width) // 2, (H - mst_fit.height) // 2))

out = ROOT / "public/textures/sign-tuc-mst.png"
board.convert("RGB").quantize(colors=96, method=Image.Quantize.MEDIANCUT).save(out, optimize=True)
print(f"wrote {out.relative_to(ROOT)} ({out.stat().st_size // 1024} KB)")
