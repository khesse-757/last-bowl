"""Two families nobody has to learn. Break me: cracked planks, popped nails, light through the gaps. Press me: chunky, gold rimmed, moving."""
import math

from px import Px

DARK = "1a1026"
WOOD = ["5a3018", "9a5a2c", "d0904a", "f4c47a"]
# darker than any other wood, so the light behind it does the talking
OLD = ["3a1c0c", "6a3a1c", "9a5a2c"]
TIN = ["3b4260", "66708c", "a9b4d0", "eef3ff"]
GOLD = ["a8641a", "eda62c", "ffe27a", "fff8c8"]
RED = ["8f1c34", "e5384f", "ff8a8a", "ffd0d0"]
GLOW = ["ffb52c", "ffe27a", "ffffff"]


def rect(p, x0, y0, x1, y1, cols, edge=DARK, light=(0, -0.3, 0.9), **k):
    p.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], cols, light, edge=edge, **k)


# ---- press me
def base(p, x, y, wide=14):
    rect(p, x - wide, y - 7, x + wide, y, TIN[:3])
    rect(p, x - wide - 1, y - 10, x + wide + 1, y - 6, GOLD[:3])


def rays(p, x, y, r):
    for a in range(10):
        q = a / 10 * math.tau
        if math.sin(q) > 0.5:
            continue
        p.limb((x + math.cos(q) * r, y + math.sin(q) * r), (x + math.cos(q) * (r + 5), y + math.sin(q) * (r + 5)), 1, 0.7, ["ffe27a"])


def button(t, done=False):
    """The big red one."""
    p = Px(64, 56)
    x, y = 32, 48
    base(p, x, y, 16)
    if done:
        rect(p, x - 11, y - 12, x + 11, y - 9, ["2f6a4a", "35b36b", "9af0b8"])
        return p.finish(DARK)
    up = (0, 1, 2, 1)[t]
    p.ellipse(x, y - 11 - up, 13.5, 9, GOLD[:3], edge=DARK)
    p.ellipse(x, y - 14 - up, 11.5, 9.5, RED if t % 2 == 0 else ["e5384f", "ff8a8a", "ffffff"], edge=DARK)
    p.ellipse(x - 4, y - 19 - up, 3, 1.6, ["ffffff"])
    if t == 2:
        rays(p, x, y - 15, 18)
    return p.finish(DARK)


def bell(t, done=False):
    """A brass bell in a frame. It rocks a little, because it wants to."""
    p = Px(64, 72)
    x, y = 32, 64
    base(p, x, y, 15)
    for s in (-1, 1):
        p.limb((x + s * 14, y - 9), (x + s * 14, y - 44), 2, 2, TIN[:3], edge=DARK)
    p.limb((x - 15, y - 45), (x + 15, y - 45), 2.4, 2.4, WOOD[:3], edge=DARK)
    sway = (-3, 0, 3, 0)[t]
    col = GOLD if not done else ["4a4060", "6d6088", "8f82ac"]
    p.limb((x + sway * 1.4, y - 19), (x + sway * 1.7, y - 14), 2.2, 2.6, TIN[1:], edge=DARK)
    p.poly([(x - 4, y - 41), (x + 4, y - 41), (x + 8 + sway * 0.5, y - 28), (x + 11 + sway, y - 20), (x - 11 + sway, y - 20), (x - 8 + sway * 0.5, y - 28)], col, round_x=0.85, edge=DARK)
    if not done:
        p.dots([(x - 4 + sway * 0.4, y - 36 + k) for k in range(8)], "ffffff")
        for s in (-1, 1):
            if t % 2 == 0 and s * sway > 0:
                for k in range(2):
                    r = 17 + k * 5
                    p.dots([(x + s * r * math.cos(a / 10), y - 28 + r * math.sin(a / 10)) for a in range(-5, 6)], "ffe27a")
    return p.finish(DARK)


# ---- break me
CRACK = [(-3, -26), (-1, -23), (-4, -20), (0, -17), (3, -14), (0, -11), (2, -8), (-2, -5), (1, -2)]


def planks(worn=0, t=0, gold=False):
    """Three old boards over a hole, and on the other side it is bright."""
    p = Px(72, 56)
    x, y = 36, 44
    lit = GLOW if t else ["eda62c", "ffd34d", "fff3b8"]
    rect(p, x - 22, y - 27, x + 22, y, lit, edge=DARK, light=(0, 0, 1))
    drop = (0, 2, 4)[worn]
    wood = OLD if not gold else ["8a4a12", "c97a1c", "eda62c"]
    for i, (yy, tilt) in enumerate(((-26, -1), (-17, 2), (-8, -2))):
        tilt *= 1 + worn * 0.6
        gone = worn == 2 and i == 1
        for a, b in (((-25, 25),) if not worn else ((-25, -3 - worn * 2), (4 + worn * 2, 25))):
            if gone and a > 0:
                continue
            la, lb = tilt * a / 25, tilt * b / 25 + (drop if a < 0 and worn else 0)
            p.poly([(x + a, y + yy + la), (x + b, y + yy + lb), (x + b - (1 if worn else 0), y + yy + 7 + lb), (x + a, y + yy + 7 + la)], wood, (0, -0.4, 0.85), edge="3a1c0c")
            p.dots([(x + a + 3 + k * 5, y + yy + 4 + round(la)) for k in range(int((b - a) / 6))], wood[0])
        # nails on their way out
        for s in (-1, 1):
            nx, ny = x + s * 21, y + yy + 2 + round(tilt * s)
            p.limb((nx, ny + 1), (nx + s * (1 + worn), ny - 2 - (i + t) % 2 - worn), 0.9, 0.9, TIN[1:3])
            p.ellipse(nx + s * (1 + worn), ny - 3 - (i + t) % 2 - worn, 1.8, 1.2, TIN[2:], edge=DARK)
    p.dots([(x + a, y + b) for a, b in CRACK] + [(x + a + 1, y + b) for a, b in CRACK], "fff3b8")
    if worn:
        p.dots([(x - 12 + k * 2, y - 20 + abs(k - 3)) for k in range(7)] + [(x + 6 + k * 2, y - 6 - k) for k in range(6)], "fff3b8")
    return p.finish("ffd34d" if t else "3a1c0c")


def machine(worn, t, shut=False, legs=-1):
    """A box that makes the Stink. Somebody nailed boards over it, and it glows through them."""
    p = Px(72, 80)
    x, y = 36, 72
    up = 9 if legs >= 0 else 0
    if up:
        for s in (-1, 1):
            lift = 3 if (legs == 0) == (s > 0) else 0
            p.limb((x + s * 10, y - 9), (x + s * 11, y - 2 - lift), 2, 1.8, TIN[:3], edge=DARK)
            p.ellipse(x + s * 12, y - 2 - lift, 4, 2.2, ["8f1c34", "e5384f"], edge=DARK)
    b = y - up
    green = ["8fa032", "d9e85c", "fbffc8"] if t else ["5f7426", "b7c94a", "e8ff7a"]
    rect(p, x - 22, b - 36, x + 22, b, TIN[:3], light=(-0.2, -0.2, 0.9))
    rect(p, x - 24, b - 40, x + 24, b - 34, TIN[1:], light=(0, -0.6, 0.8))
    if shut:
        for k in range(4):
            rect(p, x - 18, b - 31 + k * 7, x + 18, b - 25 + k * 7, TIN[2:], light=(0, -0.6, 0.8))
        rect(p, x - 5, b - 20, x + 5, b - 12, GOLD[:3])
        return p.finish(DARK)
    rect(p, x - 18, b - 31, x + 18, b - 4, green, light=(0, 0, 1))
    for i, (yy, tilt) in enumerate(((-29, 3), (-19, -3), (-10, 2))):
        if worn > i:
            p.poly([(x - 20, b + yy + 1), (x - 8, b + yy + 3 + worn), (x - 10, b + yy + 8 + worn), (x - 20, b + yy + 6)], OLD, (0, -0.4, 0.85), edge="3a1c0c")
            continue
        p.poly([(x - 21, b + yy - tilt), (x + 21, b + yy + tilt), (x + 21, b + yy + 6 + tilt), (x - 21, b + yy + 6 - tilt)], OLD, (0, -0.4, 0.85), edge="3a1c0c")
        for s in (-1, 1):
            p.ellipse(x + s * 18, b + yy + 2 + s * tilt - (t + i) % 2, 1.8, 1.4, TIN[2:], edge=DARK)
        p.dots([(x - 3 + (k % 3), b + yy + k + round((k % 3 - 1) * 0.2)) for k in range(6)], green[2])
    return p.finish("d9e85c" if t else DARK)


# ---- walls that open
def slats(part):
    """A roller shutter, seen from close by. What opens it is painted on it."""
    p = Px(48, 48)
    a, b = 10, 38
    for k in range(5 if part != "foot" else 4):
        rect(p, a + 2, 8 + k * 7, b - 2, 15 + k * 7, TIN[1:], light=(0, -0.6 + k % 2 * 0.5, 0.8))
        p.dots([(q, 14 + k * 7) for q in range(a + 3, b - 3)], TIN[0])
    for s in (a, b - 3):
        rect(p, s, 8, s + 3, 43, ["3a2438", "6d4a60", "9a7a90"], edge=None)
    if part == "foot":
        rect(p, a, 34, b, 41, ["a8641a", "ffd34d", "fff3b8"])
        for k in range(4):
            p.poly([(a + 2 + k * 7, 41), (a + 5 + k * 7, 34), (a + 8 + k * 7, 34), (a + 5 + k * 7, 41)], [DARK])
    x, y = 24, 25
    if part == "bell":
        p.ellipse(x, y, 12, 12, ["241a3c"], edge="ffd34d")
        p.poly([(x - 3, y - 8), (x + 3, y - 8), (x + 5, y), (x + 8, y + 5), (x - 8, y + 5), (x - 5, y)], GOLD[1:], round_x=0.8)
        p.ellipse(x, y + 7, 2.4, 2, GOLD[2:])
    elif part == "button":
        p.ellipse(x, y, 12, 12, ["241a3c"], edge="ffd34d")
        p.ellipse(x, y, 7.5, 7.5, RED[:3], edge="ffe27a")
    elif part == "feet":
        p.ellipse(x, y, 12, 12, ["241a3c"], edge="ffd34d")
        for s in (-1, 1):
            p.ellipse(x + s * 4, y - 1 + s, 2.8, 5, ["ffd34d", "fff3b8"])
            p.ellipse(x + s * 4, y + 6 + s, 2, 2, ["ffd34d", "fff3b8"])
    out = p.finish(DARK)
    return tuple(i[8:42].copy() for i in out)


def box(n):
    """A crate of something that used to be fresh."""
    p = Px(48, 48)
    x, y = 24, 42
    dx = (-2, 2, 0)[n]
    rect(p, x - 16 + dx, y - 33, x + 16 + dx, y, WOOD[:3], light=(0, -0.2, 0.9))
    for k in range(4):
        p.dots([(q, y - 25 + k * 8) for q in range(x - 14 + dx, x + 15 + dx)], WOOD[0])
    for s in (-1, 1):
        rect(p, x + s * 13 - 3 + dx, y - 33, x + s * 13 + 3 + dx, y, WOOD[1:], edge=WOOD[0])
    if n == 0:
        p.ellipse(x + dx, y - 17, 6, 6, ["8f1c34", "e5384f", "ff8a8a"], edge=DARK)
        p.poly([(x + dx, y - 23), (x + dx + 5, y - 27), (x + dx + 2, y - 22)], ["2f9a4a"])
    elif n == 1:
        for k in (-6, 0, 6):
            p.ellipse(x + k + dx, y - 16, 3.4, 5, ["8f6a2c", "f0d24a", "fff0a0"], edge=DARK)
    else:
        p.limb((x - 7 + dx, y - 14), (x + 7 + dx, y - 20), 3, 1.4, ["d9621c", "ff9a4a"], edge=DARK)
        p.limb((x + 8 + dx, y - 20), (x + 11 + dx, y - 24), 1.4, 1, ["2f9a4a", "7be06a"])
    return p.finish(DARK)


def cold():
    """The door of a walk-in freezer. One hand wide, two men heavy."""
    p = Px(64, 192)
    x, y = 32, 184
    ice = ["5d93b8", "9cc8e0", "d6f0ff", "ffffff"]
    rect(p, x - 17, y - 172, x + 17, y, ice[:3], light=(-0.3, -0.1, 0.9))
    rect(p, x - 12, y - 165, x + 12, y - 92, ice[1:], light=(-0.3, -0.1, 0.9))
    rect(p, x - 12, y - 84, x + 12, y - 7, ice[1:], light=(-0.3, -0.1, 0.9))
    p.limb((x - 8, y - 74), (x - 8, y - 40), 2.6, 2.6, TIN[1:], edge=DARK)
    for k in (-168, -88, -4):
        for s in (-1, 1):
            p.dots([(x + s * 14, y + k), (x + s * 14, y + k + 1)], TIN[0])
    # a snowflake says the rest
    for a in range(3):
        q = a / 3 * math.pi + math.pi / 6
        p.limb((x - math.cos(q) * 8, y - 128 - math.sin(q) * 8), (x + math.cos(q) * 8, y - 128 + math.sin(q) * 8), 1.1, 1.1, ["2c62a0"])
    for k in range(6):
        p.limb((x - 15 + k * 6, y - 172), (x - 15 + k * 6, y - 164 + k % 3 * 4), 2, 0.6, ice[2:])
    return p.finish(DARK)


# ---- this way
def arrow(t):
    p = Px(48, 48)
    x, y = 24, 26 - (0, 2, 4, 2)[t]
    p.poly([(x, y - 13), (x + 13, y + 1), (x + 5, y + 1), (x + 5, y + 12), (x - 5, y + 12), (x - 5, y + 1), (x - 13, y + 1)], GOLD[1:], (0, -0.5, 0.8))
    return p.finish(DARK)


def neon(on):
    """A sign the size of a car door, pointing at the way out."""
    p = Px(112, 104)
    x, y = 56, 96
    for s in (-22, 22):
        p.limb((x + s, y), (x + s, y - 44), 2, 2, TIN[:3], edge=DARK)
    rect(p, x - 40, y - 84, x + 40, y - 36, ["1c1230", "2c1e4a"])
    pts = [(-30, -66), (2, -66), (2, -78), (32, -60), (2, -42), (2, -54), (-30, -54)]
    col = (["3a3052"], ["ff5fa8"], ["9bffd8"])[on]
    core = (["4a4068"], ["ffd0ea"], ["ffffff"])[on]
    for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]):
        p.limb((x + ax, y + ay), (x + bx, y + by), 2.4, 2.4, col)
    for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]):
        p.limb((x + ax, y + ay), (x + bx, y + by), 0.9, 0.9, core)
    if on:
        for k in range(9):
            for yy in (-82, -38):
                p.ellipse(x - 36 + k * 9, y + yy, 1.6, 1.6, ["ffe27a"] if (k + on) % 2 else ["a8641a"])
    return p.finish(DARK if not on else ("ff5fa8" if on == 1 else "9bffd8"))


SHEETS = {
    "redbutton": ({"loop": [(button(t), 2) for t in range(4)], "done": [(button(0, True), 1)]}, (32, 48)),
    "bell": ({"loop": [(bell(t), 2) for t in range(4)], "done": [(bell(1, True), 1)]}, (32, 64)),
    "planks": ({f"{'gold' if g else 'worn'}{w}": [(planks(w, 0, g), 6), (planks(w, 1, g), 5)] for g in (False, True) for w in range(3)}, (36, 44)),
    "machine": ({**{f"open{w}": [(machine(w, t), 5) for t in range(2)] for w in range(3)}, **{f"legs{w}": [(machine(w, t, legs=t), 1) for t in range(2)] for w in range(3)}, "shut": [(machine(0, 0, True), 1)]}, (36, 72)),
    "slats": ({k: [(slats(k), 1)] for k in ("mid", "foot", "bell", "button", "feet")}, (24, 34)),
    "boxes": ({f"box{n}": [(box(n), 1)] for n in range(3)}, (24, 42)),
    "colddoor": ({"loop": [(cold(), 1)]}, (32, 184)),
    "goarrow": ({"up": [(arrow(t), 2) for t in range(4)]}, (24, 40)),
    "neon": ({"off": [(neon(0), 1)], "on": [(neon(1), 3), (neon(2), 3)]}, (56, 96)),
}
