"""Body parts shared by the three smaller heroes. Same kit and light as JARL, 48 pixels tall."""
from px import Px

W, H, FX, FY = 80, 72, 38, 64
JEANS = ["12182f", "1e2947", "31406a"]


def arm(p, sh, el, hand, r, ramp, skin, edge, fist=2.9):
    p.limb(sh, el, r, r - 0.5, ramp, edge=edge)
    p.limb(el, hand, r - 0.5, r - 0.9, ramp)
    p.ellipse(hand[0], hand[1], fist, fist, skin, edge=skin[0])


def legs(p, feet, dy, ramp, shoe):
    for (x, y), side, r in zip(feet[::-1], (4, -4), (ramp[:2], ramp)):
        hip, foot = (FX + side, FY - 14 + dy), (FX + x, FY + y - 5)
        knee = ((hip[0] + foot[0]) / 2 + 1.2, (hip[1] + foot[1]) / 2)
        p.limb(hip, knee, 4.4, 3.7, r, edge="090c1a")
        p.limb(knee, foot, 3.7, 3.1, r)
        shoe(p, FX + x, FY + y)


def torso(p, dy, half, ramp, edge, top=-28, hem=-13, waist=0.86):
    y0, y1 = FY + top + dy, FY + hem + dy
    m = p.mask_poly([(FX - half + 1.5, y0), (FX + half - 1.5, y0), (FX + half, y0 + 3), (FX + half * waist, y1), (FX - half * waist, y1), (FX - half, y0 + 3)])
    q = Px(p.w, p.h)
    q.ellipse(FX + 0.5, (y0 + y1) / 2, half * 1.35, (y1 - y0) * 0.95, ["000000"])
    p.put(m, q.n, ramp, edge=edge)
    return m
