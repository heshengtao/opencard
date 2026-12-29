#!/usr/bin/env python3
"""Generate OpenCard PWA / Apple touch icons (dark tactical plate + yellow EVAL triangle).

Run with a Python that has Pillow installed:
  python3 scripts/generate-pwa-icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "icons"
OUT_DIR.mkdir(parents=True, exist_ok=True)

INK = "#181A1F"
CREAM = "#F5EFE0"
YELLOW = "#F0BE00"
BLUE = "#2563EB"


def draw_icon(size: int, maskable: bool = False) -> Image.Image:
    scale = 4
    S = size * scale
    img = Image.new("RGBA", (S, S), INK)
    d = ImageDraw.Draw(img)

    # Subtle inner tactical frame (inset within maskable safe zone too)
    inset = int(S * (0.08 if not maskable else 0.12))
    frame_w = max(2, int(S * 0.012))
    d.rectangle([inset, inset, S - inset, S - inset], outline=CREAM, width=frame_w)

    # Emblem scale: keep artwork inside maskable safe circle (80% diameter center)
    k = 0.66 if maskable else 0.94

    def pt(nx: float, ny: float) -> tuple[float, float]:
        cx, cy = S / 2, S / 2
        return (cx + (nx - 0.5) * S * k, cy + (ny - 0.5) * S * k)

    # Yellow corner accent triangles
    d.polygon([pt(0.06, 0.06), pt(0.22, 0.06), pt(0.06, 0.22)], fill=YELLOW)

    # Main solid yellow equilateral triangle (matches favicon motif)
    tri = [pt(0.5, 0.20), pt(0.78, 0.70), pt(0.22, 0.70)]
    d.polygon(tri, fill=YELLOW)

    # Inner cutout triangle for crisp layered look
    inner = [pt(0.5, 0.36), pt(0.64, 0.62), pt(0.36, 0.62)]
    d.polygon(inner, fill=INK)

    # Small blue + yellow geometric bars beneath triangle
    bar_y0, bar_y1 = 0.76, 0.80
    d.polygon(
        [pt(0.28, bar_y0), pt(0.50, bar_y0), pt(0.50, bar_y1), pt(0.28, bar_y1)],
        fill=BLUE,
    )
    d.polygon(
        [pt(0.53, bar_y0), pt(0.72, bar_y0), pt(0.72, bar_y1), pt(0.53, bar_y1)],
        fill=CREAM,
    )

    return img.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    targets = [
        ("icon-192.png", 192, False),
        ("icon-512.png", 512, False),
        ("icon-maskable-192.png", 192, True),
        ("icon-maskable-512.png", 512, True),
        ("apple-touch-icon.png", 180, False),
    ]
    for name, size, maskable in targets:
        out = OUT_DIR / name
        icon = draw_icon(size, maskable)
        if name == "apple-touch-icon.png":
            # iOS icons must be opaque RGB
            icon = icon.convert("RGB")
        icon.save(out, format="PNG", optimize=True)
        print(f"wrote {out.relative_to(ROOT)} ({size}x{size})")


if __name__ == "__main__":
    main()
