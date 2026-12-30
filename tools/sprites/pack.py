"""Pack every sprite into a color sheet, a matching normal sheet and one JSON per folder.

`pack.py <assets dir>` rebuilds everything, every group in a process of its own. `pack.py <assets dir> foes bowlart` rebuilds only
those groups and leaves the rest as they are.
"""
import importlib
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import spider_ball
from PIL import Image

COLS = 8


def pack(out, name, foot, anims, hits=None, balls=None):
    """`anims` maps a clip name to [(frame, hold), ...]. Drawings used twice are stored once. `balls` says where the ball belongs."""
    store, index, clips, spots = [], {}, {}, []
    for clip, items in anims.items():
        order = []
        if balls:
            assert len(balls[clip]) == len(items), f"{name} {clip}: {len(items)} drawings, {len(balls[clip])} balls"
        for n, (f, _) in enumerate(items):
            spot = balls[clip][n] if balls else None
            key = (f[0].tobytes(), spot)
            if key not in index:
                index[key] = len(store)
                store.append(f)
                spots.append(spot)
            order.append(index[key])
        clips[clip] = {"frames": order, "holds": [hold for _, hold in items]}
        if hits and clip in hits:
            clips[clip]["hit"] = hits[clip]
    # trim the shared empty border so sheets stay small
    solid = np.any([f[0][..., 3] > 0 for f in store], axis=0)
    ys, xs = np.where(solid.any(1))[0], np.where(solid.any(0))[0]
    x0, y0, x1, y1 = xs[0], ys[0], xs[-1] + 1, ys[-1] + 1
    w, h = int(x1 - x0), int(y1 - y0)
    rows = -(-len(store) // COLS)
    cols = min(COLS, len(store))
    for k, suffix in ((0, ""), (1, "-n")):
        sheet = np.zeros((rows * h, cols * w, 4), np.uint8)
        for i, f in enumerate(store):
            r, c = divmod(i, cols)
            sheet[r * h : r * h + h, c * w : c * w + w] = f[k][y0:y1, x0:x1]
        Image.fromarray(sheet).save(out / f"{name}{suffix}.png", optimize=True)
    return {"w": w, "h": h, "cols": cols, "footX": int(foot[0] - x0), "footY": int(foot[1] - y0), "clips": clips, **({"balls": spots} if balls else {})}


def load(name):
    return importlib.import_module(name)


def hero(name):
    """One hero: his body module gives the point between his feet, the others give clips and the drawing where a hit lands."""
    body, moves, hits, extra = {
        "jarl": ("jarl_b", ("jarl_moves", "jarl_low", "jarl_air"), ("jarl_moves", "jarl_low"), {}),
        "jarlgod": ("jarl_god", ("jarl_god",), ("jarl_moves", "jarl_low"), {}),
        "coach": ("coach_moves", ("coach_moves", "coach_low", "coach_air"), ("coach_moves", "coach_low"), {"dive": 1}),
        "spider": ("rig", ("spider_moves", "spider_low"), ("spider_moves",), {}),
        "ink": ("rig", ("ink_moves", "ink_low"), ("ink_moves",), {}),
    }[name]
    clips, hit = {}, dict(extra)
    for m in moves:
        clips.update(load(m).clips())
    for m in hits:
        hit.update(load(m).HITS)
    at = load(body)
    return {name: ((at.FX, at.FY), clips, hit)}


def sign(name):
    at = load("bigstage")
    return {f"{name}sign": ((at.FX, at.FY), load(f"{name}_sign").clips(), None)}


def sheets(module):
    return {name: (foot, anims, None) for name, (anims, foot) in load(module).SHEETS.items()}


def one(name, module, clips="CLIPS"):
    m = load(module)
    return {name: (getattr(m, "FOOT", (32, 58)), getattr(m, clips), None)}


HEROES = {n: (hero, (n,)) for n in ("jarl", "jarlgod", "coach", "spider", "ink")} | {f"{n}sign": (sign, (n,)) for n in ("jarl", "spider", "ink", "coach")}
THINGS = {m: (sheets, (m,)) for m in ("things", "props", "powers", "car", "living", "signs", "bowlart", "impact", "thrown", "furniture", "doors", "stinky", "gear", "climb")} | {
    **{n: (one, (n, n)) for n in ("bug", "raccoon", "rat", "duster", "can", "flies", "washer", "crop")},
    "foam": (sheets, ("washer",)),
    "dummy": (one, ("dummy", "dummy")), "sock": (one, ("sock", "sock")), "cologne": (one, ("cologne", "cologne")),
    "cheese": (one, ("cheese", "cheese", "WHOLE")), "half": (one, ("half", "cheese", "HALF")),
}


BALLS = {"spider": spider_ball.SPOTS, "spidersign": spider_ball.SIGN}


def job(task):
    group, folder, make, args = task
    return group, folder, {name: pack(folder, name, foot, anims, hits, BALLS.get(name)) for name, (foot, anims, hits) in make(*args).items()}


def main():
    root, only = Path(sys.argv[1]), sys.argv[2:]
    tasks = [(g, root / d, *how) for d, groups in (("heroes", HEROES), ("things", THINGS)) for g, how in groups.items() if not only or g in only]
    if len(only) > len(tasks):
        sys.exit(f"Groups are {', '.join([*HEROES, *THINGS])}")
    made = {}
    with ProcessPoolExecutor(max_workers=max(1, min(len(tasks), (os.cpu_count() or 4) - 2))) as pool:
        for _, folder, book in pool.map(job, tasks):
            made.setdefault(folder, {}).update(book)
    for folder, book in made.items():
        file = folder / "book.json"
        old = json.loads(file.read_text()) if only and file.exists() else {}
        file.write_text(json.dumps({**old, **book}, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
