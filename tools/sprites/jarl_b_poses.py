"""JARL's poses. Every frame is posed by hand, 12 drawings a second.

Route A calls the same functions with its own `draw`, so both routes share one choreography.
"""
import math

from jarl_b import FX, FY, H, OUT, W, arm, fist, hammer, head, leg, mantle, torso
from px import Px


def with_fx(done, fx):
    """Effects sit behind him and never wear his outline."""
    q = Px(W, H)
    fx(q)
    color, normal = done
    show = (color[..., 3] == 0) & q.a
    color[show, :3] = q.c[show]
    normal[show, :3] = (128, 128, 255)
    color[show, 3] = normal[show, 3] = 255
    return color, normal


def blaster(p, x, y, deg):
    """A toy box of a gun: yellow hopper full of bricks, wide red mouth."""
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))

    def box(a, b, lo, hi, ramp, **k):
        p.poly([(x + c * u - s * v, y + s * u + c * v) for u, v in ((a, lo), (b, lo), (b, hi), (a, hi))], ramp, (0, -0.5, 0.8), **k)

    box(-6, 12, -5, 3, ["2c62e0"], edge="15276b")
    box(-6, 12, -5, -3, ["5d93ff"])
    box(-2, 6, -10, -5, ["ffc145"], edge="a8641a")
    box(0, 2, -12, -10, ["e5384f"])
    box(3, 5, -12, -10, ["35b36b"])
    box(12, 17, -7, 5, ["e5384f"], edge="8f1c34")
    box(12, 17, -7, -5, ["ff8a92"])
    box(16, 17, -5, 3, ["4a0f1c"])


def body(dy=0.0, dx=0.0, lean=0.0, belly=0.0, face="smile", hair=0.0, sag=0.0, feet=((-8, 0, 0), (8, 0, 0)), ham=(-14, -23, -112), far=(16, -17),
         near=None, nod=(0, 0), front=False, two_hands=False, reach=24, fx=None, gun=None):
    """One drawing. Offsets are from the point between his feet, y up is negative."""
    p = Px(W, H)
    hx, hy = FX + dx, FY - 14 + dy
    (ax, ay, al), (bx, by, bl) = feet
    grip = (FX + ham[0], FY + ham[1])
    if not front:
        hammer(p, grip, ham[2], reach)
    if far:
        arm(p, (hx + 14 + lean, hy - 13), (FX + far[0], FY + far[1]), -4, far=True)
    if gun is not None and gun < -45:
        blaster(p, FX + far[0], FY + far[1], gun)
    leg(p, (hx + 6, hy + 2), (FX + bx, FY + by), bl, dark=True)
    leg(p, (hx - 6, hy + 2), (FX + ax, FY + ay), al)
    torso(p, hx, hy, lean, belly)
    if two_hands:  # under the mantle and beard, so his face stays clear
        hand = (grip[0] + math.cos(math.radians(ham[2])) * 7, grip[1] + math.sin(math.radians(ham[2])) * 7)
        arm(p, (hx + 13 + lean, hy - 12), hand, 2, far=True)
    mantle(p, hx + lean, hy - 16, sag)
    head(p, round(hx + 3 + lean * 1.3 + nod[0]), round(hy - 29 + nod[1]), face, hair)
    if gun is not None and gun >= -45:
        blaster(p, FX + far[0], FY + far[1], gun)
        fist(p, FX + far[0], FY + far[1])
    if front:
        hammer(p, grip, ham[2], reach)
        if two_hands:
            fist(p, *hand)
    arm(p, (hx - 14 + lean, hy - 12), near and (FX + near[0], FY + near[1]) or grip, 5)
    return with_fx(p.finish(OUT), fx) if fx else p.finish(OUT)


def idle(draw=body):
    """Bounces on his heels, then laughs at nothing."""
    out = []
    bounce = [0, 0, 1, 1, 0, -1, 0, 1]
    for i, b in enumerate(bounce):
        out.append((draw(dy=b, belly=max(b, 0), hair=-b * 0.6, ham=(-14, -23 + b, -112 - b), far=(16, -17 + b)), 2 if i < 2 else 1))
    for i in range(8):
        b = i % 2
        out.append((draw(dy=b * 1.5 - 0.5, belly=1 + b, lean=-1.5, face="laugh", hair=1 - b * 2, nod=(-1, -b), sag=b, far=(12, -19 + b), ham=(-15, -23 + b, -114)), 1))
    return out


def run(draw=body):
    """Mighty run. Contact, down, pass, up, twice."""
    out = []
    feet = [((14, 0, 3), (-14, -4, -4)), ((8, 0, 0), (-15, -8, -5)), ((-1, 0, 0), (-6, -9, -2)), ((-9, -1, -2), (8, -8, 1))]
    dys = [1, 3, 0, -3]
    for i in range(8):
        a, b = feet[i % 4]
        if i >= 4:
            a, b = b, a
        dy = dys[i % 4]
        s = math.sin(i / 8 * math.tau)
        c = math.cos(i / 8 * math.tau)
        out.append((draw(dy=dy, lean=4, belly=1 if dy > 1 else 0, face="smile", hair=-dy * 0.7, sag=dy * 0.6, feet=(a, b), nod=(1, 0),
                         ham=(-14 + s * 2, -24 + dy, -128 - dy * 2), far=(18 + c * 6, -20 - c * 4 + dy)), 1))
    return out


SMEAR = ["ff7a2f", "ffc145", "b9c4da", "ffffff"]


def crescent(p, cx, cy, start, end, r_out, thick, cols, flat=0.94):
    """The hammer's path as one solid shape: thin where it started, fat where it is now."""
    for k, col in enumerate(cols):
        f = 1 - k / len(cols)
        lo = start + (end - start) * (k * 0.16)
        outer, inner = [], []
        for i in range(25):
            t = i / 24
            a = math.radians(lo + (end - lo) * t)
            outer.append((cx + math.cos(a) * r_out, cy + math.sin(a) * r_out * flat))
            r = r_out - thick * f * t**0.8
            inner.append((cx + math.cos(a) * r, cy + math.sin(a) * r * flat))
        p.poly(outer + inner[::-1], [col])


BRICK = [".q.q.", "aqqqa", "abbba", "adddd"]
BRICKS = [{"q": "ff8a92", "a": "e5384f", "b": "e5384f", "d": "8f1c34"}, {"q": "8db4ff", "a": "2c62e0", "b": "2c62e0", "d": "15276b"},
          {"q": "fff0b0", "a": "ffc145", "b": "ffc145", "d": "b8741c"}, {"q": "9af0b8", "a": "35b36b", "b": "35b36b", "d": "17603c"}]


def burst(stage):
    """Impact star, dust and flying bricks where the hammer lands."""

    def draw(p):
        x, y = FX + 43, FY
        if stage == 0:
            for col, k in (("ff7a2f", 1.0), ("ffc145", 0.82), ("fffbe6", 0.6)):
                for a, r in ((-178, 34), (-152, 24), (-122, 33), (-94, 27), (-64, 36), (-38, 27), (-14, 36), (0, 30)):
                    c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
                    p.poly([(x - s * 6 * k, y - 4 + c * 6 * k), (x + c * r * k, y - 4 + s * r * k), (x + s * 6 * k, y - 4 - c * 6 * k)], [col])
            p.a[FY:] = False
        for i, (dx, up) in enumerate(((-24, 2), (-17, 5), (15, 6), (22, 4), (29, 2))):
            size = (3.6, 4.6, 2.6, 1.6)[stage] - i % 2 * 0.8
            spread = (0.8, 1.0, 1.12, 1.2)[stage]
            p.ellipse(x + dx * spread, y - size - up * stage * 0.5, size + 1.4, size, ["b98a5e", "f0d9b5", "fff6e0"])
        for i, (vx, vy) in enumerate(((-13, 19), (-5, 27), (9, 25), (17, 15))):
            t = (0.75, 1.15, 1.5, 1.75)[stage]
            by = y - 6 - (vy * t * 1.35 - 13 * t * t)
            p.stamp(x + vx * t, min(by, y - 4), BRICK, BRICKS[i])

    return draw


def swing(draw=body):
    """Three drawings of wind up, one smear, a held impact, then he hauls it back."""
    wide = ((-11, 0, 0), (10, 0, 0))
    lunge = ((-15, 0, 0), (13, 0, 0))
    ground = dict(front=True, two_hands=True, far=None, ham=(18, -13, 9), feet=lunge)
    out = [
        (draw(dy=2, lean=-1, ham=(-13, -19, 160), far=(10, -14), face="effort", feet=wide, sag=1), 1),
        (draw(dy=1, dx=-2, lean=-3, ham=(-17, -27, -158), far=(4, -20), face="effort", feet=wide, hair=1), 1),
        (draw(dy=-1, dx=-3, lean=-4, belly=2, ham=(-15, -36, -120), far=(-2, -30), face="roar", feet=((-12, 0, 0), (11, -4, 3)), hair=1, nod=(-1, 1)), 3),
        (draw(dy=1, dx=5, lean=5, front=True, two_hands=True, far=None, ham=(21, -20, -12), face="roar", feet=lunge, hair=-1, nod=(1, 0),
              fx=lambda p: crescent(p, FX + 6, FY - 22, -165, 8, 45, 24, SMEAR)), 1),
        (draw(dy=4, dx=6, lean=6, belly=2, face="roar", hair=2, sag=2, nod=(1, 2), fx=burst(0), **ground), 1),
        (draw(dy=3, dx=6, lean=5, belly=1, face="roar", hair=-1, sag=1, nod=(1, 1), fx=burst(1), **ground), 1),
        (draw(dy=3, dx=6, lean=5, belly=1, face="roar", hair=0, sag=0, nod=(1, 1), fx=burst(2), **ground), 2),
        (draw(dy=3, dx=5, lean=4, face="effort", nod=(1, 1), fx=burst(3), **ground), 1),
        (draw(dy=2, dx=2, lean=2, front=True, two_hands=True, far=None, ham=(9, -20, -48), face="effort", feet=wide, hair=1), 1),
        (draw(dy=0, lean=0, ham=(-12, -25, -100), far=(15, -18), face="smile", hair=-1), 1),
    ]
    return out

