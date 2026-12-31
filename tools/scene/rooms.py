"""Two simple rooms: the Dandelion's back room, and a rooftop to jump around on. `rooms.py <out dir>`"""
import json
import math
import sys
from pathlib import Path

from paint import Paint

W = 960
PLATFORMS = json.loads((Path(__file__).parents[2] / "src/sim/rooftop.json").read_text())


def rows(p, y, end, ramps, joint, r=0, h=4, leaning=11):
    """Floor boards or slabs seen at a low angle: rows get deeper toward us."""
    while y < end:
        bw = leaning + 14 + r * 5
        tones = ramps[min(r // 2, len(ramps) - 1)]
        for x in range(-((r * 37) % bw), p.w, bw):
            base, top = tones[p.r.randrange(len(tones))]
            p.rect(x, y, bw, h, joint)
            p.rect(x, y, bw - 1, h - 1, base)
            p.rect(x + 1, y, bw - 3, 1, top)
        y, h, r = y + h, min(h + r % 2, 12), r + 1


# ---------------------------------------------------------------- the back room
WOOD = [
    [("6b3f5e", "86567a"), ("623a58", "7a4e70")],
    [("5a3452", "71466a"), ("522f4c", "684062")],
    [("4a2a46", "5e3a5a"), ("432640", "553452")],
]


def lantern(p, x, y):
    p.rect(x, 0, 1, y - 16, "1c1a34")
    p.blob(x + 0.5, y, 15, 17, "8f1c34")
    p.blob(x + 0.5, y, 13.5, 16, "d8412f")
    p.blob(x - 2, y - 1, 9, 13, "ff7a4a")
    p.blob(x - 3, y - 2, 5, 9, "ffc08a")
    for i in range(-12, 14, 6):
        half = math.sqrt(max(0, 1 - (i / 17) ** 2)) * 14
        p.rect(x - half, y + i, half * 2 + 1, 1, "a62c2c")
    p.rect(x - 6, y - 18, 13, 3, "2b1a2e")
    p.rect(x - 6, y + 15, 13, 3, "2b1a2e")
    p.rect(x, y + 18, 1, 7, "ffc145")


def shelf(p, x, y, w):
    p.rect(x, y, w, 4, "7c4a3a")
    p.rect(x, y, w, 1, "b0705a")
    p.rect(x + 4, y + 4, 3, 6, "4a2a34")
    p.rect(x + w - 7, y + 4, 3, 6, "4a2a34")
    at = x + 5
    while at < x + w - 14:
        kind = p.r.randrange(4)
        if kind == 0:  # stacked bowls
            for i in range(p.r.randrange(2, 5)):
                p.rect(at, y - 4 - i * 3, 13, 3, "e6d5c4")
                p.rect(at + 1, y - 2 - i * 3, 11, 1, "c2493a")
            at += 17
        elif kind == 1:  # a jar
            col = p.r.choice(["c2493a", "d9a03a", "5f8f5a", "6a5fa8"])
            p.rect(at, y - 13, 9, 13, "9fb6c4")
            p.rect(at + 1, y - 9, 7, 8, col)
            p.rect(at + 1, y - 15, 7, 2, "4a3a50")
            at += 13
        elif kind == 2:  # sauce bottles
            for col in ("a63d2f", "3a2230"):
                p.rect(at, y - 11, 5, 11, col)
                p.rect(at + 1, y - 14, 3, 3, "d8c7a4")
                at += 7
            at += 3
        else:  # a tin
            p.rect(at, y - 9, 14, 9, "6a7390")
            p.rect(at, y - 9, 14, 2, "9aa4c4")
            p.rect(at + 2, y - 6, 10, 3, "d9a03a")
            at += 18


def crate(p, x, y, w=30, h=22):
    p.rect(x, y - h, w, h, "4a2a34")
    p.rect(x + 1, y - h + 1, w - 2, h - 2, "9a6448")
    for i in range(1, 3):
        p.rect(x + 1, y - h + i * h // 3, w - 2, 1, "5f3a34")
    p.rect(x + 1, y - h + 1, w - 2, 1, "c78c64")
    for sx in (x + 1, x + w - 4):
        p.rect(sx, y - h + 1, 3, h - 2, "7d4e40")


def kitchen_wall():
    p = Paint(W, 270, 41)
    p.bands([(0, "2a2350"), (60, "352b5e"), (130, "43356c"), (206, "4a3a70")])
    # glazed tiles to shoulder height, each with one lit edge
    for ty in range(132, 206, 12):
        for tx in range(0, W, 16):
            off = 8 if (ty // 12) % 2 else 0
            c = p.r.choice(["3f6a86", "447290", "3a627e"])
            p.rect(tx + off, ty, 16, 12, "2a4560")
            p.rect(tx + off, ty, 15, 11, c)
            p.rect(tx + off, ty, 15, 1, "5f92ac")
    p.rect(0, 126, W, 6, "6b3f3a")
    p.rect(0, 126, W, 1, "b0705a")
    for x in range(0, W, 240):  # posts
        p.rect(x + 176, 0, 12, 206, "4a2a3a")
        p.rect(x + 176, 0, 2, 206, "7d4e50")
    for x, w in ((16, 96), (210, 128), (520, 110), (694, 90)):
        shelf(p, x, 108, w)
    shelf(p, 240, 74, 80)
    shelf(p, 560, 74, 70)
    # a round window with the dusk in it
    for x in (410, 850):
        p.blob(x, 78, 34, 34, "2b1a2e")
        p.blob(x, 78, 31, 31, "b9608c")
        p.blob(x, 90, 26, 17, "ff9a5c")
        p.blob(x + 9, 66, 5, 5, "fff3d4")
        p.rect(x - 1, 46, 3, 64, "2b1a2e")
        p.rect(x - 32, 77, 64, 3, "2b1a2e")
    # the doorway to the shop, with a short curtain
    p.rect(648, 96, 62, 110, "2b1a2e")
    p.rect(652, 100, 54, 106, "ffb35c")
    p.rect(652, 160, 54, 46, "ff9a4a")
    for i in range(3):
        p.rect(653 + i * 18, 100, 17, 38, "274a8a")
        p.rect(653 + i * 18, 100, 3, 38, "3f6cc0")
        p.blob(661 + i * 18, 118, 5, 5, "f7eedd")
    # an old fridge, humming
    p.rect(128, 112, 44, 94, "2b2a44")
    p.rect(130, 114, 40, 90, "8fa6b4")
    p.rect(130, 114, 40, 2, "c9dbe2")
    p.rect(130, 146, 40, 2, "5a6f84")
    p.rect(163, 126, 3, 14, "4a5a70")
    p.rect(163, 154, 3, 20, "4a5a70")
    p.rect(136, 122, 10, 8, "ffd34d")
    p.rect(148, 126, 7, 7, "ff8a7a")
    for x, n in ((346, 2), (470, 1), (780, 3)):
        for i in range(n):
            crate(p, x + (i % 2) * 30, 206 - (i // 2) * 22)
    for x in (90, 290, 490, 690, 890):
        lantern(p, x, 40)
    return p


def kitchen_lane():
    p = Paint(W, 270, 42)
    p.rect(0, 202, W, 10, "3a2140")
    p.rect(0, 202, W, 2, "a06a78")
    p.rect(0, 206, W, 1, "5a3452")
    rows(p, 212, 270, WOOD, "2e1a34")
    for x in (70, 480, 800):  # sacks and a mop bucket along the wall
        p.blob(x, 198, 15, 13, "4a3550")
        p.blob(x, 197, 13.5, 12, "b9a088")
        p.blob(x - 3, 194, 8, 7, "d9c4a4")
        p.rect(x - 3, 183, 7, 4, "d9c4a4")
        p.rect(x - 5, 187, 11, 1, "a63d2f")
    p.poly([(604, 194), (626, 194), (623, 212), (607, 212)], "2b4a7a")
    p.poly([(605, 195), (612, 195), (612, 211), (608, 211)], "5d8fd0")
    p.line(618, 196, 634, 150, "a86d36", 2)
    return p


def kitchen_ground():
    p = Paint(W, 64, 43)
    rows(p, 0, 64, [WOOD[2]], "2e1a34", 8, 9)
    return p


# ---------------------------------------------------------------- the rooftop
SLAB = [
    [("6a4a78", "84608e"), ("624470", "7a5886")],
    [("5a3e6a", "70507e"), ("533962", "684a76")],
    [("4a325a", "5e426e"), ("432d52", "563c66")],
]


def town():
    p = Paint(W, 270, 51)
    x = -8
    while x < W:
        w, h = p.r.randrange(44, 84), p.r.randrange(40, 82)
        y = 216 - h
        wall, lit = p.r.choice([("54305f", "6b3f74"), ("4a2c5c", "60396e"), ("5e3560", "764676")])
        p.rect(x, y, w, 270 - y, wall)
        p.rect(x, y, 2, 270 - y, lit)
        if p.r.random() < 0.55:
            p.poly([(x - 4, y), (x + w / 2, y - p.r.randrange(14, 26)), (x + w + 4, y)], "3a2350")
        else:
            p.rect(x - 2, y - 3, w + 4, 4, "3a2350")
            p.rect(x + w * 0.6, y - 15, 3, 12, "3a2350")
        for wy in range(y + 9, 214, 15):
            for wx in range(x + 8, x + w - 9, 14):
                if p.r.random() < 0.42:
                    p.rect(wx, wy, 6, 8, "ffb347")
                    p.rect(wx, wy, 6, 2, "ffd98a")
                else:
                    p.rect(wx, wy, 6, 8, "3d2550")
        x += w + p.r.randrange(-6, 8)
    return p


def platform(p, x, y, w, i):
    """A plank walkway with a striped awning underneath. The top edge is the brightest line in the picture."""
    p.rect(x - 1, y - 1, w + 2, 9, "1c1230")
    p.rect(x, y, w, 7, "8a4a38")
    p.rect(x, y, w, 2, "ffd98a")
    p.rect(x, y + 2, w, 1, "d98a4c")
    for bx in range(x + 13, x + w, 14):
        p.rect(bx, y + 2, 1, 5, "5a2c30")
    a, b = (("e5384f", "a32440"), ("2f9a8c", "1f6a68"), ("ff9a3c", "b8602c"))[i % 3]
    for k, sx in enumerate(range(x + 3, x + w - 8, 10)):
        col = a if k % 2 == 0 else "f7e6cb"
        shade = b if k % 2 == 0 else "b79a9a"
        p.rect(sx, y + 8, 10, 7, col)
        p.blob(sx + 5, y + 15, 5, 3.4, col)
        p.rect(sx, y + 8, 10, 2, shade)


def rooftop_lane(W=W, PLATFORMS=PLATFORMS):
    """Also one long piece, for the scene with the bells: what is painted there is solid there."""
    p = Paint(W, 270, 52)
    # posts first, so walkways sit on them
    for i, f in enumerate(PLATFORMS):
        if any(o is not f and o["x"] == f["x"] and o["y"] > f["y"] for o in PLATFORMS):
            base = 184
        else:
            base = 206
        for sx in (f["x"] + 6, f["x"] + f["w"] - 10):
            p.rect(sx, f["y"] + 6, 4, base - f["y"] - 6, "2c1a3c")
            p.rect(sx, f["y"] + 6, 1, base - f["y"] - 6, "5e3f70")
    p.rect(0, 194, W, 18, "3a2250")  # the parapet
    p.rect(0, 192, W, 4, "8a6090")
    p.rect(0, 192, W, 1, "c79ab4")
    for x in range(0, W, 32):
        p.rect(x, 197, 1, 14, "2c1a3c")
    rows(p, 212, 270, SLAB, "2e1c40")
    for i, f in enumerate(PLATFORMS):
        platform(p, f["x"], f["y"], f["w"], i)
    for x in [x + by for by in range(0, W, 960) for x in (60, 400, 706, 900)]:  # short lamps on the parapet
        p.rect(x - 1, 172, 3, 22, "1c1a34")
        p.blob(x + 0.5, 167, 6, 6, "ffc145")
        p.blob(x + 0.5, 167, 4, 4, "fff0b0")
        p.rect(x - 5, 159, 12, 2, "1c1a34")
    # a water tank and a rusty vent
    for by in range(0, W, 960):
        p.rect(by + 850, 150, 4, 44, "2c1a3c")
        p.rect(by + 878, 150, 4, 44, "2c1a3c")
        p.rect(by + 842, 108, 48, 44, "5a3040")
        for i, c in enumerate(("7d4450", "9a5a5a", "8a4e54", "6b3a4a")):
            p.rect(by + 844 + i * 11, 109, 10, 42, c)
        p.poly([(by + 838, 109), (by + 866, 88), (by + 894, 109)], "3a2350")
        p.rect(by + 842, 122, 48, 2, "3a2040")
        p.rect(by + 842, 140, 48, 2, "3a2040")
        p.rect(by + 24, 176, 20, 18, "4f5a7c")
        p.rect(by + 24, 176, 20, 2, "8f9cc0")
        p.rect(by + 20, 170, 28, 6, "3a4262")
    return p


def roofs_lane():
    long = [{**f, "x": f["x"] + by} for by in (0, 960) for f in PLATFORMS]
    return rooftop_lane(2400, [f for f in long if f["x"] < 1500 and f["x"] != 1392])


def rooftop_ground():
    p = Paint(W, 64, 53)
    rows(p, 0, 64, [SLAB[2]], "2e1c40", 8, 9)
    return p


out = Path(sys.argv[1])
for name, draw in {"kitchen-wall": kitchen_wall, "kitchen-lane": kitchen_lane, "kitchen-ground": kitchen_ground, "rooftop-town": town,
                   "rooftop-lane": rooftop_lane, "roofs-lane": roofs_lane, "rooftop-ground": rooftop_ground}.items():
    draw().save(out / f"{name}.png")
