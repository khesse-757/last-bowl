"""The Old Cheese: a whole wheel, forgotten since some other owner. Beaten once, it is two halves with one grudge."""
import math

from px import Px

W, H, FX, FY = 96, 104, 48, 96
RIND = ["8a4a12", "c9781c", "f0a72c", "ffd45a"]
PASTE = ["d9a032", "f7cf5c", "ffe88f", "fff6c0"]
MOLD = ["4f6f5e", "7fa58a", "b4d6b0"]
DARK = "1a1026"
HOLES = [(-0.52, -0.42, 0.17), (0.38, -0.55, 0.12), (0.62, 0.3, 0.15), (-0.62, 0.36, 0.13), (0.02, 0.66, 0.11), (-0.1, -0.7, 0.08)]
SPOTS = [(-0.72, -0.02, 0.17), (0.3, 0.66, 0.16), (0.7, -0.2, 0.12)]


def wheel(r, rot=0.0, sx=1.0, sy=1.0, mood="mad", cut=None, lift=0, lean=0, tilt=0.0):
    p = Px(W, H)
    rx, ry = r * sx, r * sy
    cx, cy = FX + lean, FY - ry - lift
    co, si = math.cos(rot), math.sin(rot)

    def at(u, v):
        return cx + (u * co - v * si) * rx, cy + (u * si + v * co) * ry

    p.ellipse(cx, cy, rx, ry, RIND, edge=DARK)
    p.ellipse(cx - 0.5, cy - 0.5, rx - 3.5, ry - 3.5, PASTE, bias=0.12, edge=RIND[1])
    k = r / 25
    for u, v, s in HOLES:
        if cut and u < cut:
            continue
        x, y = at(u, v)
        p.ellipse(x, y, max(s * r, 1.4), max(s * r * 0.85, 1.2), ["a86a1c", "c98a24"], edge=PASTE[0])
    for u, v, s in SPOTS:
        x, y = at(u, v)
        p.ellipse(x, y, s * r, s * r * 0.8, MOLD)
    if cut is not None:  # the flat side where it broke, pale and crumbly
        a, b = at(cut, -1.1), at(cut, 1.1)
        c, d = at(-1.3, 1.1), at(-1.3, -1.1)
        gone = p.mask_poly([a, b, c, d])
        p.a[gone] = False
        pts = [at(cut, -0.92), at(cut + 0.16, -0.8), at(cut + 0.1, -0.3), at(cut + 0.17, 0.1), at(cut + 0.09, 0.5), at(cut + 0.15, 0.82), at(cut, 0.92)]
        m = p.mask_poly(pts) & p.a
        p.put(m, p.n, ["fff6c0"])

    def eye(u, v, look):
        x, y = at(u, v)
        if mood == "dizzy":
            for t in range(30):
                a, d = t * 0.42 + rot, t * 0.17 * k
                p.dots([(x + math.cos(a) * d, y + math.sin(a) * d)], "3a1408")
            return
        p.ellipse(x, y, 4.4 * k, 4.8 * k, ["f7e8d0", "ffffff"], edge="5a2a10")
        p.ellipse(x + look * co * k, y + look * si * k + 0.6, 1.9 * k, 2.2 * k, ["3a1408"])
        inner, outer = at(u - 0.2 * math.copysign(1, u - 0.05), v - 0.12), at(u + 0.2 * math.copysign(1, u - 0.05), v - 0.32)
        p.limb(outer, inner, 1.5 * k, 1.7 * k, ["5a2a10"])

    shift = 0.1 if cut is None else 0.28
    eye(-0.22 + shift, -0.2, 1.4)
    eye(0.28 + shift, -0.2, 1.4)
    wide = {"mad": 0.12, "roar": 0.3, "puff": 0.06, "dizzy": 0.16}[mood]
    mouth = [at(-0.32 + shift, 0.2), at(0.42 + shift, 0.2), at(0.34 + shift, 0.24 + wide), at(-0.24 + shift, 0.24 + wide)]
    p.poly(mouth, ["4a1408"], edge="8a4a12")
    if mood != "puff":
        for u in (-0.2, 0.04, 0.28):
            x, y = at(u + shift, 0.24)
            p.poly([(x - 1.8 * k, y - 0.5), (x + 1.8 * k, y - 0.5), (x, y + 2.8 * k)], ["fffaf0"])
    return p.finish(DARK)


def clips(r, cut=None):
    def w(**k):
        return wheel(r, cut=cut, **k)

    return {
        "idle": [(w(), 3), (w(sx=1.03, sy=0.97), 2), (w(sx=1.05, sy=0.94), 2), (w(sx=1.03, sy=0.97), 2)],
        # rocks back, further and further, with its teeth showing
        "warn": [(w(rot=-0.2, lean=-2, mood="puff"), 1), (w(rot=-0.45, lean=-4, mood="puff"), 1), (w(rot=-0.65, lean=-6, mood="roar"), 1), (w(rot=-0.55, lean=-5, mood="roar"), 1),
                 (w(rot=-0.7, lean=-7, mood="roar"), 1), (w(rot=-0.6, lean=-5, mood="roar"), 1), (w(rot=-0.75, lean=-7, mood="roar"), 1), (w(rot=-0.65, lean=-6, mood="roar"), 1)],
        # sinks flat before a leap: a different shape from the roll warning
        "crouch": [(w(sx=1.1, sy=0.88, mood="puff"), 1), (w(sx=1.2, sy=0.76, mood="puff"), 1), (w(sx=1.28, sy=0.66, mood="mad"), 2), (w(sx=1.25, sy=0.69, mood="mad"), 1), (w(sx=1.3, sy=0.64, mood="roar"), 1), (w(sx=1.26, sy=0.68, mood="roar"), 1)],
        "air": [(w(sx=0.88, sy=1.12, mood="roar"), 1), (w(sx=0.9, sy=1.1, rot=0.1, mood="roar"), 1)],
        "squash": [(w(sx=1.32, sy=0.62, mood="mad"), 1)],
        "roll": [(w(rot=i / 10 * math.tau, mood="roar"), 1) for i in range(10)],
        "dazed": [(w(rot=0.12 * s, sx=1.04, sy=0.95, lean=s, mood="dizzy"), 2) for s in (-1, 0, 1, 0)],
    }


WHOLE = clips(25)
HALF = clips(17, -0.3)
FOOT = (FX, FY)
