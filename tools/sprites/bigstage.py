"""Lets the same poses be drawn on a bigger canvas, for signatures. Also lifting and quarter turns, which stay on the pixel grid."""
from contextlib import contextmanager

import numpy as np

W, H, FX, FY = 208, 176, 96, 150


@contextmanager
def big(*modules):
    """The pose functions read their canvas from their own module, so that is where it is swapped."""
    old = [(m, {k: getattr(m, k) for k in ("W", "H", "FX", "FY")}) for m in modules]
    for m in modules:
        m.W, m.H, m.FX, m.FY = W, H, FX, FY
    try:
        yield
    finally:
        for m, v in old:
            for k, x in v.items():
                setattr(m, k, x)


def shift(done, dx=0, dy=0):
    out = []
    for img in done:
        new = np.zeros_like(img)
        h, w = img.shape[:2]
        ys, xs = np.where(img[..., 3] > 0)
        ok = (ys + dy >= 0) & (ys + dy < h) & (xs + dx >= 0) & (xs + dx < w)
        new[ys[ok] + dy, xs[ok] + dx] = img[ys[ok], xs[ok]]
        out.append(new)
    return tuple(out)


def quarter(done, times, cx=FX, cy=FY - 22):
    """Turns a drawing around his belly in quarter turns, backwards. Normals are turned with it."""
    color, normal = done
    ys, xs = np.where(color[..., 3] > 0)
    dx, dy = xs - cx, ys - cy
    nx, ny = normal[ys, xs, 0].astype(int), normal[ys, xs, 1].astype(int)
    for _ in range(times % 4):
        dx, dy = dy, -dx
        nx, ny = ny, 255 - nx
    out = [np.zeros_like(color), np.zeros_like(normal)]
    y2, x2 = dy + cy, dx + cx
    ok = (y2 >= 0) & (y2 < color.shape[0]) & (x2 >= 0) & (x2 < color.shape[1])
    out[0][y2[ok], x2[ok]] = color[ys[ok], xs[ok]]
    out[1][y2[ok], x2[ok]] = np.stack([nx, ny, normal[ys, xs, 2], normal[ys, xs, 3]], 1)[ok].astype(np.uint8)
    return tuple(out)


def check(clip, steps):
    """Holds are two sim steps each. They have to add up, or the drawing and the hit drift apart."""
    total = sum(h for _, h in clip) * 2
    assert total == steps, f"{total} steps drawn, {steps} wanted"
    return clip
