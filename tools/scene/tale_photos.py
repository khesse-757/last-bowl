"""The photos from the wall of the shop, for the drawn pictures. They are cut from the finished sheet."""
import json
from pathlib import Path

import numpy as np
from PIL import Image

THINGS = Path(__file__).resolve().parents[2] / "src/assets/things"


def framed(p, n, x, y):
    info = json.loads((THINGS / "book.json").read_text())["photos"]
    f = info["clips"][f"p{n}"]["frames"][0]
    x0, y0 = f % info["cols"] * info["w"], f // info["cols"] * info["h"]
    art = np.array(Image.open(THINGS / "photos.png").convert("RGBA").crop((x0, y0, x0 + info["w"], y0 + info["h"])))
    for j, i in zip(*np.where(art[..., 3] > 0)):
        px, py = x - info["w"] // 2 + i, y - info["h"] // 2 + j
        if 0 <= px < p.w and 0 <= py < p.h:
            p.a[py, px] = art[j, i]
