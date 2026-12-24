# Leaves of the two palms that line the streets of Agadir, drawn from above onto a sheet: the feathered frond of the Canary date palm and the fan of the Washingtonia, each fresh and dry.
#   blender -b --factory-startup -P build/blender/palms.py -- out-folder
# leaf_d.png: colour with cover, leaf_n.png: the way it faces (red, green), how open it lies (blue). four leaves over each other, stalk at the left: fan dry, frond dry, fan, frond (from the bottom up)
import bpy, sys, math, time
from math import pi, sin, cos
import numpy as np
OUT = sys.argv[sys.argv.index('--') + 1]; T0 = time.time(); rng = np.random.default_rng(5)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
V, F, C = [], [], []
def blade(pts, w, c, tip=.12, roll=0.):  # a long leaflet through some points, folded a little along its middle
    k = len(V); n = len(pts)
    for i, p in enumerate(pts):
        d = np.subtract(pts[min(i + 1, n - 1)], pts[max(i - 1, 0)]); s = np.array([-d[1], d[0], 0.]); s /= np.linalg.norm(s) + 1e-9; t = i / (n - 1); r = w * (min(1, .45 + 2.2 * t) if t < .25 else 1) * (1 - (1 - tip) * max(0, (t - .35) / .65) ** 1.4)
        V.extend([tuple(np.array(p) - s * r + np.array([0, 0, r * (.35 + roll)])), tuple(p), tuple(np.array(p) + s * r + np.array([0, 0, r * (.35 - roll)]))])
    for i in range(n - 1):
        a = k + i * 3
        for j in (0, 1): F.append((a + j, a + j + 1, a + j + 4, a + j + 3)); C.append(tuple(np.array(c) * (.86 if j else 1.08) * (1 - .22 * i / n)) + (1,))
def frond(y0, dry):
    rib = lambda t: np.array([.02 + .80 * t, y0 + .5 + .012 * sin(5 * t), .02])
    blade([rib(t) for t in np.linspace(0, 1, 14)], .0075, (.30, .22, .11) if dry else (.17, .20, .075), .25)
    N = 92
    for i in range(N):
        t = .10 + .90 * i / N
        for s in (-1, 1):
            if dry and rng.random() < .16: continue
            L = .40 * (sin(pi * min(1, .20 + t * .74)) ** .75) * rng.uniform(.86, 1.08) * (.80 if dry else 1); a = (1.12 - .80 * t * t - .1 * t) + rng.normal(0, .05 if not dry else .16); b = rib(t); g = rng.uniform(.74, 1.22)
            pts = [b + np.array([cos(a) * L * q + .05 * L * q * q, s * sin(a) * L * q - (0 if not dry else s * .16 * L * q * q), .012 + .05 * q - .09 * q * q + rng.normal(0, .003)]) for q in np.linspace(0, 1, 5)]
            c = np.array((.235, .165, .085) if dry else ((.078, .118, .046) if rng.random() < .8 else (.115, .140, .055))) * g; blade(pts, .0052 * (1.15 if not dry else .8), c, .10, rng.uniform(-.5, .5))
def fan(y0, dry):
    o = np.array([.36, y0 + .5, .02]); blade([np.array([.015, y0 + .5, .02]), np.array([.18, y0 + .503, .025]), o], .0095, (.27, .17, .08) if dry else (.20, .20, .070), .8)
    N = 46
    for i in range(N):
        u = (i + .5) / N * 2 - 1; a = u * 2.42; L = (.60 - .20 * abs(u) ** 2.2) * rng.uniform(.93, 1.05) * (.84 if dry else 1); L = min(L, .47 / max(abs(sin(a)), .1), (.60 if cos(a) > 0 else .30) / max(abs(cos(a)), .1)); g = rng.uniform(.78, 1.2); dp = rng.uniform(.03, .16) * (2.2 if dry else 1); k = 1 if a > 0 else -1
        pts = []
        for q in np.linspace(0, 1, 7): bend = dp * max(0, q - .55) ** 2 * 3; pts.append(o + np.array([cos(a + k * bend * .8) * L * q, sin(a + k * bend * .8) * L * q, .01 * (i % 2) + .05 * q - .14 * max(0, q - .5) ** 2 * 4 * .5]))
        c = np.array((.250, .175, .095) if dry else (.088, .128, .044)) * g; blade(pts, .0205 * (.62 if dry else 1), c, .05, rng.uniform(-.4, .4))
fan(0, True); frond(1, True); fan(2, False); frond(3, False)
d = bpy.data.meshes.new('m'); d.from_pydata(V, [], F); col = d.color_attributes.new('c', 'FLOAT_COLOR', 'CORNER'); col.data.foreach_set('color', np.repeat(np.array(C), 4, axis=0).ravel().astype('f')); o = bpy.data.objects.new('o', d); S.collection.objects.link(o)
m = bpy.data.materials.new('m'); m.use_nodes = True; N = m.node_tree.nodes; K = m.node_tree.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); at = N.new('ShaderNodeVertexColor'); at.layer_name = 'c'; K.new(at.outputs[0], em.inputs[0]); K.new(em.outputs[0], out.inputs[0]); d.materials.append(m)
geo = N.new('ShaderNodeNewGeometry'); sp = N.new('ShaderNodeSeparateXYZ'); K.new(geo.outputs['Normal'], sp.inputs[0]); cx = N.new('ShaderNodeCombineXYZ')
for i in (0, 1): a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .5; a.inputs[2].default_value = .5; K.new(sp.outputs[i], a.inputs[0]); K.new(a.outputs[0], cx.inputs[i])
z = N.new('ShaderNodeSeparateXYZ'); K.new(geo.outputs['Position'], z.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -.02; mr.inputs[2].default_value = .07; mr.inputs[3].default_value = .50; K.new(z.outputs[2], mr.inputs[0]); K.new(mr.outputs[0], cx.inputs[2])
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 4; c = bpy.data.objects.new('c', cam); c.location = (.5, 2, 5); S.collection.objects.link(c); S.camera = c
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.render.threads_mode = 'FIXED'; S.render.threads = 6; S.cycles.samples = 24; S.cycles.use_denoising = False; S.cycles.max_bounces = 0; S.render.film_transparent = True; S.render.resolution_x = 512; S.render.resolution_y = 2048; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'Standard'
S.render.filepath = OUT + '/cedar_d.png'; bpy.ops.render.render(write_still=True)
K.new(cx.outputs[0], em.inputs[0]); S.view_settings.view_transform = 'Raw'; S.render.filepath = OUT + '/cedar_n.png'; bpy.ops.render.render(write_still=True); print('done', len(F), 'faces', round(time.time() - T0, 1), 's', flush=True)
