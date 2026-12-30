"""Home screen icons, cut from the game's own sprites. `icons.py <assets dir> <out dir>`"""
import json
import sys
from pathlib import Path

from PIL import Image

SIZE = 64


def icon(assets, shrink=False):
    """JARL laughing in front of the fall sky. `shrink` leaves room for phones that cut icons into circles."""
    sky = Image.open(assets / "scene/fall-sky.png").convert("RGBA").crop((300, 40, 300 + 128, 40 + 128)).resize((SIZE, SIZE), Image.NEAREST)
    info = json.loads((assets / "heroes/book.json").read_text())["jarl"]
    n = info["clips"]["idle"]["frames"][0]
    x, y = n % info["cols"] * info["w"], n // info["cols"] * info["h"]
    sheet = Image.open(assets / "heroes/jarl.png").convert("RGBA")
    jarl = sheet.crop((x, y, x + info["w"], y + info["h"]))
    face_x, top = info["footX"] + 2, info["footY"] - 56
    side = 48 if shrink else 38
    part = jarl.crop((face_x - side // 2, top, face_x + side // 2, top + side))
    big = Image.new("RGBA", (side, side))
    big.alpha_composite(part)
    return sky, big


def save(assets, out, name, size, shrink=False):
    sky, part = icon(assets, shrink)
    side = part.width
    k = -(-size // side)
    full = sky.resize((side * k, side * k), Image.NEAREST)
    full.alpha_composite(part.resize((side * k, side * k), Image.NEAREST))
    off = (side * k - size) // 2
    full.crop((off, side * k - size, off + size, side * k)).convert("RGB").save(out / name, optimize=True)


assets_dir, out_dir = Path(sys.argv[1]), Path(sys.argv[2])
out_dir.mkdir(parents=True, exist_ok=True)
save(assets_dir, out_dir, "icon-192.png", 192)
save(assets_dir, out_dir, "icon-512.png", 512)
save(assets_dir, out_dir, "apple-touch-icon.png", 180)
save(assets_dir, out_dir, "icon-maskable-512.png", 512, shrink=True)
