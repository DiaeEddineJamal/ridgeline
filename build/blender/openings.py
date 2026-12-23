# Sixteen windows and doors as they are found in Agadir, Taghazout and Khenifra, modelled and drawn straight from the front onto one sheet, 4 x 4.
#   blender -b -P build/blender/openings.py -- out-folder [size]
# openings_d.png: colour with the shade of its own relief. openings_n.png: red, green the way it faces, blue what it is: 0 glass or dark, .33 the wall round it, .66 as it is, 1 painted in the colour of the house
import bpy, sys, math, random, time; T00 = time.time()
from math import pi, sin, cos
OUT = sys.argv[sys.argv.index('--') + 1]; SIZE = int((sys.argv[sys.argv.index('--') + 2:] or ['2048'])[0])
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; random.seed(4)
MATS = {}; BALLS = {}; SWITCH = []
def mat(name, col, code, rough=0.):  # colour, what it is
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; T = m.node_tree; N = T.nodes; N.clear(); L = T.links; new = N.new
    out = new('ShaderNodeOutputMaterial'); em = new('ShaderNodeEmission'); L.new(em.outputs[0], out.inputs[0])
    geo = new('ShaderNodeNewGeometry'); tc = new('ShaderNodeTexCoord')
    n1 = new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 9; n1.inputs['Detail'].default_value = 8; mp = new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (7, 7, .9) if name.startswith(('paint', 'wood')) else (1, 1, 1); L.new(geo.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], n1.inputs[0])
    ramp = new('ShaderNodeMapRange'); ramp.inputs[1].default_value = .3; ramp.inputs[2].default_value = .7; ramp.inputs[3].default_value = 1 - rough; ramp.inputs[4].default_value = 1 + rough * .5; L.new(n1.outputs[0], ramp.inputs[0])
    ao = new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .16; ao.samples = 5
    pw = new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 1.25; L.new(ao.outputs['AO'], pw.inputs[0])
    mu = new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(pw.outputs[0], mu.inputs[0]); L.new(ramp.outputs[0], mu.inputs[1])
    c = new('ShaderNodeVectorMath'); c.operation = 'SCALE'; c.inputs[0].default_value = col; L.new(mu.outputs[0], c.inputs['Scale'])
    # normal: x to the right, z up
    sx = new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], sx.inputs[0]); cx = new('ShaderNodeCombineXYZ')
    for i, k in ((0, 'X'), (1, 'Z')):
        a = new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .5; a.inputs[2].default_value = .5; L.new(sx.outputs[k], a.inputs[0]); L.new(a.outputs[0], cx.inputs[i])
    cx.inputs[2].default_value = code
    mix = new('ShaderNodeMix'); mix.data_type = 'VECTOR'; L.new(c.outputs[0], mix.inputs['A'] if False else mix.inputs[4]); L.new(cx.outputs[0], mix.inputs[5]); L.new(mix.outputs[1], em.inputs[0]); SWITCH.append(mix.inputs[0]); mix.inputs[0].default_value = 0
    MATS[name] = m; return m
WALL = mat('wall', (.8, .8, .8), .33); PAINT = mat('paint', (.62, .62, .62), 1, .30); DARK = mat('dark', (.012, .012, .013), 0); GLASS = mat('glass', (.035, .042, .050), 0, .5); WOOD = mat('wood', (.20, .105, .048), .66, .45); IRON = mat('iron', (.030, .030, .032), .66, .3); STONE = mat('stone', (.52, .47, .39), .66, .25); STEEL = mat('steel', (.34, .35, .36), .66, .2); ALU = mat('alu', (.42, .43, .44), .66, .1); CLOTH = mat('cloth', (.55, .50, .42), .66, .35); BRASS = mat('brass', (.40, .25, .08), .66, .2); CONC = mat('conc', (.50, .48, .44), .66, .25)
RED = mat('red', (.40, .06, .04), .66, .3); BLUE = mat('blue', (.05, .16, .34), .66, .3); YEL = mat('yel', (.55, .34, .06), .66, .3); GRN = mat('grn', (.08, .24, .13), .66, .3)
def mesh(v, f, m, bevel=0.):
    d = bpy.data.meshes.new('m'); d.from_pydata(v, [], f); d.materials.append(m); o = bpy.data.objects.new('o', d); S.collection.objects.link(o)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'
    return o
class Cell:  # places in 0..1 across and up, y: how far out of the wall (+) or into it (-)
    def __init__(s, i): print('cell', i, round(time.time() - T00, 1), len(S.collection.objects), flush=True); s.x = i % 4 * 1.0; s.z = (3 - i // 4) * 1.0
    def box(s, x0, z0, x1, z1, y0, y1, m, bevel=.004):
        v = [(s.x + x, -y, s.z + z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
        return mesh(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (1, 5, 7, 3), (0, 2, 6, 4)], m, bevel)
    def poly(s, p, y0, y1, m, bevel=0.):  # a flat shape, pushed from y0 to y1
        n = len(p); v = [(s.x + x, -y, s.z + z) for y in (y1, y0) for x, z in p]; f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
        o = mesh(v, f, m, bevel); o.data.validate(); import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
    def rod(s, pts, r, m, y=.03):
        c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 2; sp = c.splines.new('POLY'); sp.points.add(len(pts) - 1)
        for q, (x, z) in zip(sp.points, pts): q.co = (s.x + x, -y, s.z + z, 1)
        c.materials.append(m); o = bpy.data.objects.new('r', c); S.collection.objects.link(o)
    def ball(s, x, z, r, m, y=0.):
        if m.name not in BALLS:
            v = [(sin(pi * i / 8) * cos(2 * pi * j / 12), sin(pi * i / 8) * sin(2 * pi * j / 12), cos(pi * i / 8)) for i in range(9) for j in range(12)]; d = bpy.data.meshes.new('b'); d.from_pydata(v, [], [(i * 12 + j, (i + 1) * 12 + j, (i + 1) * 12 + (j + 1) % 12, i * 12 + (j + 1) % 12) for i in range(8) for j in range(12)]); d.materials.append(m); d.shade_smooth(); BALLS[m.name] = d
        o = bpy.data.objects.new('b', BALLS[m.name]); o.location = (s.x + x, -y, s.z + z); o.scale = (r, r, r); S.collection.objects.link(o)
    # the wall with a hole: a rectangle, or one that ends in an arch from height a on (horseshoe: how far it draws in again)
    def wall(s, x0, z0, x1, z1, arch=0., shoe=0., deep=-.12, frame=None, fw=.045, sill=True):
        inner = s.hole(x0, z0, x1, z1, arch, shoe)
        def ring(a, b, y0, y1, m):  # between two outlines with the same number of points
            n = len(a); v = [(s.x + x, -y1, s.z + z) for x, z in a] + [(s.x + x, -y1, s.z + z) for x, z in b] + [(s.x + x, -y0, s.z + z) for x, z in a] + [(s.x + x, -y0, s.z + z) for x, z in b]
            f = []
            for i in range(n): j = (i + 1) % n; f += [(i, j, n + j, n + i), (i, 2 * n + i, 2 * n + j, j), (n + i, n + j, 3 * n + j, 3 * n + i)]
            o = mesh(v, f, m); import bmesh; b_ = bmesh.new(); b_.from_mesh(o.data); bmesh.ops.recalc_face_normals(b_, faces=b_.faces); b_.to_mesh(o.data); b_.free()
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; outer = []
        for x, z in inner:
            dx, dz = x - cx, z - cz; k = min((.5 + .5 - cx if dx > 0 else cx) / abs(dx) if abs(dx) > 1e-6 else 1e9, ((1 - cz) if dz > 0 else cz) / abs(dz) if abs(dz) > 1e-6 else 1e9); outer.append((cx + dx * k, cz + dz * k))
        for q in ((0, 0), (1, 0), (1, 1), (0, 1)):  # the corners belong to it as well
            k = min(range(len(outer)), key=lambda i: (outer[i][0] - q[0]) ** 2 + (outer[i][1] - q[1]) ** 2); outer[k] = q
        ring(inner, outer, deep, 0., WALL); s.box(-.0, -.0, 1., 1., -.5, -.45, DARK, 0)
        if frame:
            big = [(cx + (x - cx) * (1 + fw / max(.05, abs(x1 - x0) / 2)), cz + (z - cz) * (1 + fw / max(.05, abs(z1 - z0) / 2))) for x, z in inner]; ring(inner, big, -.02, .022, frame)
        if sill: s.box(x0 - .05, z0 - .045, x1 + .05, z0, -.05, .05, STONE)
    def hole(s, x0, z0, x1, z1, arch, shoe):
        if not arch: return [(x0 + (x1 - x0) * i / 6, z0) for i in range(6)] + [(x1, z0 + (z1 - z0) * i / 6) for i in range(6)] + [(x1 - (x1 - x0) * i / 6, z1) for i in range(6)] + [(x0, z1 - (z1 - z0) * i / 6) for i in range(6)]
        c = (x0 + x1) / 2; r = (x1 - x0) / 2; R = r * (1 + shoe); a0 = -math.acos(min(1, r / R)) if shoe else 0; h = z1 - R
        return [(x0, z0), (x1, z0)] + [(c + R * cos(a0 + (pi - 2 * a0) * i / 24), h + R * sin(a0 + (pi - 2 * a0) * i / 24)) for i in range(25)]
    def leaf(s, x0, z0, x1, z1, m, panes=(1, 2), y=-.06, t=.022, fill=GLASS):
        w = .022; s.box(x0 + w, z0 + w, x1 - w, z1 - w, y - .02, y - .012, fill, 0)
        for a in ((x0, z0, x0 + w, z1), (x1 - w, z0, x1, z1), (x0, z0, x1, z0 + w), (x0, z1 - w, x1, z1)): s.box(*a, y - t, y, m)
        for i in range(1, panes[0]): x = x0 + (x1 - x0) * i / panes[0]; s.box(x - .008, z0, x + .008, z1, y - t, y - .003, m, .002)
        for i in range(1, panes[1]): z = z0 + (z1 - z0) * i / panes[1]; s.box(x0, z - .008, x1, z + .008, y - t, y - .003, m, .002)
    def louvre(s, x0, z0, x1, z1, m, y=-.03, n=16):
        w = .026
        for a in ((x0, z0, x0 + w, z1), (x1 - w, z0, x1, z1), (x0, z0, x1, z0 + w), (x0, z1 - w, x1, z1), (x0, (z0 + z1) / 2 - w / 2, x1, (z0 + z1) / 2 + w / 2)): s.box(*a, y - .03, y, m)
        s.box(x0, z0, x1, z1, y - .05, y - .04, DARK, 0)
        for i in range(n):
            z = z0 + w + (z1 - z0 - 2 * w) * (i + .5) / n; h = (z1 - z0) / n * .55; v = [(s.x + x, -yy, s.z + zz) for x in (x0 + w, x1 - w) for yy, zz in ((y - .032, z + h), (y - .004, z - h), (y - .010, z - h - .004), (y - .038, z + h - .004))]; mesh(v, [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], m)
    def grille(s, x0, z0, x1, z1, y=.03, n=5, curls=True):
        for i in range(n + 1): x = x0 + (x1 - x0) * i / n; s.rod([(x, z0), (x, z1)], .0055, IRON, y)
        for z in (z0, z0 + (z1 - z0) * .28, z0 + (z1 - z0) * .72, z1): s.rod([(x0, z), (x1, z)], .0065, IRON, y)
        if curls:
            for i in range(n):
                c = x0 + (x1 - x0) * (i + .5) / n; r = (x1 - x0) / n * .36
                for zc, d in ((z0 + (z1 - z0) * .5, 1), (z0 + (z1 - z0) * .5, -1)): s.rod([(c + r * (1 - t / 22) * sin(t * .42) * d, zc + d * ((z1 - z0) * .10) + r * (1 - t / 22) * cos(t * .42) * d) for t in range(20)], .0045, IRON, y)
# 0 a blue window behind an iron grille
c = Cell(0); c.wall(.14, .14, .86, .90, frame=PAINT); c.leaf(.14, .14, .50, .90, PAINT, (1, 3)); c.leaf(.50, .14, .86, .90, PAINT, (1, 3)); c.box(.17, .5, .47, .87, -.10, -.095, CLOTH, 0); c.grille(.12, .12, .88, .92)
# 1 louvred shutters, shut
c = Cell(1); c.wall(.12, .10, .88, .92, frame=WALL); c.louvre(.12, .10, .497, .92, PAINT); c.louvre(.503, .10, .88, .92, PAINT)
# 2 one leaf folded back against the wall, the other shut
c = Cell(2); c.wall(.30, .12, .80, .90, frame=WALL, fw=.02); c.leaf(.55, .12, .80, .90, PAINT, (1, 3)); c.louvre(.30, .12, .55, .90, PAINT); c.louvre(.795, .12, .985, .90, PAINT, y=.05, n=16)
# 3 an arched window with a wooden lattice
c = Cell(3); c.wall(.20, .10, .80, .93, arch=1, shoe=.10, frame=PAINT)
for i in range(-13, 13):
    k = i * .06; a, b = max(.17, .5 + k - .45), min(.83, .5 + k + .45)
    if b > a: c.rod([(a, .5 + (a - .5 - k)), (b, .5 + (b - .5 - k))], .0085, WOOD, -.05); c.rod([(a, .5 - (a - .5 - k)), (b, .5 - (b - .5 - k))], .0085, WOOD, -.058)
c.box(.15, .47, .85, .50, -.07, -.03, WOOD); c.box(.485, .08, .515, .95, -.07, -.03, WOOD)
# 4 a sliding window of aluminium, half a blind down
c = Cell(4); c.wall(.10, .16, .90, .88, frame=None); c.leaf(.10, .16, .52, .88, ALU, (1, 1), -.05); c.leaf(.48, .16, .90, .88, ALU, (1, 1), -.075); c.box(.12, .60, .88, .88, -.045, -.040, CLOTH, 0)
for i in range(9): c.box(.10, .61 + i * .03, .90, .634 + i * .03, -.045, -.030, STEEL, .004)
# 5 an arched loggia: deep shade behind a balustrade
c = Cell(5); c.wall(.08, .04, .92, .95, arch=1, shoe=.0, deep=-.42, frame=WALL, fw=.03, sill=False); c.box(.08, .04, .92, .07, -.10, .03, STONE); c.box(.06, .335, .94, .37, -.07, .03, STONE)
for i in range(11):
    x = .12 + i * .076
    for z, r in ((.09, .020), (.13, .028), (.17, .030), (.21, .024), (.25, .016), (.29, .020), (.325, .022)): c.ball(x, z, r, STONE, -.03)
c.box(.30, .08, .70, .80, -.44, -.40, WOOD); c.box(.34, .40, .48, .76, -.40, -.39, GLASS, 0); c.box(.52, .40, .66, .76, -.40, -.39, GLASS, 0)
# 6 a small barred window
c = Cell(6); c.wall(.27, .30, .73, .76, frame=PAINT, fw=.05); c.leaf(.27, .30, .73, .76, WOOD, (2, 2)); c.grille(.27, .30, .73, .76, y=-.01, n=4, curls=False)
# 7 a window with a curtain, a flower box and a surround in relief
c = Cell(7); c.wall(.16, .18, .84, .90, frame=PAINT, fw=.06); c.leaf(.16, .18, .50, .90, WOOD, (1, 2)); c.leaf(.50, .18, .84, .90, WOOD, (1, 2)); c.box(.19, .22, .47, .87, -.10, -.09, CLOTH, 0); c.box(.12, .06, .88, .16, -.02, .10, RED)
for i in range(120): c.ball(random.uniform(.13, .87), .16 + random.uniform(0, .09) * random.random() ** .5, random.uniform(.010, .022), random.choice([GRN, GRN, GRN, RED]), random.uniform(.0, .10))
# 8 the door of an old house: two leaves with studs under a horseshoe arch
c = Cell(8); c.wall(.17, .0, .83, .93, arch=1, shoe=.10, frame=STONE, fw=.09, sill=False); c.box(.10, .0, .497, .95, -.10, -.06, WOOD); c.box(.503, .0, .90, .95, -.10, -.06, WOOD)
for lx in (.21, .53):
    for z0, z1 in ((.06, .30), (.36, .60)): c.box(lx, z0, lx + .26, z1, -.06, -.045, WOOD, .008)
    for i in range(5):
        for j in range(9): c.ball(lx + .02 + i * .055, .04 + j * .085, .0085, BRASS, -.045)
c.rod([(.44, .42), (.44, .36), (.47, .34), (.49, .37), (.485, .42)], .007, BRASS, -.03); c.rod([(.56, .42), (.56, .36), (.53, .34), (.51, .37), (.515, .42)], .007, BRASS, -.03)
# 9 a door of planks with a window over it
c = Cell(9); c.wall(.16, .0, .84, .94, frame=PAINT, fw=.05, sill=False)
for i in range(7): c.box(.16 + i * .0972, .0, .16 + (i + 1) * .0972 - .004, .70, -.085, -.06, PAINT)
for z in (.12, .55): c.box(.18, z, .82, z + .055, -.06, -.045, PAINT)
c.box(.16, .70, .84, .735, -.09, -.04, PAINT); c.leaf(.16, .735, .84, .94, PAINT, (3, 1)); c.ball(.76, .38, .018, BRASS, -.035); c.grille(.18, .74, .82, .93, y=-.02, n=7, curls=False)
# 10 an iron door with diamonds, as they are welded everywhere
c = Cell(10); c.wall(.14, .0, .86, .95, frame=STONE, fw=.05, sill=False); c.box(.14, .0, .86, .95, -.09, -.07, PAINT, 0)
for x0, x1 in ((.15, .60), (.61, .85)):
    for a in ((x0, .02, x0 + .02, .93), (x1 - .02, .02, x1, .93), (x0, .02, x1, .04), (x0, .91, x1, .93), (x0, .46, x1, .48)): c.box(*a, -.07, -.045, PAINT)
    m = (x0 + x1) / 2; w = (x1 - x0) * .34
    for z in (.25, .69):
        for k in (1., .72, .42): p = [(m, z + .17 * k), (m + w * k, z), (m, z - .17 * k), (m - w * k, z), (m, z + .17 * k)]; c.rod(p, .008, PAINT, -.055)
        c.poly([(m, z + .06), (m + w * .35, z), (m, z - .06), (m - w * .35, z)], -.07, -.04, BRASS)
c.box(.56, .44, .585, .54, -.05, -.02, BRASS)
# 11 a garage or a shop that is shut
c = Cell(11); c.wall(.03, .0, .97, .92, frame=STONE, fw=.02, sill=False)
for i in range(26): z = i * .0355; c.poly([(.03, z), (.97, z), (.97, z + .030), (.03, z + .030)], -.075, -.055, PAINT, .009)
c.box(.03, .0, .97, .03, -.07, -.03, PAINT); c.box(.46, .06, .54, .09, -.06, -.035, IRON)
# 12 an open shop: goods in the shade, shelves, a hanging lamp
c = Cell(12); c.wall(.03, .0, .97, .92, deep=-.4, frame=PAINT, fw=.02, sill=False); c.box(.0, .0, 1., .30, -.36, -.12, WOOD)
for z in (.42, .58, .74): c.box(.03, z, .97, z + .015, -.42, -.30, WOOD)
for z in (.30, .435, .595, .755):
    x = .06
    while x < .93: w = random.uniform(.03, .075); h = random.uniform(.05, .11); c.box(x, z, x + w, z + h, -.40 if z > .3 else -.30, -.32 if z > .3 else -.16, random.choice([RED, BLUE, YEL, GRN, CLOTH, STEEL, BRASS])); x += w + random.uniform(.006, .03)
for i in range(7): z = .92 - .012 - i * .018; c.box(.03, z, .97, z + .014, -.09, -.05, STEEL)
# 13 a balcony door with louvred leaves standing open
c = Cell(13); c.wall(.26, .0, .74, .94, frame=WALL, fw=.02, sill=False); c.leaf(.26, .0, .50, .94, PAINT, (1, 4)); c.leaf(.50, .0, .74, .94, PAINT, (1, 4)); c.louvre(.02, .0, .255, .94, PAINT, y=.05, n=24); c.louvre(.745, .0, .98, .94, PAINT, y=.05, n=24)
# 14 a screen of concrete, as the architects of the new Agadir liked them
c = Cell(14); c.box(.0, .0, 1., 1., -.30, -.28, DARK, 0)
for i in range(6):
    for j in range(6):
        x, z, w = i / 6, j / 6, 1 / 6
        for a in ((x, z, x + .02, z + w), (x + w - .02, z, x + w, z + w), (x, z, x + w, z + .02), (x, z + w - .02, x + w, z + w)): c.box(*a, -.16, .0, CONC, .004)
        c.rod([(x + w / 2 + .045 * cos(t / 16 * 2 * pi), z + w / 2 + .045 * sin(t / 16 * 2 * pi)) for t in range(17)], .012, CONC, -.05); c.box(x + w / 2 - .008, z, x + w / 2 + .008, z + .04, -.12, -.02, CONC); c.box(x + w / 2 - .008, z + w - .04, x + w / 2 + .008, z + w, -.12, -.02, CONC); c.box(x, z + w / 2 - .008, x + .04, z + w / 2 + .008, -.12, -.02, CONC); c.box(x + w - .04, z + w / 2 - .008, x + w, z + w / 2 + .008, -.12, -.02, CONC)
# 15 a band of windows behind upright fins
c = Cell(15); c.wall(.0, .20, 1., .88, frame=None, deep=-.22, sill=False)
for i in range(4): c.leaf(i / 4, .20, (i + 1) / 4, .88, ALU, (1, 2), -.16)
c.box(.0, .15, 1., .20, -.2, .10, CONC); c.box(.0, .88, 1., .93, -.2, .12, CONC)
for i in range(9): c.box(i / 8 - .012, .20, i / 8 + .012, .88, -.2, .09, CONC)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 4; o = bpy.data.objects.new('c', cam); o.location = (2, -8, 2); o.rotation_euler = (pi / 2, 0, 0); S.collection.objects.link(o); S.camera = o
S.render.engine = 'CYCLES'; P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'OPTIX'; P.get_devices()
for d in P.devices: d.use = 'NVIDIA' in d.name and d.type == 'OPTIX'
import time; T0 = time.time(); print('drawn on', [d.name for d in P.devices if d.use], round(time.time() - T00, 1), flush=True); S.cycles.device = 'GPU'; S.cycles.use_denoising = False; S.render.resolution_x = S.render.resolution_y = SIZE; S.render.image_settings.file_format = 'PNG'; S.render.film_transparent = False; S.cycles.max_bounces = 0
w = bpy.data.worlds.new('w'); S.world = w
S.view_settings.view_transform = 'Standard'; S.cycles.samples = 40; S.render.filepath = OUT + '/openings_d.png'; bpy.ops.render.render(write_still=True); print('colour', round(time.time() - T0, 1), 's')
for q in SWITCH: q.default_value = 1
S.view_settings.view_transform = 'Raw'; S.cycles.samples = 8; S.render.filepath = OUT + '/openings_n.png'; bpy.ops.render.render(write_still=True)
