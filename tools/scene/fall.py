"""The fall street at dusk, as six layers. `python3 tools/scene/fall.py <out dir>`"""
import json
import math
import sys
from pathlib import Path

from cottage import cottage
from paint import Paint
from street import deep, lane

W = 960
RUST = ["5a2340", "8a2f3a", "b8432f", "e2642c"]


def sky():
    p = Paint(W, 270, 3)
    p.bands([(0, "1c2352"), (34, "27315f"), (70, "444a8c"), (100, "7a5698"), (124, "b9608c"), (144, "ea7470"), (160, "ff9a5c"), (178, "ffc878"), (270, "ffdf9c")])
    for _ in range(90):
        y = int(p.r.random() ** 1.6 * 84)
        p.dot(p.r.randrange(W), y, p.r.choice(["8d93d6", "c9cdf5", "fff3d0"]))
    for x, y in ((90, 20), (411, 34), (640, 14), (868, 40)):
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            p.dot(x + dx, y + dy, "fff3d0" if (dx, dy) == (0, 0) else "9aa0e0")
    # a low moon, big and warm
    p.blob(330, 58, 15, 15, "ffe2b0")
    p.blob(330, 58, 13.4, 13.4, "fff3d4")
    for x, y, r in ((325, 54, 3), (335, 62, 2.2), (333, 51, 1.5), (324, 64, 1.6)):
        p.blob(x, y, r, r, "ffdca6")
    # long clouds, lit from underneath by the sun that just left
    for x, y, w in ((40, 96, 150), (250, 112, 110), (430, 88, 190), (700, 104, 160), (860, 78, 120), (150, 134, 130), (560, 130, 170), (360, 146, 90), (800, 142, 130)):
        hot = y > 120
        rows = (("a8507f", "d9667a", "ffb07a") if hot else ("5b4f92", "8a5a9c", "d9738c"))
        for i, col in enumerate(rows):
            for k in range(4):
                seg = w * p.r.uniform(0.3, 0.6)
                sx = x + p.r.uniform(0, w - seg)
                p.rect(sx, y + i * 2, seg, 2, col)
    return p


def hills():
    p = Paint(W, 270, 4)
    for base, amp, col, top in ((158, 12, "8d4a83", "b45f86"), (168, 9, "6f3a72", "9a4c78")):
        phase = p.r.uniform(0, 9)
        for x in range(W):
            t = x / W * math.tau
            y = base - amp * (math.sin(t * 3 + phase) * 0.6 + math.sin(t * 7 + phase * 2) * 0.4)
            y += -abs(math.sin(x * 0.55 + phase)) * 3 - (x * 7919 % 5) * 0.4
            p.rect(x, y, 1, 270 - y, col)
            p.rect(x, y, 1, 2, top)
    # a steeple and far roofs, with a few lights left on
    for x, w, h in ((118, 26, 16), (150, 20, 12), (402, 30, 18), (436, 22, 13), (676, 28, 17), (708, 20, 12), (884, 26, 15)):
        p.poly([(x, 170), (x + w / 2, 170 - h), (x + w, 170)], "54305f")
        p.rect(x + 3, 168, w - 6, 20, "5e3566")
        p.rect(x + w / 2 - 1, 172, 3, 4, "ffc145")
    p.poly([(539, 168), (545, 122), (551, 168)], "54305f")
    p.rect(538, 158, 14, 30, "5e3566")
    p.rect(544, 163, 3, 5, "ffc145")
    return p


def grove():
    p = Paint(W, 270, 6)
    p.rect(0, 186, W, 90, "4a2247")
    x = -10
    while x < W + 20:
        r = p.r.uniform(20, 32)
        ramp = p.r.choice((["45204a", "6b2a4a", "8e3a48", "b04e46"], ["4a2247", "74304a", "9c4644", "c4623f"], ["3f2350", "5c2f56", "7a3f58", "9c5458"]))
        p.crown(x, 178 - r * 0.45, r, r * 0.95, ramp, 13, 0.4, 4)
        x += r * 1.12
    for x in range(0, W, 7):  # a hedge line that sinks them behind the gardens
        p.blob(x, 199, 7, 6 + p.r.random() * 3, "3a1d40")
    return p


def cottages():
    p = Paint(W, 270, 8)
    lights = []
    p.rect(0, 196, W, 20, "3f5a34")
    walls = [
        dict(wall=("b8503a", "93382f", "d46a48"), roof=("3a3566", "2a2650", "565090"), door="2f7a6c"),
        dict(wall=("dcc09a", "b8957c", "f0d9b5"), roof=("5a3050", "431f3e", "7c4766"), door="a63d2f"),
        dict(wall=("6f8a94", "546c80", "8fa8aa"), roof=("4a2c48", "351c38", "6b4260"), door="d98a2f"),
        dict(wall=("c98a4a", "a3643c", "e2a75e"), roof=("34405f", "252e4a", "505f86"), door="6a2f4a"),
    ]
    for i, (x, w) in enumerate(((26, 132), (222, 146), (430, 128), (612, 148), (812, 130))):
        lights += cottage(p, x, 204, w, flip=i % 2 == 1, **walls[i % 4])
    # clipped hedges and garden shrubs, warm on top
    for x in range(-4, W, 9):
        gap = any(abs(x - d) < 13 for d in (l["x"] for l in lights if l["kind"] == "door"))
        if not gap:
            h = 7 + p.r.random() * 3
            p.blob(x, 205, 7, h, "2f4a34")
            p.blob(x - 1, 203, 5.6, h - 2, "47663a")
            p.leaf(x - 3 + p.r.random() * 5, 198, p.r.choice(["7d9a48", "c98a3a", "5e7f3b"]))
    p.rect(0, 207, W, 9, "3f5a34")
    return p, lights


def front():
    """Dark, close and soft: branches overhead, grass and leaves at our feet."""
    p = Paint(1280, 270, 12)
    for x, side in ((0, 1), (520, -1), (1010, 1)):
        p.branch(x, -4, 0.45 if side > 0 else math.pi - 0.45, 58, 5, "1d1430", 3)
        for _ in range(15):
            a, d = p.r.uniform(0.02, 0.75), p.r.uniform(10, 112)
            cx, cy = x + side * math.cos(a) * d, math.sin(a) * d * 0.5 - 6
            col = p.r.choice(["3a1a38", "52203a", "6e2a34"])
            p.crown(cx, cy, 13, 8, [col, {"3a1a38": "52203a", "52203a": "7a2f36", "6e2a34": "a0402f"}[col]], 6, 0.5, 4)
    for x, w in ((0, 90), (330, 70), (760, 110), (1180, 100)):  # leaf drifts at the very front
        for i in range(w * 3):
            u = p.r.uniform(-1, 1)
            p.leaf(x + w / 2 + u * w / 2, 271 - p.r.random() * 11 * (1 - u * u), p.r.choice(["3a1a38", "52203a", "6e2a34", "8f3a36"]))
    return p


LEAVES = [
    [".....", ".ab..", "abbc.", ".bc..", "...d."],
    ["..a..", "..ab.", "..bc.", "..c..", "..d.."],
    [".....", "..ba.", ".cbba", "..cb.", ".d..."],
    [".....", ".....", "abbbc", "..d..", "....."],
]
FLY = [["w...w", ".wkw.", ".....", ".....", "....."], [".....", ".wkw.", "w...w", ".....", "....."]]
TINTS = [("ffd97a", "ff9a2c", "d0502a", "7a2a2c"), ("ffe89a", "ffc145", "d98a2f", "7a4a2a"), ("ff9a6a", "e5512c", "a63d2f", "5a2340")]


def bits():
    """Falling leaves, four tumbling drawings in three colors, then two drawings of a fly. 5 by 5 cells."""
    p = Paint(20, 20, 1)
    for row, tint in enumerate(TINTS):
        for col, rows in enumerate(LEAVES):
            for y, line in enumerate(rows):
                for x, ch in enumerate(line):
                    if ch != ".":
                        p.dot(col * 5 + x, row * 5 + y, tint["abcd".index(ch)])
    for col, rows in enumerate(FLY):
        for y, line in enumerate(rows):
            for x, ch in enumerate(line):
                if ch != ".":
                    p.dot(col * 5 + x, 15 + y, {"w": "e8f0c0", "k": "1c1a10"}[ch])
    return p


def main():
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    houses, lights = cottages()
    street, lamps = lane(W)
    ground, ground_y = deep(W)
    for name, p in (("sky", sky()), ("hills", hills()), ("grove", grove()), ("cottages", houses), ("lane", street), ("ground", ground), ("front", front()), ("bits", bits())):
        p.save(out / f"fall-{name}.png")
    (out / "fall.json").write_text(json.dumps({"windows": lights, "lamps": lamps, "groundY": ground_y}))


main()
