"""INK's tattoos once they lift off: a crane, a tiger, a storm of petals. Also the light he throws.

They keep the look of the skin they came from: flat inks, a dark line, no shading.
"""
import math

import numpy as np
from ink_rig import HOT, PETAL, orb, petals
from px import Px
from things import bare

LINE = "2a1050"


def crane(wing, dive=False):
    p = Px(64, 56)
    x, y = 32, 28
    if dive:
        body, neck, beak, legs = ((x - 8, y - 5), (x + 7, y + 4)), (x + 15, y + 11), (x + 22, y + 17), (x - 20, y - 13)
    else:
        body, neck, beak, legs = ((x - 8, y + 2), (x + 6, y)), (x + 15, y - 5), (x + 23, y - 4), (x - 21, y + 6)
    p.limb(body[0], legs, 1.1, 0.8, ["7a3cf0"])
    # far wing
    tip = (x - 6, y - 20 * wing - 2)
    p.poly([(x - 5, y), (x + 5, y - 1), tip, (tip[0] - 8, tip[1] + 6 * wing + 3)], ["b98aff"], edge=LINE)
    p.limb(*body, 5, 4, ["ffffff"], edge=LINE)
    p.limb(body[1], neck, 2.4, 1.8, ["ffffff"], edge=LINE)
    p.ellipse(neck[0], neck[1], 2.6, 2.4, ["ffffff"], edge=LINE)
    p.dots([(neck[0] - 1, neck[1] - 2), (neck[0], neck[1] - 2), (neck[0] + 1, neck[1] - 2)], "e5386f")
    p.limb((neck[0] + 2, neck[1]), beak, 1.1, 0.6, ["ffc145"])
    p.dots([(neck[0] + 1, neck[1])], "1c0f1c")
    # near wing: white, then pink, then dark feathers
    w = -24 * wing
    root = [(x - 7, y + 1), (x + 6, y)]
    for k, col in ((1, "2b1a5a"), (0.8, "ff7ab0"), (0.56, "ffffff")):
        p.poly([*root, (x + 2 - 6 * k, y + w * k), (x - 8 - 9 * k, y + w * k * 0.8 + 3)], [col], edge=LINE if k == 1 else None)
    p.poly([(x - 7, y), (x - 17, y - 2 + (4 if dive else 6)), (x - 15, y + 5), (x - 7, y + 4)], ["2b1a5a"])
    return p.finish("a066ff")


TIGER = ["ff9a4a", "ffb869"]


def tiger(t, swipe=0):
    """Runs flat out, tail last."""
    p = Px(72, 48)
    x, y, floor = 34, 26, 42
    s = math.sin(t / 4 * math.tau)
    c = math.cos(t / 4 * math.tau)
    up = -abs(c) * 2
    tail = [(x - 15, y), (x - 23, y - 4 + s * 2), (x - 27, y - 11 + s * 2), (x - 24, y - 16 + s)]
    for a, b in zip(tail, tail[1:]):
        p.limb(a, b, 1.9, 1.7, TIGER, edge=LINE)
    p.dots([tail[1], tail[2], tail[3]], LINE)
    hips = ((x - 11, y + 4 + up, -1, 0.5), (x + 11, y + 4 + up, 1, 1.0))
    for far in (1, 0):
        for hx, hy, side, _ in hips:
            reach = (s if far else -s) * 9 * side
            foot = (hx + 2 + reach, floor - 2 - max(0, c * (1 if far else -1)) * 4)
            if swipe and side > 0 and not far:
                foot = [(x + 23, y - 10), (x + 27, y + 3)][swipe - 1]
            p.limb((hx, hy), foot, 3.4, 2.4, ["d8702c"] if far else TIGER, edge=LINE)
            p.ellipse(foot[0] + 1, foot[1], 2.8, 2.1, ["fff6e0"], edge=LINE)
    p.limb((x - 11, y + up), (x + 11, y - 1 + up), 7.4, 8, TIGER, edge=LINE)
    p.limb((x - 8, y + 5 + up), (x + 8, y + 5 + up), 1.8, 1.8, ["fff6e0"])
    for k in range(5):
        a = x - 13 + k * 6
        p.dots([(a + j // 2, y - 7 + j + up) for j in range(7 - k % 2 * 2)], LINE)
        p.dots([(a + 1 + j // 2, y - 7 + j + up) for j in range(4)], LINE)
    hx, hy = x + 19, y - 6 + up
    for e in (-4, 4):
        p.ellipse(hx + e - 1, hy - 7, 2.6, 2.6, TIGER, edge=LINE)
    p.ellipse(hx, hy, 8.2, 7.6, TIGER, edge=LINE)
    p.ellipse(hx + 4, hy + 3, 4.4, 3.4, ["fff6e0"])
    p.dots([(hx + 6, hy + 1), (hx + 7, hy + 1), (hx + 7, hy + 2)], "e5386f")
    p.dots([(hx + 1, hy - 2), (hx + 2, hy - 2), (hx + 5, hy - 2), (hx + 6, hy - 2)], "ffe066")
    p.dots([(hx + 2, hy - 2), (hx + 6, hy - 2)], "1c0f1c")
    p.dots([(hx - 1, hy - 7), (hx + 1, hy - 6), (hx + 3, hy - 7), (hx + 1, hy - 5), (hx - 6, hy - 1), (hx - 5, hy - 1), (hx - 6, hy + 2), (hx - 5, hy + 2)], LINE)
    if swipe or t % 2:
        p.poly([(hx + 2, hy + 4), (hx + 8, hy + 4), (hx + 5, hy + 8)], ["5a1420"])
        p.dots([(hx + 3, hy + 4), (hx + 7, hy + 4)], "ffffff")
    p.ellipse(x - 3, y + 1 + up, 2.2, 2.2, ["ff7ab0"])  # a flower came along
    p.dots([(x - 3, y + 1 + up)], "ffe066")
    if swipe:
        for k in range(3):
            p.dots([(x + 24 + k * 4 + j // 3, y - 14 + j * 2 + k) for j in range(9)] + [(x + 25 + k * 4 + j // 3, y - 14 + j * 2 + k) for j in range(9)], "fbf4ff" if k == 1 else "c79bff")
    return p.finish("a066ff")


LEAF = (["PP..", "pPP.", ".pPP", "..p."], ["..PP", ".PPp", "PPp.", ".p.."], [".PP.", "PPPp", ".pp."])
TINT = ({"P": "ffb3d4", "p": "e5588f"}, {"P": "ff7ab0", "p": "b8386f"}, {"P": "dcc4ff", "p": "8a4af5"})


def storm(t):
    """Petals in two slanted rings around his chest."""
    p = Px(112, 72)
    for i in range(20):
        a = math.tau * i / 20 + t / 8 * math.tau / 10
        r = 47 if i % 2 else 35
        x, y = 54 + math.cos(a) * r, 36 + math.sin(a) * r * 0.36 + math.cos(a + i % 5) * 6
        if math.sin(a) > -0.3:
            p.stamp(x, y, LEAF[(i + t // 2) % 3], TINT[i % 3])
        else:
            p.dots([(x, y), (x + 1, y), (x + 1, y + 1)], TINT[i % 3]["p"])
    return bare(p)


def rise(frame, seed):
    """Fades in like ink soaking into paper, pixel by pixel."""
    rng = np.random.default_rng(seed)
    noise = rng.random((frame[0].shape[0] // 2 + 1, frame[0].shape[1] // 2 + 1)).repeat(2, 0).repeat(2, 1)[: frame[0].shape[0], : frame[0].shape[1]]
    out = []
    for share in (0.25, 0.5, 0.75):
        color, normal = frame[0].copy(), frame[1].copy()
        solid = color[..., 3] > 0
        color[solid & (noise > share - 0.1)] = [160, 102, 255, 255]
        color[noise > share] = 0
        normal[color[..., 3] == 0] = 0
        out.append(((color, normal), 2))
    return out


def shot(size, t):
    """A ball of light with a torn tail. The biggest one has petals in it."""
    r = (4.6, 7.4, 13)[size]
    p = Px(96, 40)
    x, y = 66, 20
    for col, k in zip(HOT[:3], (1, 0.72, 0.42)):
        for j, (off, ln) in enumerate(((0, 3.6), (-0.6, 2.4), (0.6, 2.7))):
            wob = math.sin(t * 1.6 + j * 2) * r * 0.16
            p.poly([(x, y + off * r - r * 0.55 * k), (x, y + off * r + r * 0.55 * k), (x - r * ln * k - (t + j) % 3, y + off * r * 1.2 + wob)], [col])
    pulse = (0, 0.7, 0, -0.5)[t]
    for col, k in ((HOT[1], 1), (HOT[2], 0.78), (HOT[3], 0.54)):
        p.ellipse(x, y, (r + pulse) * k, (r + pulse) * k, [col])
    if size == 2:
        petals(p, [(x - 22 - t * 5, y - 11), (x - 14 - t * 4, y + 12), (x - 36 - t * 3, y + 3)])
        for i in range(3):
            a = t * 1.57 + i * 2.1
            p.dots([(x + math.cos(a) * (r + 2), y + math.sin(a) * (r + 2))], "ffffff")
    return bare(p)


def glow(size, t):
    """What sits in his hands while he charges."""
    p = Px(96, 40)
    r = (4, 7, 11)[size] + (0, 0.8, 0, -0.6)[t]
    orb(p, 66, 20, r)
    for i in range(3 + size * 2):
        a = i * 2.4 + t * 0.3
        d = r + 9 - (t * 2 + i * 3) % 8
        p.dots([(66 + math.cos(a) * d, 20 + math.sin(a) * d)], ("dcc4ff", "ff7ab0", "ffffff")[i % 3])
    return bare(p)


FLAP = (1, 0.35, -0.45, 0.35)
CRANES = [(crane(w), 2) for w in FLAP]
TIGERS = [(tiger(t), 1) for t in range(4)]
STORM = [(storm(t), 1) for t in range(8)]
SHEETS = {
    "crane": ({"open": rise(CRANES[0][0], 1), "loop": CRANES, "strike": [(crane(0.9, True), 1)]}, (32, 28)),
    "tiger": ({"open": rise(TIGERS[0][0], 2), "loop": TIGERS, "strike": [(tiger(0, 1), 1), (tiger(0, 2), 2)]}, (34, 43)),
    "petals": ({"open": STORM[:3], "loop": STORM, "strike": STORM}, (56, 60)),
    "blast": ({**{f"size{s}": [(shot(s, t), 1) for t in range(4)] for s in range(3)}, **{f"glow{s}": [(glow(s, t), 1) for t in range(4)] for s in range(3)}}, (66, 20)),
}
