"""Pack every hero into a color sheet, a matching normal sheet and one JSON. `pack.py <blender passes> <out dir>`"""
import json
import sys
from pathlib import Path

import crew_b
import crew_kit
import jarl_a
import jarl_b_poses as jarl_b
import numpy as np
from PIL import Image

COLS = 8


def pack(out, name, foot, anims):
    frames = [f for clip in anims.values() for f, _ in clip]
    h, w = frames[0][0].shape[:2]
    # trim the shared empty border so sheets stay small
    solid = np.any([f[0][..., 3] > 0 for f in frames], axis=0)
    ys, xs = np.where(solid.any(1))[0], np.where(solid.any(0))[0]
    x0, y0, x1, y1 = xs[0], ys[0], xs[-1] + 1, ys[-1] + 1
    w, h = int(x1 - x0), int(y1 - y0)
    rows = -(-len(frames) // COLS)
    for k, suffix in ((0, ""), (1, "-n")):
        sheet = np.zeros((rows * h, COLS * w, 4), np.uint8)
        for i, f in enumerate(frames):
            r, c = divmod(i, COLS)
            sheet[r * h : r * h + h, c * w : c * w + w] = f[k][y0:y1, x0:x1]
        Image.fromarray(sheet).save(out / f"{name}{suffix}.png", optimize=True)
    clips, at = {}, 0
    for clip, items in anims.items():
        clips[clip] = {"start": at, "holds": [hold for _, hold in items]}
        at += len(items)
    return {"w": w, "h": h, "cols": COLS, "footX": int(foot[0] - x0), "footY": int(foot[1] - y0), "clips": clips}


def main():
    passes, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    names = ("idle", "run", "swing")
    foot = (jarl_b.FX, jarl_b.FY)
    book = {
        "jarl-a": pack(out, "jarl-a", foot, {n: jarl_a.frames(passes, n) for n in names}),
        "jarl-b": pack(out, "jarl-b", foot, {n: getattr(jarl_b, n)() for n in names}),
    }
    for name, draw in crew_b.HEROES.items():
        book[name] = pack(out, name, (crew_kit.FX, crew_kit.FY), {"idle": [(draw(t), 3) for t in range(4)]})
    (out / "heroes.json").write_text(json.dumps(book, separators=(",", ":")) + "\n")


main()
