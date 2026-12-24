# Boughs of the Atlas cedar, drawn from above onto a sheet: flat fans of twigs, each twig set with rosettes of short needles.
#   blender -b --factory-startup -P build/blender/cedar.py -- out-folder
# cedar_d.png: colour with cover, cedar_n.png: the way it faces (red, green), how open it lies (blue). four boughs in a row, stem at the left
import bpy, sys, math, random, time
from math import pi, sin, cos
import numpy as np
OUT = sys.argv[sys.argv.index('--') + 1]; T0 = time.time(); random.seed(8); rng = np.random.default_rng(3)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
V, F, C = [], [], []
def quad(p, q, w, up, c):  # a thin blade from p to q
    d = np.subtract(q, p); n = np.cross(d, up); n = n / (np.linalg.norm(n) + 1e-9) * w; k = len(V); V.extend([tuple(p - n), tuple(p + n), tuple(q + n * .35), tuple(q - n * .35)]); F.append((k, k + 1, k + 2, k + 3)); C.append(c)
def rosette(p, r, shade):
    for i in range(17):
        a = rng.uniform(0, 2 * pi); e = rng.uniform(-.1, 1.2); d = np.array([cos(a) * cos(e), sin(a) * cos(e), sin(e)]); g = shade * rng.uniform(.75, 1.25); quad(p, p + d * r * rng.uniform(.7, 1.1), r * .075, (0, 0, 1) if e < .9 else (0, 1, 0), (.085 * g, .125 * g, .070 * g, 1))
def twig(p, a, L, lvl, w):
    n = max(3, int(L / .035)); p = np.array(p, float)
    for i in range(n):
        t = i / n; a += rng.normal(0, .05); q = p + np.array([cos(a), sin(a), rng.normal(-.05, .12)]) * L / n; quad(p, q, w * (1 - .6 * t), (0, 0, 1), (.085, .062, .045, 1))
        if lvl < 2 and i > 0 and (lvl > 0 or i % 1 == 0):
            for s in (-1, 1):
                if rng.random() < .95: twig(q, a + s * rng.uniform(.65, 1.05), L * (.46 if lvl == 0 else .34) * (1 - .62 * t) * rng.uniform(.75, 1.15), lvl + 1, w * .5)
        if lvl > 0: rosette(q + rng.normal(0, .006, 3), .020 * rng.uniform(.7, 1.3), .65 + .6 * t)
        p = q
for k in range(4): twig((.02, .5 + k, 0), 0, .80, 0, .0065)
d = bpy.data.meshes.new('m'); d.from_pydata(V, [], F); col = d.color_attributes.new('c', 'FLOAT_COLOR', 'CORNER'); col.data.foreach_set('color', np.repeat(np.array(C), 4, axis=0).ravel().astype('f')); o = bpy.data.objects.new('o', d); S.collection.objects.link(o)
m = bpy.data.materials.new('m'); m.use_nodes = True; N = m.node_tree.nodes; K = m.node_tree.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); at = N.new('ShaderNodeVertexColor'); at.layer_name = 'c'; K.new(at.outputs[0], em.inputs[0]); K.new(em.outputs[0], out.inputs[0]); d.materials.append(m)
geo = N.new('ShaderNodeNewGeometry'); sp = N.new('ShaderNodeSeparateXYZ'); K.new(geo.outputs['Normal'], sp.inputs[0]); cx = N.new('ShaderNodeCombineXYZ')
for i in (0, 1): a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .5; a.inputs[2].default_value = .5; K.new(sp.outputs[i], a.inputs[0]); K.new(a.outputs[0], cx.inputs[i])
z = N.new('ShaderNodeSeparateXYZ'); K.new(geo.outputs['Position'], z.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -.03; mr.inputs[2].default_value = .03; mr.inputs[3].default_value = .45; K.new(z.outputs[2], mr.inputs[0]); K.new(mr.outputs[0], cx.inputs[2])
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 4; c = bpy.data.objects.new('c', cam); c.location = (.5, 2, 5); S.collection.objects.link(c); S.camera = c
S.render.engine = 'BLENDER_WORKBENCH' if False else 'CYCLES'; S.cycles.device = 'CPU'; S.render.threads_mode = 'FIXED'; S.render.threads = 8; S.cycles.samples = 16; S.cycles.use_denoising = False; S.cycles.max_bounces = 0; S.render.film_transparent = True; S.render.resolution_x = 512; S.render.resolution_y = 2048; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'Standard'
print(len(F), 'blades', round(time.time() - T0, 1), 's', flush=True); S.render.filepath = OUT + '/cedar_d.png'; bpy.ops.render.render(write_still=True)
K.new(cx.outputs[0], em.inputs[0]); S.view_settings.view_transform = 'Raw'; S.render.filepath = OUT + '/cedar_n.png'; bpy.ops.render.render(write_still=True); print('done', round(time.time() - T0, 1), 's', flush=True)
