# Two coats of wood for the houses in the snow, modelled piece by piece and drawn straight from the front: 0 shingles, 1 upright boards. three metres, and they go on without a seam.
#   blender -b --factory-startup -P walls.py -- out-folder [size, 2048]
# wood<k>_d.png: colour with the shade of its own relief, wood<k>_n.png: which way it faces
import bpy, sys, math, time
import numpy as np
from math import pi
A = sys.argv[sys.argv.index('--') + 1:]; OUT = A[0]; SIZE = int(A[1]) if len(A) > 1 else 2048; T0 = time.time(); M = 3.
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def piece(o, x0, x1, z0, z1, y0, y1, col, r, t=.014):  # a slab whose lower edge stands y1 out of the wall and whose upper edge y0. drawn again wherever it runs over the rim
    for dx in (0, -M, M):
        for dz in (0, -M, M):
            if x1 + dx < -.02 or x0 + dx > M + .02 or z1 + dz < -.02 or z0 + dz > M + .02: continue
            k = len(o[0]); tw = r[3] * .004; o[0].extend([(x0 + dx, -y1, z0 + dz + tw), (x1 + dx, -y1, z0 + dz - tw), (x1 + dx, -y0, z1 + dz), (x0 + dx, -y0, z1 + dz), (x0 + dx, -y1 + t, z0 + dz + tw), (x1 + dx, -y1 + t, z0 + dz - tw), (x1 + dx, -y0 + t, z1 + dz), (x0 + dx, -y0 + t, z1 + dz)])
            o[1].extend([(k, k + 1, k + 2, k + 3), (k + 4, k + 5, k + 1, k), (k + 1, k + 5, k + 6, k + 2), (k + 4, k, k + 3, k + 7)]); o[2].extend([col] * 8); g = (r[0] * 40, r[1] * 40, r[2] * 40); o[3].extend([(g[0] + a, g[1], g[2] + b) for a, b in ((0, 0), (x1 - x0, 0), (x1 - x0, z1 - z0), (0, z1 - z0))] * 2)
def shingles(rng):
    o = ([], [], [], []); H = M / 23
    for i in range(23):
        w = []
        while sum(w) < M: w.append(rng.uniform(.07, .19))
        w = np.array(w) * M / sum(w); x = rng.uniform(0, .15)
        for v in w:
            q = rng.random(4); age = rng.random() ** 1.3; c = np.array((.215, .118, .058)) * (1 - age) + np.array((.205, .180, .152)) * age; c = c * rng.uniform(.55, 1.25)
            if q[2] < .08: c = np.array((.34, .185, .085)) * rng.uniform(.8, 1.1)
            z = i * H - rng.uniform(0, .016) - (.02 if q[3] < .04 else 0); piece(o, x + .0022, x + v - .0022, z, z + H * 1.35, .004, .024 + .010 * q[1], (*c, 1), rng.random(4) * 2 - 1); x += v
    return o
def boards(rng):
    o = ([], [], [], []); x = 0; w = []
    while sum(w) < M: w.append(rng.uniform(.13, .21))
    w = np.array(w) * M / sum(w)
    for v in w:
        z = rng.uniform(0, M); cut = [z]
        if rng.random() < .55: cut.append(z + rng.uniform(1.0, 2.0))
        cut.append(z + M); y = rng.uniform(.010, .017)
        for a, b in zip(cut, cut[1:]): q = rng.random(4); c = np.array((.225, .118, .052)) * rng.uniform(.62, 1.22) * (1, rng.uniform(.93, 1.05), rng.uniform(.85, 1.15)); piece(o, x + .0035, x + v - .0035, a + .002, b - .002, y, y + rng.uniform(-.002, .003), (*c, 1), q * 2 - 1)
        x += v
    return o
def material():
    m = bpy.data.materials.new('m'); m.use_nodes = True; N = m.node_tree.nodes; K = m.node_tree.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); K.new(em.outputs[0], out.inputs[0]); a = N.new('ShaderNodeVertexColor'); a.layer_name = 'c'; g = N.new('ShaderNodeAttribute'); g.attribute_name = 'g'
    def noise(sc, detail, rough=.6): mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = sc; K.new(g.outputs[1], mp.inputs[0]); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; K.new(mp.outputs[0], n.inputs[0]); return n.outputs[0]
    def rng(v, a0, a1, b0, b1): r = N.new('ShaderNodeMapRange'); [setattr(r.inputs[i + 1], 'default_value', q) for i, q in enumerate((a0, a1, b0, b1))]; K.new(v, r.inputs[0]); return r.outputs[0]
    def mul(a_, b_): u = N.new('ShaderNodeMath'); u.operation = 'MULTIPLY'; K.new(a_, u.inputs[0]); K.new(b_, u.inputs[1]); return u.outputs[0]
    grain = noise((85, 1, 3.2), 7); wide = noise((9, 1, 1.1), 4); crack = noise((46, 1, 1.4), 3, .4); ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .045; ao.samples = 6
    f = mul(mul(rng(grain, .32, .68, .62, 1.32), rng(wide, .30, .70, .72, 1.25)), mul(rng(crack, .30, .37, .42, 1.), rng(ao.outputs[1], .25, 1., .22, 1.))); sc = N.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; K.new(a.outputs[0], sc.inputs[0]); K.new(f, sc.inputs['Scale'])
    b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .55; b.inputs['Distance'].default_value = .006; K.new(grain, b.inputs['Height']); sp = N.new('ShaderNodeSeparateXYZ'); K.new(b.outputs[0], sp.inputs[0]); cx = N.new('ShaderNodeCombineXYZ')
    for i, (k, s) in enumerate((('X', .5), ('Z', .5), ('Y', -.5))): u = N.new('ShaderNodeMath'); u.operation = 'MULTIPLY_ADD'; u.inputs[1].default_value = s; u.inputs[2].default_value = .5; K.new(sp.outputs[k], u.inputs[0]); K.new(u.outputs[0], cx.inputs[i])
    return m, em, sc, cx
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = M; c = bpy.data.objects.new('c', cam); c.location = (M / 2, -5, M / 2); c.rotation_euler = (pi / 2, 0, 0); S.collection.objects.link(c); S.camera = c
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.render.threads_mode = 'FIXED'; S.render.threads = 8; S.cycles.use_denoising = False; S.cycles.max_bounces = 0; S.render.resolution_x = S.render.resolution_y = SIZE; S.render.image_settings.file_format = 'PNG'
m, em, sc, cx = material(); last = None
for k, f in enumerate((shingles, boards)):
    v, fc, col, g = f(np.random.default_rng(5 + k)); d = bpy.data.meshes.new('d'); d.from_pydata(v, [], fc); a = d.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.array(col, 'f').ravel()); a = d.attributes.new('g', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.array(g, 'f').ravel()); d.materials.append(m); o = bpy.data.objects.new('o', d); S.collection.objects.link(o)
    if last: last.hide_render = True
    last = o
    for data in (0, 1): S.view_settings.view_transform = 'Raw' if data else 'Standard'; S.cycles.samples = 10 if data else 24; m.node_tree.links.new((cx if data else sc).outputs[0], em.inputs[0]); S.render.filepath = f'{OUT}/wood{k}_{"n" if data else "d"}.png'; bpy.ops.render.render(write_still=True)
print('done', round(time.time() - T0, 1), 's', flush=True)
