# reads the packed files back (as the game would) and puts a slope together that is lit and framed like the target picture
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'look_village.py')).read().split("def house(")[0]); exec("def MAT" + open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'look_village.py')).read().split("def MAT")[1].split("def sloped")[0]); M_ = {}
O = WHAT; rng = np.random.default_rng(4); S = begin(1600, 900, 36, sun=(30, 118), strength=5.2, sky=(.24, .42, .82), power=.8)
def bins(d, name): b = np.fromfile(f'{O}/{d}/{name}.bin', 'u1'); return b, json.load(open(f'{O}/{d}/{name}.json'))
def raw(B, k): b, J = B; m = J[k]; w = m['stride'] // 4; return b[m['off']:m['off'] + m['n'] * m['stride']].view('f4').reshape(-1, w), b[m['ioff']:m['ioff'] + m['ni'] * 4].view('u4').reshape(-1, 3).astype('i')
TR, VI, CO = bins('trees', 'spruces'), bins('village', 'alpvillage'), bins('course', 'alpcourse')
def house(k, tint, far):
    parts = [raw(VI, k + ('_far' if far else ''))] + ([] if far else [raw(VI, k + '_small')]); n = 0; Vs, Fs = [], []
    for v, f in parts: Vs.append(v); Fs.append(f + n); n += len(v)
    A_ = np.concatenate(Vs); F = np.concatenate(Fs); V, N, A = A_[:, :3], A_[:, 3:6], A_[:, 6:10]; d = bpy.data.meshes.new(k); d.from_pydata(V.tolist(), [], F.tolist()); code = A[F[:, 0], 2]
    T = np.where(np.abs(N[:, 2:3]) < .98, np.column_stack([-N[:, 1], N[:, 0], 0 * N[:, 0]]), (1., 0, 0)); T = T / (np.linalg.norm(T, axis=1)[:, None] + 1e-9); B = np.cross(N, T); m = np.column_stack([(V * T).sum(1), np.where(np.abs(N[:, 2]) < .05, V[:, 2], (V * B).sum(1))]) / 3; vi = F.ravel(); uvm = d.uv_layers.new(name='m'); uvp = d.uv_layers.new(name='p'); uvm.data.foreach_set('uv', m[vi].ravel().astype('f')); c3 = np.repeat(np.floor(code + .01), 3); q = A[vi, :2]; cell = np.column_stack([(c3 % 4 + q[:, 0]) / 4, 1 - (np.floor(c3 / 4) + 1 - q[:, 1]) / 4]); uvp.data.foreach_set('uv', np.where(c3[:, None] < 15.5, cell, q).ravel().astype('f')); keys = []; idx = np.empty(len(F), 'i')
    for i, x in enumerate(np.round(code.astype('f8'), 2)):
        if x not in keys: keys.append(x); d.materials.append(MAT(float(x), tint))
        idx[i] = keys.index(x)
    d.polygons.foreach_set('material_index', idx); d.update(); d.shade_smooth(); d.normals_split_custom_set_from_vertices(N); return d
L = leaf(O + '/trees/ta_6.webp'); BK = plain('bark', (.09, .07, .055)); SN = snowy('pad', 26, .3)
def tree(k): v, f = raw(TR, k); return load(dict(v=v[:, :3].tolist(), n=v[:, 3:6].tolist(), a=v[:, 6:10].tolist(), f=f.tolist()), [L, BK, SN], lambda a: 0 if a[2] < 18 else 2 if a[2] < 20 else 1, k)[0]
# the slope: down from the left to the right and away from the camera
hz = lambda x, y: -.34 * x - .13 * y + 7 * np.sin(x * .013 + 1) * np.cos(y * .011) + 2.2 * np.sin(x * .045 + y * .03) + .5 * np.sin(x * .17 - y * .13) + 60 * np.exp(-((y - 760) / 160.) ** 2) * (1 + .5 * np.sin(x * .012))
n = 420; xs = np.linspace(-420, 420, n); ys = np.linspace(-60, 900, n); X, Y = np.meshgrid(xs, ys); vv = np.column_stack([X.ravel(), Y.ravel(), hz(X, Y).ravel()]); i = np.arange(n * n).reshape(n, n); ff = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); d = bpy.data.meshes.new('g'); d.from_pydata(vv.tolist(), [], ff.tolist()); d.shade_smooth(); d.materials.append(snowy('ground', .35, .6)); put(d)
H = []
for k, x, y, t, a in (('towerA', -14, 118, 0, .2), ('towerB', -52, 150, 1, 1.), ('towerC', 26, 66, 2, .5), ('blockA', 62, 190, 0, 2.6), ('blockB', 122, 168, 1, 2.9), ('chaletB', -84, 96, 1, 2.3), ('chaletA', -112, 140, 2, 2.1), ('chaletA', -92, 190, 0, 2.4), ('hut', -70, 60, 2, 2), ('blockA', -20, 250, 1, 2.7), ('towerB', 60, 262, 0, 0), ('chaletB', -120, 236, 2, 2.6), ('towerA', 14, 330, 1, 1), ('blockB', 90, 350, 0, 2.6), ('chaletA', -60, 300, 1, 2.2), ('chaletB', -40, 380, 0, 2.5), ('towerB', 30, 430, 2, 2)):
    far = y > 240; put(house(k, t, far), x, y, float(hz(x, y)) + (.6 if 'tower' not in k else -.4), pi + a if 'chalet' in k or 'block' in k else a); H.append((x, y, 14))
T3 = {k: tree(k) for k in ('tree8', 'tree9', 'tree7', 'tree81', 'tree91', 'tree71')}; nt = 0
for _ in range(9000):
    x, y = rng.uniform(-260, 260), rng.uniform(10, 640); w = math.sin(x * .021 + 2) * math.sin(y * .017) + .6 * math.sin(x * .05 - y * .04); 
    if rng.random() > (.16 if x > -30 else .5) * max(0, w + .35) or abs(x - (30 + .10 * y)) < 22 or any((x - a) ** 2 + (y - b) ** 2 < r * r for a, b, r in H): continue
    k = rng.choice(('tree8', 'tree9', 'tree7'), p=(.42, .33, .25)); near = y < 150; put(T3[k + ('' if near else '1')], x, y, float(hz(x, y)) - .1, rng.uniform(0, 6.3), rng.uniform(.62, 1.15)); nt += 1
print('trees', nt)
shoot(P + '/scene.jpg', (28, -52, hz(28, -52) + 62), (4, 150, hz(4, 150) + 6), 62)
shoot(P + '/scene_low.jpg', (30, 8, hz(30, 8) + 3.0), (22, 90, hz(22, 90) + 9), 62)
