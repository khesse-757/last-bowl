"""Pack every sprite into a color sheet, a matching normal sheet and one JSON per folder. `pack.py <assets dir>`"""
import json
import sys
from pathlib import Path

import bigstage
import car
import cheese
import coach_air
import coach_low
import coach_moves
import coach_sign
import cologne
import ink_low
import ink_moves
import ink_sign
import jarl_air
import jarl_b
import jarl_god
import jarl_low
import jarl_moves
import jarl_sign
import living
import numpy as np
import powers
import props
import rig
import signs
import sock
import spider_low
import spider_moves
import spider_sign
import things
from dummy import CLIPS as DUMMY
from PIL import Image

COLS = 8


def pack(out, name, foot, anims, hits=None):
    """`anims` maps a clip name to [(frame, hold), ...]. Drawings used twice are stored once."""
    store, index, clips = [], {}, {}
    for clip, items in anims.items():
        order = []
        for f, _ in items:
            key = f[0].tobytes()
            if key not in index:
                index[key] = len(store)
                store.append(f)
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
    return {"w": w, "h": h, "cols": cols, "footX": int(foot[0] - x0), "footY": int(foot[1] - y0), "clips": clips}


def write(out, book):
    (out / "book.json").write_text(json.dumps(book, separators=(",", ":")) + "\n")


def main():
    root = Path(sys.argv[1])
    heroes, things_dir = root / "heroes", root / "things"
    for d in (heroes, things_dir):
        d.mkdir(parents=True, exist_ok=True)
    clips = {**jarl_moves.clips(), **jarl_low.clips(), **jarl_air.clips()}
    book = {"jarl": pack(heroes, "jarl", (jarl_b.FX, jarl_b.FY), clips, {**jarl_moves.HITS, **jarl_low.HITS})}
    book["jarlgod"] = pack(heroes, "jarlgod", (jarl_god.FX, jarl_god.FY), jarl_god.clips(), {**jarl_moves.HITS, **jarl_low.HITS})
    book["coach"] = pack(heroes, "coach", (coach_moves.FX, coach_moves.FY), {**coach_moves.clips(), **coach_low.clips(), **coach_air.clips()}, {**coach_moves.HITS, **coach_low.HITS, "dive": 1})
    book["spider"] = pack(heroes, "spider", (rig.FX, rig.FY), {**spider_moves.clips(), **spider_low.clips()}, spider_moves.HITS)
    book["ink"] = pack(heroes, "ink", (rig.FX, rig.FY), {**ink_moves.clips(), **ink_low.clips()}, ink_moves.HITS)
    for name, module in (("jarl", jarl_sign), ("spider", spider_sign), ("ink", ink_sign), ("coach", coach_sign)):
        book[f"{name}sign"] = pack(heroes, f"{name}sign", (bigstage.FX, bigstage.FY), module.clips())
    write(heroes, book)
    book = {name: pack(things_dir, name, foot, anims) for name, (anims, foot) in {**things.SHEETS, **props.SHEETS, **powers.SHEETS, **car.SHEETS, **living.SHEETS, **signs.SHEETS}.items()}
    book["dummy"] = pack(things_dir, "dummy", (32, 58), DUMMY)
    book["sock"] = pack(things_dir, "sock", sock.FOOT, sock.CLIPS)
    book["cologne"] = pack(things_dir, "cologne", cologne.FOOT, cologne.CLIPS)
    book["cheese"] = pack(things_dir, "cheese", cheese.FOOT, cheese.WHOLE)
    book["half"] = pack(things_dir, "half", cheese.FOOT, cheese.HALF)
    write(things_dir, book)


main()
