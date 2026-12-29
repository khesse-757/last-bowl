"""Toon building blocks for Blender. One unit is one finished pixel."""
import math

import bpy
from mathutils import Matrix, Vector

LIGHT = Vector((-0.42, -0.66, 0.62)).normalized()


def lin(h):
    out = []
    for i in (0, 2, 4):
        v = int(h[i : i + 2], 16) / 255
        out.append(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
    return (*out, 1)


def emission(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out, em = nt.nodes.new("ShaderNodeOutputMaterial"), nt.nodes.new("ShaderNodeEmission")
    nt.links.new(em.outputs[0], out.inputs[0])
    return m, nt, em


def toon(ramp, cache={}):
    """Flat color steps from the surface direction only. No soft light, no gradients."""
    key = tuple(ramp)
    if key in cache:
        return cache[key]
    m, nt, em = emission("toon")
    geo, dot, cr = (nt.nodes.new(n) for n in ("ShaderNodeNewGeometry", "ShaderNodeVectorMath", "ShaderNodeValToRGB"))
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = LIGHT
    nt.links.new(geo.outputs["Normal"], dot.inputs[0])
    nt.links.new(dot.outputs["Value"], cr.inputs[0])
    nt.links.new(cr.outputs[0], em.inputs[0])
    cr.color_ramp.interpolation = "CONSTANT"
    el = cr.color_ramp.elements
    el[0].color, el[0].position = lin(ramp[0]), 0
    if len(ramp) == 1:
        el[1].color = lin(ramp[0])
    for i, h in enumerate(ramp[1:], 1):
        e = el[1] if i == 1 else el.new(0.5)
        e.position, e.color = 0.12 + 0.72 * i / len(ramp), lin(h)
    cache[key] = m
    return m


def normal_material():
    """World direction as color: right, down, toward the viewer."""
    m, nt, em = emission("normals")
    geo, sep, comb = (nt.nodes.new(n) for n in ("ShaderNodeNewGeometry", "ShaderNodeSeparateXYZ", "ShaderNodeCombineXYZ"))
    nt.links.new(geo.outputs["Normal"], sep.inputs[0])
    for src, dst, k in (("X", 0, 0.5), ("Z", 1, -0.5), ("Y", 2, -0.5)):
        mad = nt.nodes.new("ShaderNodeMath")
        mad.operation = "MULTIPLY_ADD"
        mad.inputs[1].default_value, mad.inputs[2].default_value = k, 0.5
        nt.links.new(sep.outputs[src], mad.inputs[0])
        nt.links.new(mad.outputs[0], comb.inputs[dst])
    nt.links.new(comb.outputs[0], em.inputs[0])
    return m


def part_material():
    m, nt, em = emission("parts")
    info = nt.nodes.new("ShaderNodeObjectInfo")
    nt.links.new(info.outputs["Color"], em.inputs[0])
    return m


class Model:
    """Collects meshes for one drawing. `part` is the priority used for the lines between shapes."""

    meshes = {}

    def __init__(self):
        self.objs = []

    def mesh(self, kind):
        if kind not in self.meshes:
            ops = bpy.ops.mesh
            if kind == "ball":
                ops.primitive_uv_sphere_add(segments=24, ring_count=14, radius=1)
            elif kind == "lump":
                ops.primitive_ico_sphere_add(subdivisions=2, radius=1)
            elif kind == "tube":
                ops.primitive_cylinder_add(vertices=20, radius=1, depth=1)
            elif kind == "cone":
                ops.primitive_cone_add(vertices=6, radius1=1, radius2=0, depth=1)
            else:
                ops.primitive_cube_add(size=1)
            o = bpy.context.object
            if kind in ("ball", "tube"):
                for f in o.data.polygons:
                    f.use_smooth = kind == "ball" or abs(f.normal.z) < 0.5
            self.meshes[kind] = o.data
            bpy.data.objects.remove(o)
        return self.meshes[kind]

    def add(self, kind, matrix, scale, ramp, part):
        me = self.mesh(kind).copy()
        me.materials.clear()
        me.materials.append(toon(ramp))
        o = bpy.data.objects.new(kind, me)
        o.matrix_world = matrix @ Matrix.Diagonal((*scale, 1))
        o.color = (part / 255, 0, 0, 1)
        bpy.context.collection.objects.link(o)
        self.objs.append(o)
        return o

    def ball(self, at, scale, ramp, part, turn=None, kind="ball"):
        self.add(kind, Matrix.Translation(at) @ (turn or Matrix()), scale, ramp, part)

    def along(self, kind, a, b, r1, r2, ramp, part):
        a, b = Vector(a), Vector(b)
        d = b - a
        rot = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
        self.add(kind, Matrix.Translation((a + b) / 2) @ rot, (r1, r2, d.length), ramp, part)

    def limb(self, a, b, r, ramp, part):
        self.along("tube", a, b, r, r, ramp, part)
        self.ball(a, (r, r, r), ramp, part)
        self.ball(b, (r, r, r), ramp, part)

    def clear(self):
        for o in self.objs:
            me = o.data
            bpy.data.objects.remove(o)
            bpy.data.meshes.remove(me)


def setup(w, h, foot_x, foot_y, scale=4):
    """Camera faces the lane. x is right, z is up, his feet stand at the origin."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    names = [e.identifier for e in sc.render.bl_rna.properties["engine"].enum_items]
    sc.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in names else "BLENDER_EEVEE_NEXT"
    sc.eevee.taa_render_samples = 1
    sc.render.filter_size = 0.0
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = w * scale, h * scale
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type, cam.data.ortho_scale = "ORTHO", max(w, h)
    cam.data.clip_end = 1000
    cam.location = (w / 2 - foot_x, -300, foot_y - h / 2)
    cam.rotation_euler = (math.pi / 2, 0, 0)
    bpy.context.collection.objects.link(cam)
    sc.camera = cam
    return sc
