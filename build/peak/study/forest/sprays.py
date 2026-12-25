# Boughs of the alpine spruce with snow on them, drawn from above onto the left quarter of a sheet, four cells below each other, stem at the left.
#   blender -b --factory-startup -P sprays.py -- out-folder [size of a cell, 512]
# spray_d.png: colour with cover (snow is painted in: linear above .45, needles never above .14, so a shader can tell them). spray_n.png: red, green the way it faces, blue how open it lies
# cells from the top: 0 a broad bough under deep snow, 1 a narrower one with snow in clumps, 2 nearly bare, 3 upper half: twigs hanging under a bough, lower half: the leader with its short whorls
# shoots, needles, fan, hang and the cushions of snow after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission
import bpy, sys, math, time
import numpy as np
A = sys.argv[sys.argv.index('--') + 1:]; OUT = A[0]; PX = int(A[1]) if len(A) > 1 else 512; T0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
NEEDLE = np.array((.050, .066, .028)); NEW = np.array((.090, .112, .042)); DRY = np.array((.105, .070, .030)); TWIG = np.array((.085, .056, .036)); SNOW = np.array((.80, .84, .90))
V, F, C = [], [], []; count = [0]
def quads(v, c):  # v: n x 4 x 3
    n = len(v); V.append(v.reshape(-1, 3)); F.append(np.arange(n * 4).reshape(-1, 4) + count[0]); C.append(np.repeat(c, 4, axis=0)); count[0] += n * 4
nz = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def resample(p, step):
    s = np.concatenate(([0.], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1)))); at = np.arange(0, s[-1], step); f = lambda a: np.stack([np.interp(a, s, p[:, i]) for i in range(3)], 1); q = f(at); return q, nz(f(at + step) - q + 1e-9), at / max(s[-1], 1e-9)
def tube(p, r0, r1, col=TWIG):  # two blades across each other are enough for a twig
    r = np.linspace(r0, r1, len(p))[:, None]; t = nz(np.gradient(p, axis=0)); a = nz(np.cross(t, (0, 0, 1.)) + (1e-6, 0, 0)); b = np.cross(a, t)
    for d in (a, b): q0, q1 = p - d * r, p + d * r; quads(np.stack([q0[:-1], q1[:-1], q1[1:], q0[1:]], 1), np.broadcast_to(col, (len(p) - 1, 3)))
def needles(rng, p, per, ln, w, col, lift=(40, 70)):
    q, t, along = resample(p, 1 / per); n = len(q)
    if not n: return
    a = nz(np.cross(t, (0, 0, 1.)) + (1e-6, 0, 0)); u = np.cross(a, t); th = rng.uniform(-.35 * math.pi, 1.35 * math.pi, n); th = np.where(rng.random(n) < .6, rng.choice((0., math.pi), n) + rng.normal(0, .35, n), th)
    r = a * np.cos(th)[:, None] + u * np.sin(th)[:, None]; e = np.radians(rng.uniform(*lift, n))[:, None]; d = nz(t * np.cos(e) + r * np.sin(e)); L = (rng.uniform(.75, 1.15, n) * np.where(along > .9, .8, 1) * ln)[:, None]
    s = nz(np.cross(d, (0, 0, 1.)) + (1e-6, 0, 0)) * w; k = rng.uniform(.7, 1.3, n)[:, None]; c = col * k; c = np.where((rng.random(n) < .02)[:, None], DRY, c); c = np.where(((along > .82) & (rng.random(n) < .6))[:, None], NEW * k, c)
    quads(np.stack([q - s, q + s, q + d * L + s * .3, q + d * L - s * .3], 1), c)
def curve(start, head, length, bend, droop, rng, n=14, wob=.012):  # along x at head 0, turning to +y
    s = np.linspace(0, 1, n); a = head + bend * s + rng.normal(0, wob * 4, n).cumsum() / math.sqrt(n); st = length / (n - 1); xy = np.cumsum(np.stack([np.cos(a), np.sin(a)], 1) * st, 0); xy = np.vstack([(0, 0), xy[:-1]]); return np.column_stack([xy, -droop * length * s ** 1.6 + .35 * droop * length * s ** 4]) + start
def shoot(rng, p, r, per, ln=.024, w=.0019, col=NEEDLE, lift=(40, 70)): tube(p, r, r * .35); needles(rng, p, per, ln, w, col, lift)
def fan(rng, at, size, step, sweep, gap=.12, reach=.47):  # a whole bough from above
    w, h = size; P = []; ax = curve(at, rng.normal(0, .03), h * .93, rng.normal(0, .12), .03, rng, 40, .006); shoot(rng, ax, .014, 620); P.append((0, ax)); y, sd = .10, 1
    while y < h * .9:
        sd = -sd; t = y / h; y += step * rng.uniform(.5, 1.5) * .5; r = w * reach * min(1, .45 + 1.6 * t) * (1 - t) ** .55 * rng.uniform(.55, 1.1) + .06; sec = curve(ax[min(int(t * 40), 39)], sd * math.radians(rng.uniform(*sweep) - 14 * t), r, -sd * rng.uniform(.1, .6), .08, rng, 16); shoot(rng, sec, .005, 560, col=NEEDLE * rng.uniform(.75, 1.25)); P.append((1, sec)); fl = 1
        for i in range(1, 14):
            fl = -fl
            if rng.random() < gap: continue
            d = sec[i + 1] - sec[i]; hd = math.atan2(d[1], d[0]) + fl * math.radians(rng.uniform(32, 60)); ter = curve(sec[i], hd, (.05 + r * .17 * (1 - i / 17)) * rng.uniform(.6, 1.3), -fl * rng.uniform(0, .4), rng.uniform(.05, .3), rng, 6); shoot(rng, ter, .003, 480, col=NEEDLE * rng.uniform(.75, 1.25)); P.append((2, ter))
    return P
def hang(rng, at, w, h, gap):  # from the side: the bough along x at the top, twigs hanging from it toward -y
    xs = np.linspace(0, w, 24); ax = np.column_stack([xs, rng.normal(0, .004, 24) - .03 * h * np.sin(np.linspace(0, math.pi, 24)), np.zeros(24)]) + at; shoot(rng, ax, .009, 620); x = .03
    while x < w * .95:
        x += gap * rng.uniform(.4, 1.6); env = math.sin(math.pi * min(.96, max(.10, x / w))) ** .5; L = h * rng.uniform(.25, .95) * env; sec = curve(np.array((at[0] + x, at[1], rng.uniform(-.05, .05))), -math.pi / 2 + rng.normal(0, .22) + .18, L, rng.normal(.1, .25), .02, rng, 16, .014); shoot(rng, sec, .004, 560, col=NEEDLE * rng.uniform(.75, 1.2)); sd = 1
        for i in range(2, 14):
            sd = -sd
            if rng.random() < .3: continue
            d = sec[i + 1] - sec[i]; ter = curve(sec[i], math.atan2(d[1], d[0]) + sd * math.radians(rng.uniform(25, 55)), L * rng.uniform(.1, .3) * (1 - i / 18), sd * rng.uniform(-.2, .5), .05, rng, 6); shoot(rng, ter, .002, 480)
def leader(rng, at, h, w):
    P = []; ax = curve(at, 0, h * .96, rng.normal(0, .05), 0, rng, 20, .004); shoot(rng, ax, .012, 700); P.append((0, ax))
    for k in range(30):
        t = (k + rng.random()) / 31; sd = 1 if k % 2 else -1; L = w * .46 * (1 - t) ** 1.1 * rng.uniform(.6, 1.1) + .03; sec = curve(ax[int(t * 18)] + (0, 0, rng.uniform(-.04, .04)), sd * math.radians(rng.uniform(60, 104)), L, -sd * rng.uniform(.3, .9), .05, rng, 10); shoot(rng, sec, .004, 620); P.append((1, sec)); fl = 1
        for i in range(1, 8):
            fl = -fl; d = sec[i + 1] - sec[i]; ter = curve(sec[i], math.atan2(d[1], d[0]) + fl * math.radians(rng.uniform(35, 60)), L * .30 * (1 - i / 10), 0, .1, rng, 5); shoot(rng, ter, .002, 480); P.append((2, ter))
    return P
balls = []
def snow(rng, P, share, big):  # cushions along the axis, tongues out along the side shoots
    for order, p in P:
        q, _, al = resample(p, .012); reach, rad = ((.90, .060), (.78, .034), (.55, .019))[order]; keep = (al < reach) & (q[:, 0] > .055) & (rng.random(len(q)) < (.98, .85, .35)[order])
        # it lies in clumps with gaps, not everywhere
        ph = rng.uniform(0, 6.3, 3); wave = .5 + .28 * np.sin(q[:, 0] * 13 + ph[0]) + .22 * np.sin(q[:, 1] * 17 + q[:, 0] * 7 + ph[1]) + .18 * np.sin(q[:, 0] * 31 + q[:, 1] * 23 + ph[2]); keep &= wave < share
        for c, a in zip(q[keep], al[keep]): r = rad * big * (1 - .5 * a) * rng.uniform(.65, 1.3); balls.append((*(c + (0, 0, r * .4 + .016)), r))
rng = np.random.default_rng(11)
# one cell is one unit; what lies in it is as large as told here, in metres a bough of 1.3
cells = []
snow(rng, fan(rng, (.006, 3.5, 0), (.92, .975), .062, (50, 72), reach=.74), .70, .86)
snow(rng, fan(rng, (.006, 2.5, 0), (.86, .975), .066, (44, 66), .16, .68), .47, .74)
snow(rng, fan(rng, (.006, 1.5, 0), (.90, .975), .064, (48, 70), reach=.72), .20, .50)
hang(rng, (.015, .965, 0), .97, .44, .034)
snow(rng, leader(rng, (.012, .25, 0), .985, .46), .46, .55)
def obj(name, v, f, c=None):
    d = bpy.data.meshes.new(name); d.vertices.add(len(v)); d.vertices.foreach_set('co', v.ravel().astype('f')); k = f.shape[1]; d.loops.add(f.size); d.loops.foreach_set('vertex_index', f.ravel().astype('i')); d.polygons.add(len(f)); d.polygons.foreach_set('loop_start', np.arange(0, f.size, k, dtype='i')); d.update()
    if c is not None: a = d.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([c, np.ones(len(c))]).ravel().astype('f'))
    o = bpy.data.objects.new(name, d); S.collection.objects.link(o); return o
leaves = obj('leaves', np.concatenate(V), np.concatenate(F), np.concatenate(C)); print(count[0] // 4, 'blades', len(balls), 'balls', round(time.time() - T0, 1), 's', flush=True)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1); o = bpy.context.object; bv = np.array([p.co for p in o.data.vertices]); bf = np.array([tuple(p.vertices) for p in o.data.polygons]); bpy.data.objects.remove(o)
B = np.array(balls); v = (bv[None] * B[:, None, 3:4] * (1, 1, .75) + B[:, None, :3]).reshape(-1, 3); f = (bf[None] + np.arange(len(B))[:, None, None] * len(bv)).reshape(-1, 3)
sn = obj('snow', v, f); m = sn.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .0042; m.use_smooth_shade = True; m = sn.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = 4
for sc, st in ((.045, .016), (.013, .006)): t = bpy.data.textures.new("t", "CLOUDS"); t.noise_scale = sc; m = sn.modifiers.new("d", "DISPLACE"); m.texture = t; m.texture_coords = "GLOBAL"; m.strength = st; m.mid_level = .5
def mat(name, leaf):
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; K = m.node_tree.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); K.new(em.outputs[0], out.inputs[0]); ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .10; ao.samples = 6
    mu = N.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = .60 if leaf else .30; K.new(ao.outputs[0], mu.inputs[7])
    if leaf: a = N.new('ShaderNodeVertexColor'); a.layer_name = 'c'; K.new(a.outputs[0], mu.inputs[6])
    else: mu.inputs[6].default_value = (*SNOW, 1)
    geo = N.new('ShaderNodeNewGeometry'); sp = N.new('ShaderNodeSeparateXYZ'); K.new(geo.outputs['Normal'], sp.inputs[0]); cx = N.new('ShaderNodeCombineXYZ')
    for i in (0, 1): a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .5 if not leaf else .42; a.inputs[2].default_value = .5; K.new(sp.outputs[i], a.inputs[0]); K.new(a.outputs[0], cx.inputs[i])
    K.new(ao.outputs[1], cx.inputs[2]); K.new(mu.outputs[2], em.inputs[0]); return m, em, mu, cx
ms = [mat('leaf', 1), mat('snow', 0)]; leaves.data.materials.append(ms[0][0]); sn.data.materials.append(ms[1][0])
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 4; c = bpy.data.objects.new('c', cam); c.location = (.5, 2, 5); S.collection.objects.link(c); S.camera = c
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.render.threads_mode = 'FIXED'; S.render.threads = 8; S.cycles.samples = 24; S.cycles.use_denoising = False; S.cycles.max_bounces = 0; S.render.film_transparent = True; S.render.resolution_x = PX; S.render.resolution_y = PX * 4; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'Standard'
S.render.filepath = OUT + '/spray_d.png'; bpy.ops.render.render(write_still=True); S.view_settings.view_transform = 'Raw'
for m, em, mu, cx in ms: m.node_tree.links.new(cx.outputs[0], em.inputs[0])
S.render.filepath = OUT + '/spray_n.png'; bpy.ops.render.render(write_still=True); print('done', round(time.time() - T0, 1), 's', flush=True)
