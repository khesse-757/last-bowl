"""Fruit Flies: a handful of fat ones with big wings and big eyes, and the banana peel they stole."""
import math

from px import Px

W, H, FX, FY = 96, 98, 48, 70
DARK = "1a1026"
FLY = ["3a2050", "6a4488", "a878c8"]
EYE = ["c2203a", "ff4a55", "ffb0a8"]
WING = ["9fd8f0", "e2faff"]
PEEL = ["b8811c", "ffd34d", "fff3a0"]


def fly(p, x, y, t, face=1, flat=False):
    """One fly, side on. The wings are bigger than he is, and they never stop."""
    x, y = round(x), round(y)
    if flat:  # on his back, legs in the air
        p.limb((x - 5, y + 1), (x - 10, y + 2), 2, 1.6, WING)
        p.limb((x + 3, y + 1), (x + 8, y + 2), 2, 1.6, WING)
        p.ellipse(x, y, 4.4, 3.2, FLY, edge=DARK)
        p.ellipse(x + 4 * face, y, 2.6, 2.6, EYE, edge=DARK)
        for i in (-2, 0, 2):
            p.dots([(x + i, y - 4), (x + i + (t % 2), y - 5)], DARK)
        return
    up = t % 3
    for lean, r in ((-4.5, 7), (1.5, 7)):
        tip = (x + lean * (1 + 0.2 * up) - face, y - (9 if up == 0 else 6 if up == 1 else 1))
        p.limb((x - face, y - 2), tip, 1.4, 3, WING, edge="5a88b0")
    p.ellipse(x - face, y, 4.6, 3.6, FLY, edge=DARK)
    p.dots([(x - face * 2, y - 1), (x - face * 2, y), (x - face * 2, y + 1)], "ffd34d")
    p.ellipse(x + face * 3.6, y - 0.6, 3, 3, EYE, edge=DARK)
    p.dots([(x + face * 4, y - 2)], "ffffff")
    p.dots([(x - 2, y + 4), (x + 1, y + 4)], DARK)


def peel(p, x, y, sway=0, flat=False):
    """The top half of a banana that has no banana in it any more."""
    drop = 3 if flat else 9
    for dx, dy in ((-10, drop), (-3, drop + 3 * (not flat)), (6, drop + 2 * (not flat)), (12, drop - 2)):
        p.limb((x, y), (x + dx * 0.7 + sway, y + dy * 0.5), 2.6, 2.4, PEEL, edge="7a4a10")
        p.limb((x + dx * 0.7 + sway, y + dy * 0.5), (x + dx + sway * 1.5, y + dy), 2.4, 1.3, PEEL)
    p.limb((x, y), (x + 1, y - 5), 2.4, 1.4, PEEL, edge="7a4a10")
    p.dots([(x + 1, y - 7), (x + 1, y - 6), (x, y - 7)], "5a3018")


SPOTS = ((-15, -6), (-6, -14), (7, -15), (16, -7), (-12, 5), (13, 5), (0, -3))


def cloud(t, k=1.0, long=1.0, gap=0, wild=0.0, holds=True):
    p = Px(W, H)
    cx, cy = FX, FY - 16
    if holds and not gap:
        peel(p, cx, cy + 6, sway=(-1, 0, 1, 0)[t % 4])
    for i, (dx, dy) in enumerate(SPOTS):
        a = t * 1.3 + i * 2.1
        x = cx + dx * k * long + math.cos(a) * 1.8 + math.cos(i * 2.4) * wild * 13
        y = cy + dy * k + math.sin(a) * 1.8 + math.sin(i * 2.4) * wild * 13
        if gap:  # they step aside, up and down
            y = cy + (-gap - 6 if i % 2 else gap + 3) + math.sin(a) * 2
            x = cx + (i - 3) * 6.5
        fly(p, x, y, t + i)
    if gap:
        peel(p, cx, cy + gap + 5)
    return p


def dash(t):
    p = cloud(t, 0.72, 1.3)
    for i in range(4):  # speed
        y = FY - 26 + i * 6
        x = FX - 30 - (i * 5 + t * 4) % 9
        p.dots([(x + k, y) for k in range(7)], "ffffff")
    return p.finish(DARK)


def floor(t):
    p = Px(W, H)
    peel(p, FX + 1, FY - 6, flat=True)
    for i, x in enumerate((-19, -9, 12, 22)):
        fly(p, FX + x, FY - 3 - (i == 1), t + i, 1 if i % 2 else -1, flat=True)
    for i, (x, y) in enumerate(((-12, -13), (3, -17), (15, -12))):  # little green coughs
        up = (t * 2 + i * 3) % 6
        p.ellipse(FX + x, FY + y - up, 2.4 - up * 0.25, 2.4 - up * 0.25, ["8fb84a", "c8e87a"])
    return p.finish(DARK)


CLIPS = {
    "idle": [(cloud(t).finish(DARK), 1) for t in range(6)],
    "warn": [(cloud(t, 0.86 - t * 0.07).finish(DARK), 1) for t in range(4)],
    "act": [(dash(t), 1) for t in range(3)],
    "gap": [(cloud(t, gap=13).finish(DARK), 1) for t in range(3)],
    "hurt": [(cloud(t, 1.1, wild=0.5 + t * 0.35, holds=False).finish(DARK), 1) for t in range(3)],
    "dazed": [(floor(t), 2) for t in range(4)],
}
FOOT = (FX, FY)
