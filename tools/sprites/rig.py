"""One body for SPIDER and INK: hips, knees, elbows and a head, posed by hand for every drawing.

Offsets are from the point between the feet, up is negative. Feet are (x, y) or (x, y, tilt): a positive tilt points the toe down.
"""
import math

import numpy as np
from px import Px

W, H, FX, FY = 128, 116, 58, 92
KIT_FX, KIT_FY = 38, 64  # where the shared crew kit puts its feet


def turned(cx, cy, deg):
    """Turns points around a spot."""
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return lambda pts: [(cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c) for x, y in pts]


def edits(face, table):
    out = {}
    for name, rows in table.items():
        copy = list(face)
        for i, row in rows.items():
            copy[i] = row
        out[name] = copy
    return out


def behind(done, fx, floor=False):
    """Light and smoke sit behind him and never wear his outline."""
    q = Px(W, H)
    fx(q)
    if floor:
        q.a[FY:] = False
    color, normal = done
    show = (color[..., 3] == 0) & q.a
    color[show, :3], normal[show, :3] = q.c[show], (128, 128, 255)
    color[show, 3] = normal[show, 3] = 255
    return color, normal


def lift(frames, oy=FY - KIT_FY, ox=FX - KIT_FX, crop=62):
    """Moves approved standing drawings from the small canvas to this one."""
    out = []
    for color, normal in frames:
        big = [np.zeros((H, W, 4), np.uint8) for _ in range(2)]
        for to, src in zip(big, (color, normal)):
            to[oy : oy + src.shape[0], ox : ox + min(crop, src.shape[1])] = src[:, :crop]
        out.append((tuple(big), 3))
    return out


class Rig:
    """`torso` is a Px drawn on the crew kit's canvas. `head(p, x, y, face, hair)` draws everything above the collar."""

    def __init__(self, torso, head, sleeve, sleeve_edge, skin, trousers, shoe, out, hip=4, shoulder=(-9, 9), near_arm=None, extra=None):
        self.torso, self.head, self.sleeve, self.sleeve_edge, self.skin = torso, head, sleeve, sleeve_edge, skin
        self.trousers, self.shoe, self.out, self.hip, self.shoulder = trousers, shoe, out, hip, shoulder
        self.near_arm, self.extra = near_arm, extra

    def upper(self, p, dx, dy, lean):
        t = self.torso
        for y in range(t.h - 8):
            cols = np.where(t.a[y])[0]
            if not len(cols):
                continue
            shift = round(dx + lean * max(0, KIT_FY - 13 - y) / 15)
            ty = y - KIT_FY + FY + round(dy)
            for x in cols:
                tx = x - KIT_FX + FX + shift
                if 0 <= ty < H and 0 <= tx < W:
                    p.c[ty, tx], p.a[ty, tx], p.n[ty, tx] = t.c[y, x], True, t.n[y, x]

    def arm(self, p, sh, hand, bend, far):
        mx, my = (sh[0] + hand[0]) / 2, (sh[1] + hand[1]) / 2
        dx, dy = hand[0] - sh[0], hand[1] - sh[1]
        ln = math.hypot(dx, dy) or 1
        el = (mx - dy / ln * bend, my + dx / ln * bend)
        if not far and self.near_arm:
            return self.near_arm(p, sh, el, hand)
        ramp = self.sleeve[:3] if far else self.sleeve
        p.limb(sh, el, 3.4, 3.0, ramp, edge=self.sleeve_edge)
        p.limb(el, hand, 3.0, 2.5, ramp)
        p.ellipse(hand[0], hand[1], 2.8, 2.6, self.skin, edge=self.skin[0])

    def leg(self, p, hip, foot, dark, bend):
        x, y, deg = (*foot, 0)[:3]
        r = self.trousers[:2] if dark else self.trousers
        up = turned(x, y, deg)([(x - 0.5, y - 5)])[0]
        dx, dy = up[0] - hip[0], up[1] - hip[1]
        ln = math.hypot(dx, dy) or 1
        slack = min(bend, max(0.0, 20 - ln) * 0.6 + 1.5)
        knee = ((hip[0] + up[0]) / 2 + dy / ln * slack, (hip[1] + up[1]) / 2 - dx / ln * slack)
        if hip[1] > FY - 9:  # low down, knees go out in front instead of through the floor
            knee = (knee[0] + (2 if dark else -1), min(knee[1], FY - 6))
        p.limb(hip, knee, 4.4, 3.7, r, edge="090c1a")
        p.limb(knee, up, 3.7, 3.0, r)
        self.shoe(p, x, y, deg)

    def pose(self, dy=0, dx=0, lean=0, feet=((-6, 0), (7, 0)), near=(-8, -14), far=(14, -18), face="calm", nod=(0, 0), hair=0, bend=3, near_bend=None,
             near_front=False, kick=None, fx=None, more=None, floor=True):
        """`kick` draws that leg in front of the body: "near" or "far". `more(p)` adds things in front of everything."""
        p = Px(W, H)
        top, hy = dx + lean, FY - 14 + dy
        hand = lambda h: (FX + h[0], FY + h[1])
        legs = {"far": ((FX + dx + self.hip, hy), feet[1], True), "near": ((FX + dx - self.hip, hy), feet[0], False)}
        at = lambda f: (FX + f[0], FY + f[1], *f[2:])
        nb = bend if near_bend is None else near_bend
        if far:
            self.arm(p, (FX + self.shoulder[1] + top, FY - 24 + dy), hand(far), bend, True)
        for name in ("far", "near"):
            if name != kick:
                hip, foot, dark = legs[name]
                self.leg(p, hip, at(foot), dark, 5)
        self.upper(p, dx, dy, lean)
        if kick:
            hip, foot, dark = legs[kick]
            self.leg(p, hip, at(foot), False, 3)
        if near and not near_front:
            self.arm(p, (FX + self.shoulder[0] + top, FY - 24 + dy), hand(near), nb, False)
        self.head(p, round(FX + top + nod[0]), round(FY + dy + nod[1]), face, hair)
        if near and near_front:
            self.arm(p, (FX + self.shoulder[0] + top, FY - 24 + dy), hand(near), nb, False)
        if more:
            more(p)
        done = p.finish(self.out)
        return behind(done, fx, floor) if fx else done
