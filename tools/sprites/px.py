"""Tiny pixel art kit: every part is placed on whole pixels, shaded in hard steps, and writes a normal map."""
import math

import numpy as np

LIGHT = np.array([-0.42, -0.62, 0.66])
LIGHT = LIGHT / np.linalg.norm(LIGHT)


def rgb(h):
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


class Px:
    def __init__(self, w=128, h=96):
        self.w, self.h = w, h
        self.c = np.zeros((h, w, 3), np.uint8)
        self.a = np.zeros((h, w), bool)
        self.n = np.zeros((h, w, 3), np.float32)
        self.n[..., 2] = 1
        self.yy, self.xx = np.mgrid[0:h, 0:w].astype(np.float32)

    # ---- putting pixels down
    def put(self, mask, normal, ramp, edge=None, bias=0.0, only=None):
        """Shade a mask with a dark to light ramp. `edge` draws a line where the part overlaps something."""
        if only is not None:
            mask = mask & only
        ys, xs = np.flatnonzero(mask.any(1)), np.flatnonzero(mask.any(0))
        if not len(ys):
            return mask
        # only the box around the part, with one pixel to spare for the edge
        box = np.s_[max(0, ys[0] - 1) : ys[-1] + 2, max(0, xs[0] - 1) : xs[-1] + 2]
        m, n, a, c = mask[box], normal[box], self.a[box], self.c[box]
        lit = n @ LIGHT + bias
        cols = np.array([rgb(r) for r in ramp], np.uint8)
        cuts = np.linspace(0.18, 0.92, len(ramp) + 1)[1:-1] if len(ramp) > 1 else []
        idx = np.zeros(m.shape, int)
        for cut in cuts:
            idx += lit > cut
        u = np.pad(a & ~m, 1)
        c[m] = cols[idx][m]
        self.n[box][m] = n[m]
        a |= m
        if edge:
            near = u[:-2, 1:-1] | u[2:, 1:-1] | u[1:-1, :-2] | u[1:-1, 2:]
            c[m & near] = rgb(edge)
        return mask

    # ---- shapes
    def ellipse(self, cx, cy, rx, ry, ramp, **k):
        dx, dy = (self.xx + 0.5 - cx) / rx, (self.yy + 0.5 - cy) / ry
        r2 = dx * dx + dy * dy
        z = np.sqrt(np.clip(1 - r2, 0, 1))
        return self.put(r2 <= 1, np.dstack([dx, dy, z]), ramp, **k)

    def limb(self, a, b, ra, rb, ramp, **k):
        """A tapered capsule from a to b, for arms, legs and handles."""
        ax, ay, bx, by = *a, *b
        px, py = self.xx + 0.5 - ax, self.yy + 0.5 - ay
        ex, ey = bx - ax, by - ay
        ln = max(ex * ex + ey * ey, 1e-6)
        t = np.clip((px * ex + py * ey) / ln, 0, 1)
        r = ra + (rb - ra) * t
        dx, dy = (px - ex * t) / r, (py - ey * t) / r
        r2 = dx * dx + dy * dy
        return self.put(r2 <= 1, np.dstack([dx, dy, np.sqrt(np.clip(1 - r2, 0, 1))]), ramp, **k)

    def mask_poly(self, pts):
        inside = np.zeros((self.h, self.w), bool)
        x, y = self.xx + 0.5, self.yy + 0.5
        j = len(pts) - 1
        for i in range(len(pts)):
            (xi, yi), (xj, yj) = pts[i], pts[j]
            if yi != yj:
                inside ^= ((yi > y) != (yj > y)) & (x < (xj - xi) * (y - yi) / (yj - yi) + xi)
            j = i
        return inside

    def poly(self, pts, ramp, normal=(0, 0, 1), round_x=0.0, **k):
        m = self.mask_poly(pts)
        n = np.zeros((self.h, self.w, 3), np.float32)
        n[:] = normal
        if round_x and m.any():
            xs = np.where(m, self.xx, np.nan)
            with np.errstate(all="ignore"):
                import warnings

                warnings.simplefilter("ignore")
                lo, hi = np.nanmin(xs, 1, keepdims=True), np.nanmax(xs, 1, keepdims=True)
            t = np.nan_to_num((self.xx - (lo + hi) / 2) / np.maximum((hi - lo) / 2, 1)) * round_x
            t = np.clip(t, -0.98, 0.98)
            n = np.dstack([t, np.full_like(t, normal[1]), np.sqrt(1 - t * t)])
        return self.put(m, n, ramp, **k)

    def stamp(self, x, y, rows, pal, flip=False, normal=None):
        """Place hand typed pixels. '.' is empty."""
        x, y = round(x), round(y)
        w = max(len(r) for r in rows)
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in ". ":
                    continue
                px_, py_ = x + (w - 1 - i if flip else i), y + j
                if 0 <= px_ < self.w and 0 <= py_ < self.h:
                    self.c[py_, px_] = rgb(pal[ch])
                    self.a[py_, px_] = True
                    u, v = (i + 0.5) / w * 2 - 1, (j + 0.5) / len(rows) * 2 - 1
                    n = normal or (u * 0.6, v * 0.5, 0.75)
                    self.n[py_, px_] = np.array(n) / np.linalg.norm(n)

    def dots(self, pts, col):
        for x, y in pts:
            x, y = round(x), round(y)
            if 0 <= x < self.w and 0 <= y < self.h:
                self.c[y, x] = rgb(col)
                self.a[y, x] = True

    def paste(self, q, edge=None):
        """Lay another drawing on top, with a dark line where it overlaps this one."""
        self.put(q.a, q.n, ["000000"], edge=edge)
        line = (self.c == rgb(edge)).all(2) if edge else np.zeros_like(q.a)
        show = q.a & ~line
        self.c[show] = q.c[show]

    # ---- finishing
    def finish(self, outline):
        return finish(self.c, self.a, self.n, outline)


def despeckle(c, a):
    """Drop lone opaque pixels and fill lone holes."""
    p = np.pad(a, 1).astype(int)
    near = p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]
    a = a & (near > 0)
    for y, x in zip(*np.where(~a & (near == 4))):
        a[y, x] = True
        c[y, x] = c[y, x - 1]
    return c, a


def finish(c, a, n, outline):
    """One pixel outline in the cloud color. Returns RGBA color and RGBA normal images."""
    c, a = despeckle(c.copy(), a.copy())
    p = np.pad(a, 1)
    ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~a
    out = np.zeros((*a.shape, 4), np.uint8)
    out[a, :3] = c[a]
    out[ring, :3] = rgb(outline)
    out[a | ring, 3] = 255
    nn = n / np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-6)
    nrm = np.zeros((*a.shape, 4), np.uint8)
    nrm[..., :3] = np.clip((nn * 0.5 + 0.5) * 255, 0, 255)
    nrm[ring, :3] = (128, 128, 255)
    nrm[..., 3] = out[..., 3]
    return out, nrm


def ang(deg, r):
    return math.cos(math.radians(deg)) * r, math.sin(math.radians(deg)) * r
