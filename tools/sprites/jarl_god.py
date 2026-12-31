"""JARL as a thunder god: every shape of him drawn again a third larger, with the same head on top of all that.

The kit draws shapes from numbers, so asking for bigger numbers gives a real larger drawing with its own edges and shading.
Nothing is stretched. His face is typed pixel by pixel, so it keeps its size, which also makes the rest of him look enormous.
"""
import jarl_air
import jarl_b
import jarl_b_poses
import jarl_low
import jarl_moves
import numpy as np
from px import Px

S = 1.42
W, H, FX, FY = 236, 196, 104, 150
SMALL = (jarl_b.FX, jarl_b.FY)
OUT = "ffc145"


class Big(Px):
    """Takes the small numbers, draws the big shapes. `plain` is for the head, which only moves."""

    def __init__(self, w=0, h=0):
        super().__init__(W, H)
        self.plain = None

    def at(self, x, y):
        if self.plain:
            ox, oy = self.plain
            bx, by = self.spot(ox, oy)
            return bx + x - ox, by + y - oy
        return self.spot(x, y)

    @staticmethod
    def spot(x, y):
        return FX + (x - SMALL[0]) * S, FY + (y - SMALL[1]) * S

    @property
    def k(self):
        return 1 if self.plain else S

    def ellipse(self, cx, cy, rx, ry, ramp, **k):
        return super().ellipse(*self.at(cx, cy), rx * self.k, ry * self.k, ramp, **k)

    def limb(self, a, b, ra, rb, ramp, **k):
        return super().limb(self.at(*a), self.at(*b), ra * self.k, rb * self.k, ramp, **k)

    def mask_poly(self, pts):
        return super().mask_poly([self.at(*p) for p in pts])

    def stamp(self, x, y, rows, pal, **k):
        super().stamp(*(round(v) for v in self.at(x, y)), rows, pal, **k)

    def dots(self, pts, col):
        super().dots([self.at(*p) for p in pts], col)


def head(p, x, y, face, bounce=0.0):
    p.plain = (x, y + 4)
    HEAD(p, x, y, face, bounce)
    p.plain = None


HEAD = jarl_b.head


def burst(stage):
    """A bigger hammer makes a bigger mess."""

    def draw(p):
        x, y = SMALL[0] + 45, SMALL[1]
        if stage == 0:
            for col, k in (("ff7a2f", 1.0), ("ffc145", 0.8), ("ffffff", 0.55)):
                for i in range(7):
                    a = np.radians(-172 + i * 27)
                    r = (30 + i % 2 * 8) * k
                    c, s = np.cos(a), np.sin(a)
                    p.poly([(x - s * 6 * k, y + c * 6 * k), (x + c * r, y + s * r), (x + s * 6 * k, y - c * 6 * k)], [col])
        for i, dx in enumerate((-26, -16, 16, 25, 33)):
            size = (3.6, 4.6, 2.6, 1.6)[stage]
            p.ellipse(x + dx * (0.8 + stage * 0.14), y - size - stage * i % 3, size + 1.4, size, ["b98a5e", "f0d9b5", "fff6e0"])
        p.a[FY:] = False

    return draw
GLOW = ["ff7a2f", "ffe27a", "ffffff"]


def sparks(done, seed):
    """A second, orange line around the gold one, and bolts that crawl over him."""
    color, normal = done
    solid = color[..., 3] > 0
    p = np.pad(solid, 1)
    ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~solid
    color[ring] = (255, 122, 47, 255)
    normal[ring] = (128, 128, 255, 255)
    rng = np.random.default_rng(seed)
    ys, xs = np.where(solid)
    for _ in range(4):
        n = rng.integers(len(ys))
        x, y = int(xs[n]), int(ys[n])
        for step in range(9):
            for dx in range(2):
                if 0 <= y < H and 0 <= x + dx < W and (solid | ring)[y, x + dx]:
                    color[y, x + dx] = (255, 255, 255, 255) if step % 3 else (143, 216, 255, 255)
            x += int(rng.integers(-2, 3))
            y += int(rng.integers(-1, 3))
    return color, normal


def clips():
    """The same choreography as ever. Only the size of the pen changes."""
    swaps = [(jarl_b, "Px", Big), (jarl_b_poses, "Px", Big), (jarl_b_poses, "head", head), (jarl_b_poses, "OUT", OUT), (jarl_b_poses, "burst", burst), (jarl_air, "over", lambda done, _: done)]
    keep = [(m, name, getattr(m, name)) for m, name, _ in swaps]
    for m, name, new in swaps:
        setattr(m, name, new)
    try:
        low = jarl_low.clips()
        made = {**jarl_moves.clips(), **{k: low[k] for k in ("crouch", "crouched", "rise", "crouchhit", "crouchshoot")}, **jarl_air.clips()}
    finally:
        for m, name, old in keep:
            setattr(m, name, old)
    n = 0
    out = {}
    for name, frames in made.items():
        out[name] = []
        for f, hold in frames:
            n += 1
            out[name].append((sparks(f, n), hold))
    return out
