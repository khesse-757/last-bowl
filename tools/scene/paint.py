"""Fast little painter for backgrounds. Whole pixels, hard edges, dithering only where asked."""
import math
import random

import numpy as np
from PIL import Image

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32


def rgb(h):
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


class Paint:
    def __init__(self, w=960, h=270, seed=1):
        self.w, self.h = w, h
        self.a = np.zeros((h, w, 4), np.uint8)
        self.r = random.Random(seed)

    def rect(self, x, y, w, h, col):
        x, y, w, h = (round(v) for v in (x, y, w, h))
        self.a[max(y, 0) : max(y + h, 0), max(x, 0) : max(x + w, 0)] = (*rgb(col), 255)

    def dot(self, x, y, col):
        x, y = round(x), round(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.a[y, x] = (*rgb(col), 255)

    def poly(self, pts, col):
        x0, x1 = max(math.floor(min(p[0] for p in pts)), 0), min(math.ceil(max(p[0] for p in pts)) + 1, self.w)
        y0, y1 = max(math.floor(min(p[1] for p in pts)), 0), min(math.ceil(max(p[1] for p in pts)) + 1, self.h)
        if x1 <= x0 or y1 <= y0:
            return
        yy, xx = np.mgrid[y0:y1, x0:x1] + 0.5
        m = np.zeros(yy.shape, bool)
        for (xa, ya), (xb, yb) in zip(pts, pts[1:] + pts[:1]):
            if ya != yb:
                m ^= ((ya > yy) != (yb > yy)) & (xx < (xb - xa) * (yy - ya) / (yb - ya) + xa)
        self.a[y0:y1, x0:x1][m] = (*rgb(col), 255)

    def blob(self, cx, cy, rx, ry, col):
        x0, x1 = max(math.floor(cx - rx), 0), min(math.ceil(cx + rx) + 1, self.w)
        y0, y1 = max(math.floor(cy - ry), 0), min(math.ceil(cy + ry) + 1, self.h)
        if x1 <= x0 or y1 <= y0:
            return
        yy, xx = np.mgrid[y0:y1, x0:x1] + 0.5
        self.a[y0:y1, x0:x1][((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1] = (*rgb(col), 255)

    def line(self, x0, y0, x1, y1, col, thick=1):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n + 1):
            t = i / n
            self.rect(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, thick, thick, col)

    def bands(self, stops, x0=0, x1=None, soft=0.75):
        """Vertical sky: (y, color) stops, dithered between neighbours."""
        x1 = x1 or self.w
        for (ya, ca), (yb, cb) in zip(stops, stops[1:]):
            for y in range(ya, min(yb, self.h)):
                t = ((y - ya) / (yb - ya) - 0.5) / soft + 0.5
                pick = BAYER[y % 4][np.arange(x0, x1) % 4] < t
                self.a[y, x0:x1, :3] = np.where(pick[:, None], rgb(cb), rgb(ca))
                self.a[y, x0:x1, 3] = 255

    def leaf(self, x, y, col):
        """A three or four pixel leaf cluster."""
        for dx, dy in self.r.choice((((0, 0), (1, 0), (0, 1)), ((0, 0), (1, 0), (1, 1), (2, 1)), ((0, 0), (1, -1), (1, 0)), ((0, 0), (1, 0), (2, 0), (1, 1)))):
            self.dot(x + dx, y + dy, col)

    def crown(self, cx, cy, rx, ry, ramp, puffs=16, size=0.36, leaves=5):
        """Tree crown: big puffs from dark to light, each fringed with single leaves. Light from the upper left."""
        spots = []
        for i in range(puffs):
            a, d = i * 2.39996, math.sqrt((i + 0.5) / puffs) * 0.8
            spots.append((math.cos(a) * d, math.sin(a) * d))
        for step, col in enumerate(ramp):
            t = step / max(len(ramp) - 1, 1)
            for ux, uy in spots:
                if step and ux * 0.45 + uy * 0.9 > 0.75 - t * 0.95 + self.r.uniform(-0.12, 0.12):
                    continue
                k = 1 - t * 0.34
                x, y = cx + (ux - t * 0.1) * rx, cy + (uy - t * 0.16) * ry
                bx, by = rx * size * k, ry * size * k
                self.blob(x, y, bx, by, col)
                for _ in range(leaves):
                    a = self.r.uniform(0, math.tau)
                    self.leaf(x + math.cos(a) * bx, y + math.sin(a) * by, col)

    def branch(self, x, y, ang, length, thick, col, depth=3):
        x1, y1 = x + math.cos(ang) * length, y + math.sin(ang) * length
        self.line(x, y, x1, y1, col, max(round(thick), 1))
        if depth:
            for s in (-1, 1):
                self.branch(x1, y1, ang + s * self.r.uniform(0.3, 0.65), length * 0.68, thick * 0.6, col, depth - 1)

    def save(self, path):
        Image.fromarray(self.a).save(path, optimize=True)
