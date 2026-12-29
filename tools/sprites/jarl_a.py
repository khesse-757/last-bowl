"""Route A, second half: turn the 4x Blender passes into real pixels. No averaging of color, ever."""
import json
from pathlib import Path

import jarl_b as look
import jarl_b_poses as poses
import numpy as np
from jarl_face import PAL, draw_face
from PIL import Image
from px import Px, rgb

K = 4
RAMPS = [look.JACKET, look.STRIPE, look.PANTS, look.BOOT, look.FUR, *look.TONES, look.SKIN, look.STEEL, look.GOLD, look.WOOD,
         ["1a0f14", "3a2320", "5a3a30", "24100a"]]
COLORS = np.array(sorted({rgb(c) for r in RAMPS for c in r}), int)


def load(path):
    return np.asarray(Image.open(path).convert("RGBA")).astype(int)


def blocks(a):
    h, w = a.shape[0] // K, a.shape[1] // K
    return a.reshape(h, K, w, K, -1).transpose(0, 2, 1, 3, 4).reshape(h, w, K * K, -1)


def majority(ids, count):
    votes = np.stack([(ids == i).sum(2) for i in range(count)], 2)
    return votes.argmax(2)


def frame(src, key, info, fx):
    color, normal, part = (blocks(load(src / f"{key}_{k}.png")) for k in ("color", "normal", "part"))
    solid = (color[..., 3] > 127).sum(2) >= K * K // 2
    # snap every sample to the palette first, then let the block vote
    d = np.abs(color[:, :, :, None, :3] - COLORS[None, None, None]).sum(-1)
    ids = d.argmin(-1)
    ids[color[..., 3] <= 127] = -1
    p = Px(solid.shape[1], solid.shape[0])
    p.c[:] = COLORS[majority(ids, len(COLORS))]
    p.a[:] = solid
    p.n[:] = normal[..., :3].mean(2) / 127.5 - 1
    owner = np.where(solid, np.sort(part[..., 0], 2)[..., K * K // 2], 0).astype(int)
    lines(p, owner)
    face = Px(p.w, p.h)
    x, y = info["at"]
    draw_face(face, poses.FX + x - 9, poses.FY + y, info["face"])
    group = owner // 20
    curls_in_front = (group == 6) & (face.yy < poses.FY + y + 1)
    show = face.a & ~np.isin(group, (8, 9)) & ~curls_in_front
    p.c[show], p.n[show] = face.c[show], face.n[show]
    p.a |= show
    done = p.finish(poses.OUT)
    return poses.with_fx(done, fx) if fx else done


def lines(p, owner):
    """Dark line on the lower part wherever two parts meet, so shapes stay readable."""
    o = np.pad(owner // 20, 1)
    me = o[1:-1, 1:-1]
    over = np.zeros_like(p.a)
    for n in (o[:-2, 1:-1], o[2:, 1:-1], o[1:-1, :-2], o[1:-1, 2:]):
        over |= (n > me) & (me > 0)
    # each curl keeps its own number, so a soft line falls between curls
    raw = np.pad(owner, 1)
    hair = me == 6
    for n in (raw[:-2, 1:-1], raw[2:, 1:-1], raw[1:-1, :-2], raw[1:-1, 2:]):
        gap = hair & (n // 20 == 6) & (n > owner)
        lit = p.c.sum(2) > 560
        p.c[gap & lit], p.c[gap & ~lit] = rgb(look.TONES[1][1]), rgb(look.TONES[0][0])
    p.c[over] = (p.c[over] * np.array([0.42, 0.38, 0.5])).astype(np.uint8)


def frames(src, name):
    src = Path(src)
    meta = json.loads((src / f"meta-{name}.json").read_text())
    todo = getattr(poses, name)(lambda **k: k)
    return [(frame(src, f"{name}_{i}", meta[f"{name}_{i}"], pose.get("fx")), hold) for i, (pose, hold) in enumerate(todo)]


__all__ = ["frames", "PAL"]
