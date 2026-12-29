"""Route B: JARL drawn in code, part by part, on the final pixel grid."""
import math

from jarl_face import draw_face
from px import Px, ang

W, H, FX, FY = 144, 104, 62, 96  # canvas and where his feet stand
OUT = "ff7a2f"
JACKET = ["15276b", "1e3fa8", "2c62e0", "5d93ff"]
STRIPE = ["b9c6ee", "ffffff"]
PANTS = ["141a33", "222c50", "35436f"]
BOOT = ["3a1d12", "6b3a1e", "96592c"]
FUR = ["5a4030", "8f6c4b", "c49e70", "ead0a0"]
HAIR = ["9c4222", "bf5a2e", "e98a4e", "ffb47a"]
SKIN = ["c77f5e", "f4b790", "ffdcb6"]
STEEL = ["474f6e", "7f8bab", "b9c4da", "f2f6ff"]
GOLD = ["a8641a", "eda62c", "ffe27a"]
WOOD = ["4a2814", "7c4a22", "a86d36"]


def boot(p, x, y, lift=0.0):
    """Chunky boot, toe to the right. `lift` tips the toe up or down."""
    x, y = round(x), round(y)
    p.poly([(x - 5, y - 8), (x + 4, y - 8), (x + 4, y - 1), (x - 5, y - 1)], BOOT, round_x=0.85, edge="24100a")
    p.poly([(x + 1, y - 4.5), (x + 6, y - 4.5 - lift), (x + 9, y - 2 - lift), (x + 9, y - lift), (x - 5, y), (x - 5, y - 2)], BOOT[1:], (0, -0.6, 0.7))
    p.poly([(x - 5, y - 1), (x + 9, y - 1 - lift), (x + 9, y - lift), (x - 5, y)], ["24100a"])
    p.poly([(x - 6, y - 9), (x + 5, y - 9), (x + 5, y - 7), (x - 6, y - 7)], FUR[1:], (0, -0.6, 0.7))


def leg(p, hip, foot, lift=0.0, dark=False):
    knee = ((hip[0] + foot[0]) / 2 + 2, (hip[1] + foot[1] - 8) / 2)
    r = PANTS[:2] if dark else PANTS
    p.limb(hip, knee, 6.4, 5.4, r, edge="0c1024")
    p.limb(knee, (foot[0] - 1, foot[1] - 7), 5.4, 4.4, r)
    boot(p, *foot, lift)


def hammer(p, grip, deg, reach=24, tail=8):
    """Handle runs from the tail through the grip to a head as big as a toolbox."""
    ux, uy = ang(deg, 1)
    vx, vy = -uy, ux
    gx, gy = grip
    hx, hy = gx + ux * reach, gy + uy * reach
    p.limb((gx - ux * tail, gy - uy * tail), (hx, hy), 1.7, 1.7, WOOD, edge="2c160a")

    def box(lo, hi, half, ramp, **k):
        c = [(lo, -half), (hi, -half), (hi, half), (lo, half)]
        pts = [(hx + vx * a + ux * b, hy + vy * a + uy * b) for a, b in c]
        return p.poly(pts, ramp, **k)

    box(-10, 10, 6.5, STEEL[1:2], edge="2a3050")
    # light always comes from above, whichever way the head is turned
    top = 1 if uy < -0.1 or (abs(uy) <= 0.1 and vy < 0) else -1
    for lo, hi, col in ((2, 6.5, STEEL[2]), (4.5, 6.5, STEEL[3]), (-6.5, -4, STEEL[0])):
        pts = [(hx + vx * a + ux * b * top, hy + vy * a + uy * b * top) for a, b in ((-10, lo), (10, lo), (10, hi), (-10, hi))]
        p.poly(pts, [col], (0, -0.6 if lo > 0 else 0.6, 0.6))
    box(-10, -7, 7, GOLD[1:2])
    box(7, 10, 7, GOLD[1:2])
    for s in (-8.4, 8.4):
        p.ellipse(hx + vx * s + ux * 4 * top, hy + vy * s + uy * 4 * top, 1.2, 1.2, [GOLD[2]])
    return hx, hy


def fist(p, x, y):
    p.ellipse(x, y, 3.8, 3.6, SKIN, edge="8f4a32")
    p.dots([(x - 1, y + 1), (x + 1, y + 1)], "c77f5e")


def arm(p, sh, hand, bend=4, far=False, r=5.4):
    mx, my = (sh[0] + hand[0]) / 2, (sh[1] + hand[1]) / 2
    dx, dy = hand[0] - sh[0], hand[1] - sh[1]
    ln = math.hypot(dx, dy) or 1
    el = (mx - dy / ln * bend, my + dx / ln * bend)
    ramp = JACKET[:3] if far else JACKET
    p.limb(sh, el, r, r - 0.8, ramp, edge="0d1a4c")
    p.limb(el, hand, r - 0.8, r - 1.8, ramp)
    if not far:  # white track stripe down the sleeve
        p.limb((sh[0] - 1, sh[1] + 2), (el[0] - 1, el[1]), 0.8, 0.8, STRIPE[1:])
    fist(p, *hand)


CURL = {  # typed curls, also used by INK
    "a": ["..ii.", ".iHHh", "iHhHh", "hHHhd", ".hhd."],
    "b": ["..iii.", ".iHHHh", "iHHhHh", "HHhHHd", "hHHHhd", ".hhdd."],
    "c": [".ii.", "iHHh", "HhHd", ".hd."],
}
TONES = [["9c4222", "c8622f", "e08048"], ["b8532a", "ec9052", "ffb27a"], ["cf6c38", "f9a669", "ffd2a2"]]
LIT = {"d": "cf6c38", "h": "e98a4e", "H": "f9a669", "i": "ffd2a2"}
MID = {"d": "9c4222", "h": "cf6c38", "H": "e98a4e", "i": "ffb27a"}
DIM = {"d": "7c321a", "h": "9c4222", "H": "c05a2c", "i": "e08048"}
# Short curls that hug the skull: kind, x, y, light. Uneven on purpose. Nothing hangs below the ear, or it turns into a wig.
CURLS_LOW = [("a", -12, -1, DIM), ("c", -11, 3, DIM), ("a", 7, -4, DIM), ("c", 7, 0, DIM)]
CURLS_TOP = [("a", 6, -7, DIM), ("a", -12, -5, MID), ("a", 2, -9, MID), ("a", -9, -8, LIT), ("b", -4, -10, LIT), ("a", -8, -4, MID),
             ("a", 4, -5, MID), ("a", -4, -6, LIT), ("a", 0, -6, MID), ("c", -9, 0, MID), ("c", -5, -2, MID), ("c", 0, -3, LIT), ("c", 5, -2, DIM)]


def head(p, x, y, face, bounce=0.0):
    """x, y is the middle of the hairline."""
    b = round(bounce * 0.5)
    p.ellipse(x - 1, y - 1 + b * 0.5, 9.5, 6.5, [DIM["h"], MID["h"]], edge=HAIR[0])
    p.ellipse(x - 8, y + 5, 2.6, 6, [DIM["d"], DIM["h"]], edge=HAIR[0])  # cropped sides, running into the beard
    draw_face(p, x - 9, y, face)
    for kind, cx, cy, pal in CURLS_LOW:
        p.stamp(x + cx, y + cy, CURL[kind], pal)
    p.ellipse(x - 7.5, y + 8.5, 1.8, 2.3, SKIN, edge="a8583c")  # ear
    for kind, cx, cy, pal in CURLS_TOP:
        p.stamp(x + cx, y + cy + (b if cy < -4 else 0), CURL[kind], pal)


def mantle(p, x, y, sag=0.0):
    """Fur over both shoulders, with a ragged edge."""
    p.ellipse(x, y, 19, 6.5, FUR, edge="3c281c")
    for i, dx in enumerate((-16, -12, -8, -3, 2, 7, 11, 15)):
        ln = (5, 7, 6, 7, 6, 7, 6, 4)[i] + sag
        top = y + 4 - abs(dx) * 0.16
        p.poly([(x + dx - 3, top - 3), (x + dx + 3, top - 3), (x + dx + 0.6, top + ln * 0.6)], [FUR[1 + i % 2]], edge="5a4030")
    for i, dx in enumerate((-16, -12, -7, 8, 12, 16)):
        yy = y - 3 + abs(dx) * 0.12 + i % 2 * 2
        p.dots([(x + dx, yy), (x + dx + 1, yy + 1)], FUR[3])
        p.dots([(x + dx + 2, yy + 2), (x + dx + 2, yy + 3)], FUR[0])


def torso(p, x, y, lean=0.0, belly=0.0):
    """x, y is the belt line. A barrel: shoulders as wide as the belly."""
    m = p.mask_poly([(x - 13, y + 1), (x - 15 - belly * 0.4, y - 7), (x - 14 + lean, y - 17), (x + 14 + lean, y - 17), (x + 16 + belly, y - 7), (x + 14, y + 1)])
    q = Px(p.w, p.h)
    q.ellipse(x + 1, y - 8, 20, 17, ["000000"])
    p.put(m, q.n, JACKET, edge="0d1a4c", bias=-0.04)
    p.poly([(x + 5, y), (x + 7 + belly, y - 7), (x + 6 + lean, y - 16), (x + 8 + lean, y - 16), (x + 9 + belly, y - 7), (x + 7, y)], [STRIPE[1]])
    p.dots([(x - 10 + i, y - 2 - (i % 5 == 0)) for i in range(6)], JACKET[1])  # a fold over the belt
    p.poly([(x - 13, y - 1), (x + 14, y - 1), (x + 14, y + 3), (x - 13, y + 3)], ["1a0f14", "3a2320", "5a3a30"], round_x=0.8)
    p.stamp(x + 2, y - 2, ["yyyyyyy", "yGGGGGo", "yGooooo", "yGooyGo", "yGGGGGo", "ooooooo"], {"y": GOLD[2], "G": GOLD[1], "o": GOLD[0]})
