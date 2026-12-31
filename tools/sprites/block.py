"""The block: the Pump, the Lung, the Runner, a Porta Potty, a Wet Dog, and everything around the ring."""
import math

from convoy import box, flat, stripes
from px import Px

DARK = "1a1026"
TIN = ["3b4260", "66708c", "a9b4d0", "eef3ff"]
GOLD = ["a8641a", "eda62c", "ffe27a", "fff8c8"]
GOO = ["5f7426", "9ab83a", "d9e85c", "fbffc8"]
RED = ["7a1c38", "e5384f", "ff8a8a"]
BRASS = ["7a3a1c", "c9762c", "ffb85a", "ffe0a0"]
FLESH = ["6a1c4a", "b83a72", "f07aa0", "ffc0d0"]
FUR = ["4a2c3c", "8a5a4c", "c08a62", "ecc48a"]
WATER = ["5bb8f0", "c8f0ff"]


def eyes(p, x, y, s=1.0, mad=0):
    for k in (-1, 1):
        p.ellipse(x + k * 6 * s, y, 4.4 * s, 4 * s, ["fff8c8"], edge=DARK)
        p.dots([(x + k * 6 * s + 1, y), (x + k * 6 * s + 1, y + 1), (x + k * 6 * s, y)], "c2203a")
        p.limb((x + k * 11 * s, y - 6 * s - mad), (x + k * 2 * s, y - 3 * s + mad), 1.4, 1.4, [DARK])


def cracks(p, x, y, worn):
    for k in range(worn):
        cx, cy = x + (-11, 9)[k], y + (-6, 5)[k]
        p.poly([(cx, cy - 8), (cx + 4, cy - 2), (cx + 1, cy), (cx + 5, cy + 8), (cx - 2, cy + 1), (cx + 1, cy - 1)], ["fbffc8"], edge=DARK)


def pump(t, worn=0):
    """Brass, round, with one big piston that stamps up and down. Smoke comes out of the top."""
    p = Px(100, 112)
    x, y = 44, 102
    up = (0, 5, 11, 5)[t]
    box(p, x - 26, y - 10, 52, 10, TIN[:3])
    p.ellipse(x, y - 25, 24, 19, BRASS, edge=DARK)
    for k in range(-2, 3):
        p.dots([(x + k * 9, y - 12), (x + k * 9 + 1, y - 12)], BRASS[3])
    p.ellipse(x, y - 24, 14, 11, GOO[:3], edge=DARK)
    eyes(p, x, y - 27, 0.9, 1)
    p.poly([(x - 7, y - 20), (x + 7, y - 20), (x + 4, y - 16), (x - 4, y - 16)], [DARK])
    p.limb((x, y - 42), (x, y - 52 - up), 5, 5, TIN[1:], edge=DARK)
    box(p, x - 17, y - 62 - up, 34, 11, RED, 1)
    p.limb((x - 15, y - 58 - up), (x - 26, y - 40), 1.8, 1.8, TIN[1:], edge=DARK)
    p.limb((x + 25, y - 30), (x + 33, y - 46), 4, 4, BRASS[:3], edge=DARK)
    p.ellipse(x + 34, y - 48, 6, 3.4, BRASS, edge=DARK)
    if up > 4:
        for k in range(3):
            p.ellipse(x + 34 + (t + k) % 2 * 2, y - 54 - k * 8, 4 + k * 1.3, 3.6 + k, GOO[1:])
    cracks(p, x, y - 26, worn)
    return p.finish(DARK)


def lung(phase, t, worn=0):
    """A big pink bag in an iron cage. In: huge, mouth wide open. Out: flat, shut, and blowing."""
    p = Px(112, 104)
    x, y = 56, 94
    fat = {"in": 6 + t * 2.5, "out": -6 - t, "full": 13}[phase]
    box(p, x - 30, y - 9, 60, 9, TIN[:3])
    for s in (-1, 1):
        p.ellipse(x + s * 14, y - 36, 17 + fat * 0.62, 23 + fat * 0.55, FLESH, edge=DARK)
        for k in range(3):
            p.limb((x + s * 9, y - 45 + k * 9), (x + s * (20 + fat * 0.5), y - 49 + k * 9), 1, 0.8, [FLESH[0]])
    p.limb((x, y - 58), (x, y - 76), 5, 5, BRASS[:3], edge=DARK)
    box(p, x - 11, y - 82, 22, 8, BRASS[:3])
    for s in (-1, 1):  # the cage
        p.limb((x + s * 36, y - 8), (x + s * 34, y - 64), 1.8, 1.8, TIN[1:], edge=DARK)
    p.limb((x - 35, y - 64), (x + 35, y - 64), 1.8, 1.8, TIN[1:], edge=DARK)
    eyes(p, x, y - 44, 1.0, 1)
    if phase == "out":  # an iron shutter over the mouth
        box(p, x - 15, y - 34, 30, 17, TIN[1:])
        for k in range(3):
            flat(p, x - 13, y - 30 + k * 4, 26, 1, DARK)
    else:
        p.ellipse(x, y - 25, 11 + t * 0.7, 9 + t, ["2a0c1c"], edge=DARK)
        p.ellipse(x, y - 22, 7 + t * 0.5, 5 + t * 0.5, GOO[1:3])
        for k in (-6, -2, 2, 6):
            p.poly([(x + k - 2, y - 33), (x + k + 2, y - 33), (x + k, y - 28)], ["fff7e2"])
    cracks(p, x, y - 38, worn)
    return p.finish(DARK)


def runner(t, worn=0, tired=False):
    """A little boiler on two very quick legs, in red shoes. It looks back while it runs."""
    p = Px(88, 104)
    x, y = 44, 94
    s = (0, 1, 0, -1)[t] if not tired else 0
    hop = abs(s) * 3
    for a, up in ((-9 + s * 13, max(0, s) * 5), (9 - s * 13, max(0, -s) * 5)):
        p.limb((x + a * 0.5, y - 20 - hop), (x + a, y - 5 - up), 2.4, 2.2, TIN[1:], edge=DARK)
        p.ellipse(x + a + 3, y - 3 - up, 7, 3.6, RED, edge=DARK)
    b = y - 18 - hop + (2 if tired else 0)
    p.ellipse(x, b - 18, 21, 21, ["1c4a5a", "2f8a94", "7ae0d0"], edge=DARK)
    p.ellipse(x - 2, b - 17, 14, 13, GOO[:3], edge=DARK)
    eyes(p, x - 4, b - 21, 0.95, -2 if tired else 0)
    if tired:
        p.ellipse(x - 3, b - 11, 4, 3.4, ["5a0c1c"], edge=DARK)
        p.ellipse(x + 17, b - 32, 2, 3, WATER, edge=DARK)
    else:
        p.limb((x - 9, b - 11), (x + 2, b - 12), 1.3, 1.3, [DARK])
    p.limb((x + 4, b - 38), (x + 7, b - 47), 4, 4, TIN[:3], edge=DARK)
    for k in range(3):
        p.ellipse(x + 2 - k * 8 - s, b - 52 - k * 3, 3.6 + k, 3 + k * 0.8, GOO[1:])
    for k, sgn in enumerate((-1, 1)):  # arms up in panic
        p.limb((x + sgn * 19, b - 20), (x + sgn * 27, b - 30 - s * sgn * 4 + (14 if tired else 0)), 2, 2, TIN[1:], edge=DARK)
    cracks(p, x, b - 18, worn)
    return p.finish(DARK)


def porta(phase, t=0):
    """Plastic, blue, and in a bad mood. What sits inside throws paper."""
    p = Px(72, 88)
    x, y = 34, 78
    hop = 2 if phase == "warn" and t % 2 else 0
    b = y - hop
    box(p, x - 17, b - 56, 34, 56, ["1c3a8a", "3f7ae0", "8fc4ff"])
    p.poly([(x - 20, b - 55), (x, b - 64), (x + 20, b - 55)], ["7ab8ff", "d6ecff"], edge=DARK)
    p.limb((x + 9, b - 61), (x + 9, b - 69), 2.2, 2.2, TIN[:3], edge=DARK)
    if phase == "shut":
        flat(p, x - 13, b - 50, 26, 46, DARK)
        flat(p, x - 12, b - 49, 24, 44, "5f98f0")
        for k in range(3):
            flat(p, x - 7, b - 44 + k * 4, 14, 1, "1c3a8a")
        p.ellipse(x, b - 26, 5, 5, ["fff7e2"], edge=DARK)  # a moon, cut into the door
        p.ellipse(x + 2, b - 27, 4, 4, ["5f98f0"])
        flat(p, x + 7, b - 25, 3, 4, "ff5f6b")
        return p.finish(DARK)
    flat(p, x - 13, b - 50, 26, 46, DARK)
    if phase == "warn" and t < 2:  # a crack of light, and two eyes in it
        flat(p, x - 12, b - 49, 17 - t * 5, 44, "5f98f0")
        for k in (0, 5):
            p.ellipse(x + 7 - t * 2 + k * 0.7, b - 33, 1.8, 2.2, ["ffe27a"])
        return p.finish(DARK)
    # wide open: a raccoon on his throne
    p.poly([(x + 13, b - 50), (x + 27, b - 46), (x + 27, b - 2), (x + 13, b - 4)], ["5f98f0", "8fc4ff"], edge=DARK)
    p.ellipse(x - 1, b - 10, 10, 6, ["fff7e2"], edge=DARK)
    p.ellipse(x - 1, b - 20, 9, 10, FUR, edge=DARK)
    for s in (-1, 1):
        p.poly([(x - 1 + s * 9, b - 33), (x - 1 + s * 7, b - 42), (x - 1 + s * 2, b - 37)], FUR, edge=DARK)
    p.ellipse(x - 1, b - 32, 9.5, 8, FUR, edge=DARK)
    p.limb((x - 7, b - 33), (x + 5, b - 33), 3, 3, ["2c1a34"])
    for s in (-1, 1):
        p.dots([(x - 1 + s * 4, b - 33), (x - 1 + s * 4, b - 34)], "ffffff")
    p.ellipse(x + 2, b - 28, 3, 2.2, ["ecc48a"])
    p.dots([(x + 3, b - 29)], DARK)
    r = 5 if phase == "fire" else 0
    p.limb((x + 6, b - 22), (x + 15 + r, b - 26 + r * 0.6), 3, 2.6, FUR[1:], edge=DARK)
    if phase != "fire" or t % 2 == 0:
        p.ellipse(x + 18 + r, b - 28 + r * 0.6, 5, 5, ["d8c8e8", "ffffff"], edge=DARK)
        p.ellipse(x + 18 + r, b - 28 + r * 0.6, 1.8, 1.8, ["a8763a"])
    return p.finish(DARK)


def roll(t):
    p = Px(48, 28)
    p.ellipse(18, 15, 8, 8, ["c9b8e0", "ffffff"], edge=DARK)
    a = t * math.pi / 2
    p.ellipse(18, 15, 3, 3, ["a8763a"], edge=DARK)
    p.dots([(18 + math.cos(a) * 5.4, 15 + math.sin(a) * 5.4), (18 + math.cos(a + 0.2) * 5.4, 15 + math.sin(a + 0.2) * 5.4)], "a08cc0")
    p.poly([(20, 22), (32 + t % 2, 20 + t % 2 * 2), (43, 22 - t % 2 * 2), (43, 24), (32, 24), (20, 24)], ["ffffff"], edge=DARK)
    return p.finish(DARK)


def dog(pose, t=0):
    """All eyes and wet fur. He did not start any of this."""
    p = Px(84, 76)
    x, y = 40, 58
    wet = pose in ("idle", "walk", "warn")
    bob = (0, 1, 1, 0)[t % 4]
    if pose == "shake":
        for k in range(12):  # everything he had in his coat
            a = k / 12 * math.tau + t * 0.4
            r = 20 + (t * 5 + k * 3) % 13
            p.ellipse(x + math.cos(a) * r, y - 17 + math.sin(a) * r * 0.8, 2.2, 2.8, WATER, edge=DARK)
    s = (0, 1, 0, -1)[t % 4] if pose in ("walk", "run") else 0
    for k, a in enumerate((-12, -7, 8, 13)):
        p.limb((x + a, y - 11), (x + a + (s * 5 if k % 2 else -s * 5), y - 2), 3, 2.6, FUR, edge=DARK)
    tail = (-24, -26) if pose in ("run", "happy") else (-23, -8)
    wag = (t % 2) * 4 if pose in ("run", "happy") else 0
    p.limb((x - 15, y - 17), (x + tail[0] + wag, y + tail[1]), 3, 2.2, FUR, edge=DARK)
    tilt = (-2, 2)[t % 2] if pose == "shake" else 0
    p.ellipse(x, y - 15 + tilt * 0.5 + (bob if wet else 0) * 0.5, 17, 10, FUR, edge=DARK)
    for k in range(5):  # shaggy
        fx = x - 13 + k * 6
        p.poly([(fx, y - 11), (fx + 5, y - 11), (fx + 2, y - 5)], FUR[1:3], edge=FUR[0])
    hx, hy = x + 18, y - 25 + tilt + (bob if wet else 0)
    if pose == "warn":
        hy += 4
    p.ellipse(hx, hy, 11, 10, FUR, edge=DARK)
    ear = 5 if wet else -2
    for q in (-8, 7):
        p.ellipse(hx + q, hy + ear + tilt, 4, 7.5, FUR[:3], edge=DARK)
    p.ellipse(hx + 6, hy + 4, 6, 4.4, FUR[2:], edge=DARK)
    p.ellipse(hx + 10, hy + 2, 2.2, 1.8, [DARK])
    if pose == "shake":
        p.limb((hx - 3, hy - 2), (hx + 1, hy - 1), 1, 1, [DARK])
        p.limb((hx + 5, hy - 3), (hx + 8, hy - 2), 1, 1, [DARK])
    else:
        for q in (0, 6):  # very large eyes
            p.ellipse(hx + q, hy - 2, 3.4, 3.8, ["ffffff"], edge=DARK)
            p.ellipse(hx + q + 0.8, hy - 1.4, 1.8, 2.4, [DARK])
            p.dots([(hx + q, hy - 3)], "ffffff")
    if pose in ("run", "happy", "bite"):
        p.ellipse(hx + 7, hy + 9, 2.6, 3.8, RED[1:], edge=DARK)
        p.poly([(hx - 8, hy + 7), (hx + 7, hy + 9), (hx - 1, hy + 16)], RED, edge=DARK)  # a scarf: he belongs to somebody now
    elif wet:
        for k in range(3):  # dripping
            q = (t * 4 + k * 7) % 14
            p.ellipse(x - 12 + k * 13, y - 5 + q * 0.5, 1.6, 2.2, WATER)
    return p.finish(DARK)


# ---- the ring
def post(front=0):
    p = Px(40, 88)
    p.limb((20, 80), (20, 14), 4.4, 4.4, RED if front else ["3a2458", "6a4a9a", "a884d8"], edge=DARK)
    p.ellipse(20, 12, 7, 6, GOLD[:3], edge=DARK)
    for y in (26, 42, 58):
        p.limb((14, y), (26, y), 2.6, 2.6, ["fff7e2"], edge=DARK)
    return p.finish(DARK)


def rope(t):
    """One piece of three ropes, 48 wide. The drawing puts them in a row."""
    p = Px(48, 48)
    for k, col in enumerate((("8f1c34", "ff5f6b"), ("b8a0c8", "ffffff"), ("1c3a8a", "5f98f0"))):
        y = 6 + k * 16
        flat(p, 0, y - 2, 48, 5, DARK)
        flat(p, 0, y - 1, 48, 3, col[1])
        flat(p, 0, y + 1, 48, 1, col[0])
        for x in range(3 + t, 48, 8):
            flat(p, x, y - 1, 2, 3, col[0])
    return p.finish(DARK)


def shower(t):
    p = Px(72, 130)
    p.limb((36, 8), (36, 26), 3, 3, TIN[1:], edge=DARK)
    p.poly([(30, 26), (42, 26), (54, 38), (18, 38)], TIN, edge=DARK)
    for k in range(16):
        a = (t * 17 + k * 23) % 76
        q = 19 + (k * 13) % 34
        p.limb((q, 41 + a), (q, 47 + a * 0.97), 0.9, 0.9, ["8fd8ff" if k % 2 else "e0f8ff"])
    return p.finish(DARK)


def wall(t):
    """A piece of the wall of gas. They are stacked, so half the room is gone."""
    p = Px(96, 96)
    for k in range(9):
        a = k / 9 * math.tau + t * 0.35
        p.ellipse(48 + math.cos(a) * 20, 48 + math.sin(a) * 19, 17, 16, GOO[:3])
    p.ellipse(48, 46, 25, 23, GOO[1:])
    p.ellipse(42, 38, 10, 8, GOO[2:])
    return p.finish(GOO[0])


def wave(t):
    """A clap you can see. It runs along the floor: jump."""
    p = Px(56, 40)
    h = (22, 26, 24)[t]
    p.poly([(12, 34), (20, 34 - h), (34, 34 - h * 0.86), (28, 34 - h * 0.45), (42, 34)], ["ffc145", "fff3b0"], edge=DARK)
    p.poly([(18, 34), (23, 34 - h * 0.6), (30, 34 - h * 0.5), (27, 34)], ["ffffff"])
    for k in range(3):
        p.ellipse(8 + k * 16, 33, 5, 3, ["c9b8e0", "fff7e2"])
    return p.finish(DARK)


def lamp(on):
    """A lamp that was not there. It points the way."""
    p = Px(48, 128)
    p.limb((24, 118), (24, 26), 2.2, 1.8, TIN[:3], edge=DARK)
    p.ellipse(24, 118, 8, 4, TIN[:3], edge=DARK)
    p.poly([(13, 24), (35, 24), (29, 12), (19, 12)], TIN[:3], edge=DARK)
    p.ellipse(24, 26, 8, 5, ["ffe27a", "fffbe0"] if on else ["3a3458", "5a5478"], edge=DARK)
    return p.finish(DARK)


def frontdoor(open_=False):
    p = Px(48, 56)
    x, y = 24, 48
    box(p, x - 15, y - 42, 30, 42, ["5a1f34", "a83a4c", "e86a6a"])
    if open_:
        flat(p, x - 11, y - 38, 22, 38, DARK)
        p.poly([(x + 9, y - 38), (x + 20, y - 34), (x + 20, y + 2), (x + 9, y)], ["8a5a34", "c88a4a"], edge=DARK)
        for k in (-4, 3):
            p.ellipse(x + k, y - 20, 1.6, 2, ["ffe27a"])
    else:
        box(p, x - 11, y - 38, 22, 38, ["6a4028", "a86a3a", "d89a5a"])
        flat(p, x - 7, y - 33, 14, 10, "ffcf6a")
        p.dots([(x + 7, y - 17), (x + 8, y - 17), (x + 7, y - 16)], "fff3b0")
    return p.finish(DARK)


SHEETS = {
    "frontdoor": ({"shut": [(frontdoor(), 1)], "open": [(frontdoor(True), 1)]}, (24, 48)),
    "pump": ({f"w{w}": [(pump(t, w), 6) for t in range(4)] for w in range(3)}, (44, 102)),
    "lung": ({**{f"in{w}": [(lung("in", t, w), 10) for t in range(3)] for w in range(3)}, "out0": [(lung("out", t), 5) for t in range(2)]}, (56, 94)),
    "runner": ({**{f"w{w}": [(runner(t, w), 4) for t in range(4)] for w in range(3)}, "tired": [(runner(0, 1, True), 8)]}, (44, 94)),
    "porta": ({"idle": [(porta("shut"), 1)], "warn": [(porta("warn", t), 5) for t in range(3)], "act": [(porta("fire", t), 6) for t in range(2)], "hurt": [(porta("open"), 1)]}, (34, 78)),
    "roll": ({"spin": [(roll(t), 3) for t in range(4)]}, (18, 15)),
    "dog": ({"idle": [(dog("idle", t), 9) for t in range(4)], "walk": [(dog("walk", t), 6) for t in range(4)], "warn": [(dog("warn", t), 5) for t in range(2)], "act": [(dog("shake", t), 3) for t in range(4)],
             "hurt": [(dog("shake", 1), 1)], "sit": [(dog("happy", t), 7) for t in range(2)], "run": [(dog("run", t), 4) for t in range(4)], "bite": [(dog("bite"), 1)]}, (40, 58)),
    "ringpost": ({"back": [(post(), 1)], "front": [(post(1), 1)]}, (20, 80)),
    "ropes": ({"loop": [(rope(0), 1)], "wobble": [(rope(t * 4), 3) for t in range(2)]}, (0, 48)),
    "shower": ({"loop": [(shower(t), 3) for t in range(4)]}, (36, 10)),
    "gaswall": ({"loop": [(wall(t), 5) for t in range(4)]}, (48, 48)),
    "clapwave": ({"loop": [(wave(t), 4) for t in range(3)]}, (26, 34)),
    "spot": ({"off": [(lamp(0), 1)], "on": [(lamp(1), 1)]}, (24, 121)),
}
