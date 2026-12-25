import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from common import *
import common
W, P, WHAT = sys.argv[sys.argv.index('--') + 1:][:3]; R = 'C:/Users/Luziv/Desktop/Low Sun (Copy)/.claude/worktrees/six-riders/assets/'
def img(f, data=False):
    i = bpy.data.images.load(f, check_existing=True)
    if data: i.colorspace_settings.name = 'Non-Color'
    return i
TINT = [(1, 1, 1), (1.12, .98, .84), (.74, .74, .76), (1.3, 1.0, .72)]
def house(k, small=True, far=False, tint=0):  # one mesh with a material for every kind of corner
    J = json.load(open(f'{W}/v_{k}{"f" if far else ""}.json'))
    if small and not far: q = json.load(open(f'{W}/v_{k}s.json')); n = len(J['v']); J = dict(v=J['v'] + q['v'], n=J['n'] + q['n'], a=J['a'] + q['a'], f=J['f'] + [[i + n for i in f] for f in q['f']])
    V = np.array(J['v'], 'f'); N = np.array(J['n'], 'f'); A = np.array(J['a'], 'f'); F = np.array(J['f'], 'i'); d = bpy.data.meshes.new(k); d.from_pydata(J['v'], [], J['f']); code = A[F[:, 0], 2]
    T = np.where(np.abs(N[:, 2:3]) < .98, np.column_stack([-N[:, 1], N[:, 0], 0 * N[:, 0]]), (1., 0, 0)); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; B = np.cross(N, T); m = np.column_stack([(V * T).sum(1), np.where(np.abs(N[:, 2]) < .05, V[:, 2], (V * B).sum(1))]) / 3
    uvm = d.uv_layers.new(name='m'); uvp = d.uv_layers.new(name='p'); vi = F.ravel(); uvm.data.foreach_set('uv', m[vi].ravel()); c = np.floor(code + .01); c3 = np.repeat(c, 3); q = A[vi, :2]; cell = np.column_stack([(c3 % 4 + q[:, 0]) / 4, 1 - (np.floor(c3 / 4) + 1 - q[:, 1]) / 4]); uvp.data.foreach_set('uv', np.where(c3[:, None] < 15.5, cell, q).ravel().astype('f'))
    keys = []; idx = np.empty(len(F), 'i')
    for i, x in enumerate(np.round(code, 2)):
        if x not in keys: keys.append(x); d.materials.append(MAT(float(x), tint))
        idx[i] = keys.index(x)
    d.polygons.foreach_set('material_index', idx); d.update(); d.shade_smooth(); d.normals_split_custom_set_from_vertices(N); return d
M_ = {}
def MAT(c, tint):
    if (c, tint) in M_: return M_[c, tint]
    if 26.5 < c < 27.5: m = snowy('roofsnow', 2.2, .22)
    elif c > 30.5: m = plain('ice', (.55, .68, .76), .15, .4)
    elif 28.5 < c < 29.5: m = plain('metal', (.16, .17, .18), .45)
    else:
        m, N, K = nodes('c%.2f_%d' % (c, tint)); o = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled'); K.new(b.outputs[0], o.inputs[0]); b.inputs['Roughness'].default_value = .85
        def tex(f, uv, data=False, scale=1): t = N.new('ShaderNodeTexImage'); t.image = img(f, data); u = N.new('ShaderNodeUVMap'); u.uv_map = uv; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale, scale, 1); K.new(u.outputs[0], mp.inputs[0]); K.new(mp.outputs[0], t.inputs[0]); return t
        def mul(a, col): x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; K.new(a, x.inputs[6]); x.inputs[7].default_value = (*col, 1); return x.outputs[2]
        k = c if c > 15.5 else (20 if c % 1 < .12 else 21 if c % 1 < .37 else 22); far = 15.5 < c < 17
        if far: k = 20 if c % 1 < .4 else 22
        wall = {20: (W + '/wood0_d.png', TINT[tint]), 21: (R + 'wd_2.jpg', (.78, .78, .80)), 22: (W + '/wood1_d.png', tuple(x * .62 for x in TINT[tint])), 23: (W + '/wood1_d.png', (1.45, 1.1, .75)), 25: (W + '/wood0_d.png', (.42, .37, .34)), 26: (W + '/wood1_d.png', (.42, .36, .32)), 24: (W + '/wood1_d.png', (.4, .2, .1))}[int(k)]
        col = mul(tex(wall[0], 'm').outputs[0], wall[1]); nm = N.new('ShaderNodeNormalMap'); nm.uv_map = 'm'; nm.inputs[0].default_value = .8
        if int(k) != 21: K.new(tex(wall[0].replace('_d.', '_n.'), 'm', True).outputs[0], nm.inputs[1]); K.new(nm.outputs[0], b.inputs['Normal'])
        if c < 15.5 or far:
            if far:
                u = N.new('ShaderNodeUVMap'); u.uv_map = 'p'; fr = N.new('ShaderNodeVectorMath'); fr.operation = 'FRACTION'; K.new(u.outputs[0], fr.inputs[0]); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.25, .25, 1); mp.inputs['Location'].default_value = (0, .75, 0); K.new(fr.outputs[0], mp.inputs[0]); t = N.new('ShaderNodeTexImage'); t.image = img(W + '/alpopen_d.png'); s = N.new('ShaderNodeTexImage'); s.image = img(W + '/alpopen_n.png', True); K.new(mp.outputs[0], t.inputs[0]); K.new(mp.outputs[0], s.inputs[0])
            else: t = tex(W + '/alpopen_d.png', 'p'); s = tex(W + '/alpopen_n.png', 'p', True)
            sp = N.new('ShaderNodeSeparateXYZ'); K.new(s.outputs[0], sp.inputs[0])
            def ss(a, b_): r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = a; r.inputs[2].default_value = b_; K.new(sp.outputs[2], r.inputs[0]); return r.outputs[0]
            def mix(f, a, b_): x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; K.new(f, x.inputs[0]); K.new(a, x.inputs[6]); K.new(b_, x.inputs[7]); return x.outputs[2]
            paint = mul(t.outputs[0], [(.30, .06, .04), (.10, .16, .11), (.22, .11, .05), (.32, .30, .26)][tint]); shade = N.new('ShaderNodeMix'); shade.data_type = 'RGBA'; shade.blend_type = 'MULTIPLY'; shade.inputs[0].default_value = 1; K.new(col, shade.inputs[6]); K.new(t.outputs[0], shade.inputs[7]); x = mix(ss(.18, .30), t.outputs[0], shade.outputs[2]); x = mix(ss(.44, .54), x, t.outputs[0]); x = mix(ss(.80, .92), x, paint); K.new(x, b.inputs['Base Color'])
            r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = .06; r.inputs[2].default_value = .18; r.inputs[3].default_value = .05; r.inputs[4].default_value = .8; K.new(sp.outputs[2], r.inputs[0]); K.new(r.outputs[0], b.inputs['Roughness'])
        else: K.new(col, b.inputs['Base Color'])
    M_[c, tint] = m; return m
def sloped(size, f):
    n = 160; xs = np.linspace(-size, size, n); X, Y = np.meshgrid(xs, xs); Z = f(X, Y); v = np.column_stack([X.ravel(), Y.ravel(), Z.ravel()]); i = np.arange(n * n).reshape(n, n); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); d = bpy.data.meshes.new('g'); d.from_pydata(v.tolist(), [], q.tolist()); d.shade_smooth(); d.materials.append(snowy('ground', .8, .5)); return put(d)
if WHAT == 'kit':
    begin(1400, 788, 24, sun=(32, 150), strength=4.6); ground(260, wave=.2)
    for k, x, y, t, a in (('towerA', -42, 6, 0, .3), ('towerB', -16, 10, 1, 1.2), ('blockA', 20, 14, 0, pi), ('chaletA', -28, -26, 2, pi + .35), ('chaletB', 2, -22, 1, pi - .2), ('hut', 22, -30, 2, pi + .5)): put(house(k, tint=t), x, y, 0, a)
    shoot(P + '/village_kit.jpg', (-6, -92, 24), (-8, 0, 11), 46)
    shoot(P + '/chalet_near.jpg', (-24, -52, 5), (-27, -26, 5), 50)
    shoot(P + '/tower_top.jpg', (-30, -26, 46), (-40, 6, 25), 48)
if WHAT == 'far':
    begin(1600, 700, 32, sun=(32, 150), strength=4.6); ground(400, wave=.2)
    for i, k in enumerate(('towerA', 'towerB', 'towerC', 'blockA', 'blockB', 'chaletA', 'chaletB', 'hut')): put(house(k, tint=i % 3), -95 + i * 27, 0, 0, pi + .3); put(house(k, far=True, tint=i % 3), -95 + i * 27, 70, 0, pi + .3)
    shoot(P + '/village_far.jpg', (0, -150, 60), (0, 20, 8), 62)
