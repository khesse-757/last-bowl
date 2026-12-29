"""Route A: JARL modelled in code and rendered as flat toon passes. Run through `npm run art`."""
import json
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / "sprites")]

import bpy
import jarl_b as look
import jarl_b_poses as poses
from kit import Model, normal_material, part_material, setup
from mathutils import Matrix, Vector

FAR, LEGS, TORSO, BELT, MANTLE, HAIR, HEAD, HAMMER, NEAR = 20, 40, 60, 80, 100, 120, 140, 160, 180
YAW = Matrix.Rotation(math.radians(32), 4, "Z")
rng = random.Random(7)
# short curls spread evenly over the skull by the golden angle, each a little different
CURLS = []
for i in range(48):
    z = 1 - i / 48 * 1.7
    a, ring = i * 2.39996, math.sqrt(max(0, 1 - z * z))
    CURLS.append((math.cos(a) * ring, math.sin(a) * ring, z, rng.uniform(2.3, 3.4)))


def turned(at, base):
    """A point on the body, which stands at three quarters to the camera."""
    return Vector(base) + (YAW @ Vector(at))


def boot(m, x, z, lift, y, part):
    tilt = Matrix.Rotation(-math.atan2(lift, 9), 4, "Y")
    at = Matrix.Translation((x, y, z))
    m.add("tube", at @ Matrix.Translation((-0.5, 0, 5)), (4.6, 4.4, 7), look.BOOT, part)
    m.add("ball", at @ tilt @ Matrix.Translation((3, 0, 2.6)), (6.2, 4.4, 2.6), look.BOOT, part)
    m.add("cube", at @ tilt @ Matrix.Translation((2, 0, 0.6)), (13.4, 8.6, 1.2), ["24100a"], part)
    m.add("tube", at @ Matrix.Translation((-0.5, 0, 8.4)), (6, 6.4, 2.2), look.FUR[1:], part)


def hammer(m, grip, deg, reach, y):
    d = Vector((math.cos(math.radians(deg)), 0, -math.sin(math.radians(deg))))
    side = Vector((-d.z, 0, d.x))
    g = Vector((grip[0], y, grip[1]))
    head = g + d * reach
    m.along("tube", g - d * 8, head, 1.7, 1.7, look.WOOD, HAMMER)
    turn = side.to_track_quat("Z", "Y").to_matrix().to_4x4() @ Matrix.Rotation(math.radians(20), 4, "Z")
    at = Matrix.Translation(head) @ turn
    m.add("tube", at, (6.6, 6.6, 18), look.STEEL, HAMMER)
    for s in (-1, 1):
        m.add("tube", at @ Matrix.Translation((0, 0, s * 8.6)), (7.4, 7.4, 3), look.GOLD, HAMMER)


def arm(m, sh, hand, part, ramp, drop):
    sh, hand = Vector(sh), Vector(hand)
    el = (sh + hand) / 2 + Vector((-2 if part == NEAR else 2, -2, -drop))
    m.limb(sh, el, 5.2, ramp, part)
    m.limb(el, hand + (el - hand).normalized() * 4, 4.4, ramp, part)
    if part == NEAR:
        off = Vector((-1.5, -4.6, 1.5))
        m.along("tube", sh + off, el + off, 0.8, 0.8, look.STRIPE[1:], part)
    m.ball(hand + Vector((0, -1.5, 0)), (4.3, 4.3, 4), look.SKIN, part + 1)


def build(m, dy=0.0, dx=0.0, lean=0.0, belly=0.0, face="smile", hair=0.0, sag=0.0, feet=((-8, 0, 0), (8, 0, 0)), ham=(-14, -23, -112), far=(16, -17),
          near=None, nod=(0, 0), front=False, two_hands=False, reach=24, fx=None):
    hip = Vector((dx, 0, 14 - dy))
    chest = hip + Vector((lean, 0, 15))
    (ax, ay, al), (bx, by, bl) = feet
    for x, y, lift, depth, side, part in ((ax, ay, al, -4, -6, LEGS + 2), (bx, by, bl, 4, 6, LEGS)):
        foot = Vector((x, depth, -y))
        h = hip + Vector((side, depth, -2))
        knee = (h + foot) / 2 + Vector((2, 0, 3))
        m.limb(h, knee, 5.6, look.PANTS, part)
        m.limb(knee, foot + Vector((-0.5, 0, 7)), 4.6, look.PANTS, part)
        boot(m, x, -y, lift, depth, part)
    mid = (hip + chest) / 2
    m.ball(mid + Vector((0, 0, 0.5)), (15 + belly, 12 + belly, 12), look.JACKET, TORSO)
    m.ball(chest + Vector((0, 0, -2)), (14.5, 10.5, 7), look.JACKET, TORSO)
    m.ball(mid + Vector((0.5, -0.3, 0.5)), (1.3, 14.4 + belly, 12.2), look.STRIPE[1:], TORSO, YAW)
    m.add("tube", Matrix.Translation(hip + Vector((0, 0, -1))), (14.2, 11.6, 4), ["1a0f14", "3a2320", "5a3a30"], BELT)
    m.add("cube", Matrix.Translation(turned((0, -12, -1), hip)) @ YAW, (7, 2, 6.4), look.GOLD[1:], BELT + 1)
    m.add("cube", Matrix.Translation(turned((0, -12.8, -1), hip)) @ YAW, (3.6, 2, 3), look.GOLD[:1], BELT + 1)
    # fur mantle: a flat ring of tufts over both shoulders
    m.ball(chest + Vector((0, 0, 1)), (18, 12, 5.6), look.FUR, MANTLE)
    for i in range(22):
        a = i / 22 * math.tau
        top = chest + Vector((math.cos(a) * 16.5, math.sin(a) * 11, 0.5))
        tip = top + Vector((math.cos(a) * 2.6, math.sin(a) * 2.6, -6 - sag - i % 3))
        m.along("cone", top, tip, 3.4, 3.4, look.FUR[i % 2 : i % 2 + 3], MANTLE)
    # head: simple skull and jaw under a hand drawn face, real curls on top
    head = Vector((round(dx + 3 + lean * 1.3 + nod[0]), -5, round(43 - dy - nod[1])))
    m.ball(head + Vector((0, 0, -8)), (7.6, 7, 8.5), look.SKIN, HEAD)
    m.ball(head + Vector((-1, 2, -2)), (9, 8, 7.5), look.TONES[0], HAIR)
    for i, (x, y, z, r) in enumerate(CURLS):
        on_face = y < 0.45 and z < (0.22 if x > -0.72 else -0.35)
        if on_face or z < -0.45:
            continue
        tone = 2 if x * 0.7 - z * 0.5 < -0.55 else 1 if x < 0.45 else 0
        at = head + Vector((-1 + x * 10, 1 + y * 8, -1.6 + z * 8 - hair * 0.4 * max(z, 0)))
        m.ball(at, (r, r, r), look.TONES[tone], HAIR + 1 + i % 18)
    grip = Vector((ham[0], 0, -ham[1]))
    arm_y = -13 if front else -9
    hammer(m, (grip.x, grip.z), ham[2], reach, -12 if front else 6)
    a = math.radians(ham[2])
    if two_hands:
        arm(m, chest + Vector((12, 2, -2)), (grip.x + math.cos(a) * 7, -13, grip.z - math.sin(a) * 7), FAR, look.JACKET[:3], 3)
    elif far:
        arm(m, chest + Vector((14, 4, -2)), (far[0], -1, -far[1]), FAR, look.JACKET[:3], 1)
    arm(m, chest + Vector((-14, -5, -2)), (grip.x, arm_y - 1, grip.z), NEAR, look.JACKET, 3)
    return {"face": face, "at": [head.x, -head.z]}


def main():
    out = Path(sys.argv[sys.argv.index("--") + 1])
    only = sys.argv[sys.argv.index("--") + 2 :]
    out.mkdir(parents=True, exist_ok=True)
    sc = setup(poses.W, poses.H, poses.FX, poses.FY)
    override = {"normal": normal_material(), "part": part_material()}
    layer, meta = bpy.context.view_layer, {}
    for name in ("idle", "run", "swing"):
        if only and name not in only:
            continue
        for i, (pose, hold) in enumerate(getattr(poses, name)(lambda **k: k)):
            model = Model()
            info = build(model, **pose)
            for kind in ("color", "normal", "part"):
                layer.material_override = override.get(kind)
                sc.view_settings.view_transform = "Standard" if kind == "color" else "Raw"
                sc.render.filepath = str(out / f"{name}_{i}_{kind}.png")
                bpy.ops.render.render(write_still=True)
            model.clear()
            meta[f"{name}_{i}"] = {**info, "hold": hold}
    (out / f"meta-{'-'.join(only) or 'all'}.json").write_text(json.dumps(meta))


main()
