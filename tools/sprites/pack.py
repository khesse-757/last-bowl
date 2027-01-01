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

import edges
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
    # the smallest gap to the edge of the canvas. A test holds that nobody living ever has none
    room = min(edges.room(f[0]) for f in store)
    return {"w": w, "h": h, "room": room, "cols": cols, "footX": int(foot[0] - x0), "footY": int(foot[1] - y0), "clips": clips, **({"balls": spots} if balls else {}),
            **({"hands": [hands(f, foot, SKINS[name[:-3] if name == "jarlgod" else name], 1.35 if name == "jarlgod" else 1, name in ("jarlgod", "coach")) for f in store]} if name in (*SKINS, "jarlgod") else {})}


SKINS = {n: [tuple(int(c[i : i + 2], 16) for i in (0, 2, 4)) for c in ramp] for n, ramp in {
    "jarl": ("c77f5e", "f4b790", "ffdcb6"), "spider": ("7a4826", "ae6f41", "d1965f"), "ink": ("a5653c", "dd9d68", "f7c791"), "coach": ("c98d6b", "f2bd96", "ffe0bf")}.items()}  # fmt: skip


def hands(f, foot, skin, k=1.0, pieces=False):
    """Where his hands are in a drawing: the skin that is not his face. x ahead of his feet, y above them as a minus."""
    c = f[0]
    mask = np.zeros(c.shape[:2], bool)
    for tone in skin:
        mask |= (c[..., 3] > 0) & (c[..., :3] == tone).all(-1)
    spots, seen = [], np.zeros_like(mask)
    for y, x in zip(*np.where(mask)):
        if seen[y, x]:
            continue
        todo, blob = [(y, x)], []
        seen[y, x] = True
        while todo:
            b, a = todo.pop()
            blob.append((b, a))
            for q, p in ((b + 1, a), (b - 1, a), (b, a + 1), (b, a - 1)):
                if 0 <= q < mask.shape[0] and 0 <= p < mask.shape[1] and mask[q, p] and not seen[q, p]:
                    seen[q, p] = True
                    todo.append((q, p))
        spots.append((len(blob), sum(a for _, a in blob) / len(blob), sum(b for b, _ in blob) / len(blob)))
    spots.sort(reverse=True)
    # his face is the biggest patch, and what touches it are his ears and neck
    above = [s for s in spots if s[0] >= 0.3 * spots[0][0] and abs(s[1] - foot[0]) < 14 * k and foot[1] - s[2] > 26 * k] or spots[:1]
    face = min(above, key=lambda s: abs(s[1] - foot[0]) - s[0] / 4) if above else (0, 0, 0)
    if pieces:  # glasses and a beard cut his face into bits
        spots = [s for s in spots if not (abs(s[1] - foot[0]) < 15 * k and foot[1] - s[2] > 26 * k)]
        face = (0, -99, -99)
    near = [s for s in spots if s is not face and s[0] >= 5 and abs(s[1] - face[1]) + abs(s[2] - face[2]) > 12 * k][:2]
    return [round(v) for s in near for v in (s[1] - foot[0], s[2] - foot[1])]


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
THINGS = {m: (sheets, (m,)) for m in ("things", "props", "powers", "car", "living", "signs", "bowlart", "impact", "thrown", "furniture", "doors", "stinky", "villain", "gear", "climb", "mustdo", "convoy", "block", "moon", "coo", "fresh", "tales", "hired", "bikes", "blue", "bluein", "bluelast", "blueway", "answers")} | {
    **{n: (one, (n, n)) for n in ("bug", "raccoon", "rat", "duster", "can", "flies", "washer", "crop", "hog", "champ")},
    "junk": (sheets, ("hog",)),
    "foam": (sheets, ("washer",)),
    "dummy": (one, ("dummy", "dummy")), "sock": (one, ("sock", "sock")), "cologne": (one, ("cologne", "cologne")),
    "cheese": (one, ("cheese", "cheese", "WHOLE")), "half": (one, ("half", "cheese", "HALF")),
}


# groups that hold somebody with a face
LIVING = {"bug", "raccoon", "rat", "duster", "can", "flies", "washer", "crop", "hog", "champ", "dummy", "sock", "cologne", "cheese", "half", "stinky", "villain"}

BALLS = {"spider": spider_ball.SPOTS, "spidersign": spider_ball.SIGN}


def job(task):
    group, folder, make, args = task
    made = make(*args)
    living = folder.name == "heroes" or group in LIVING
    wrong = [line for name, (_, anims, _) in made.items() for line in edges.check(name, anims, living)]
    return group, folder, wrong, {name: pack(folder, name, foot, anims, hits, BALLS.get(name)) for name, (foot, anims, hits) in made.items()}


def main():
    root, only = Path(sys.argv[1]), sys.argv[2:]
    tasks = [(g, root / d, *how) for d, groups in (("heroes", HEROES), ("things", THINGS)) for g, how in groups.items() if not only or g in only]
    if len(only) > len(tasks):
        sys.exit(f"Groups are {', '.join([*HEROES, *THINGS])}")
    made, wrong = {}, []
    with ProcessPoolExecutor(max_workers=max(1, min(len(tasks), (os.cpu_count() or 4) - 2))) as pool:
        for _, folder, bad, book in pool.map(job, tasks):
            wrong += bad
            twice = made.setdefault(folder, {}).keys() & book.keys()
            wrong += [f"{name} is drawn by two groups, so one of them is lost" for name in sorted(twice)]
            made[folder].update(book)
    for folder, book in made.items():
        file = folder / "book.json"
        old = json.loads(file.read_text()) if only and file.exists() else {}
        # a drawing that was thrown away leaves the book too
        kept = {k: v for k, v in old.items() if (folder / f"{k}.png").exists()}
        file.write_text(json.dumps({**kept, **book}, separators=(",", ":")) + "\n")
    if wrong:
        sys.exit("These drawings are wrong:\n  " + "\n  ".join(wrong))


if __name__ == "__main__":
    main()
