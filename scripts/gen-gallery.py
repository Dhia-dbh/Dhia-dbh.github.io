"""
Prepares photos for an island slideshow: 16:10 JPEGs, at most 1280 px wide, with all
metadata (GPS location, camera, dates) removed.

Usage: python3 scripts/gen-gallery.py <output dir> <image> [<image> ...]
Each output keeps the input's base name: public/islands/eeg/leaderboard.jpg and so on.

Photos close to 16:10 are centre-cropped. Taller or wider ones are shown whole: photos over
a blurred, darkened copy of themselves, screenshots (PNG) over their own edge colour.
"""

import sys
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

W, H = 1280, 800
RATIO = W / H


def frame(src: Path) -> Image.Image:
    im = ImageOps.exif_transpose(Image.open(src))
    flat = src.suffix.lower() == ".png"
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
        im = Image.alpha_composite(bg, im)
    im = im.convert("RGB")
    ratio = im.width / im.height

    if not flat and 1.3 <= ratio <= 1.9:
        return ImageOps.fit(im, (W, H), Image.LANCZOS, centering=(0.5, 0.4))

    if flat:
        corner = im.getpixel((2, 2))
        canvas = Image.new("RGB", (W, H), corner)
        pad = 0.92
    else:
        canvas = ImageOps.fit(im, (W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(36))
        canvas = ImageEnhance.Brightness(canvas).enhance(0.55)
        pad = 1.0
    scale = min(W * pad / im.width, H * pad / im.height)
    fg = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    canvas.paste(fg, ((W - fg.width) // 2, (H - fg.height) // 2))
    return canvas


def main() -> None:
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    for arg in sys.argv[2:]:
        src = Path(arg)
        dest = out / (src.stem + ".jpg")
        # a fresh image carries no EXIF, so nothing from the camera survives
        frame(src).save(dest, "JPEG", quality=80, optimize=True, progressive=True)
        print(f"{dest} {dest.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
