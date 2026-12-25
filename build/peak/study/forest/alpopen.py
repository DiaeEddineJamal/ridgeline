# Sixteen windows and doors of houses in the high Alps, modelled and drawn straight from the front onto one sheet, 4 x 4. The helpers are those of build/blender/openings.py.
#   blender -b --factory-startup -P alpopen.py -- out-folder [size]
# alpopen_d.png: colour with the shade of its own relief. alpopen_n.png: red, green the way it faces, blue what it is: 0 glass or dark, .33 the wall round it, .66 as it is, 1 painted in the colour of the house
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
FRAME = mat('woodframe', (.105, .058, .030), .66, .45); PALE = mat('palewood', (.33, .19, .09), .66, .45); CLOTH = mat('cloth', (.60, .57, .51), .66, .22); WARM = mat('warm', (.50, .34, .17), .66, .25); SNOWY = mat('snowy', (.78, .82, .88), .66, .06); ZINC = mat('zinc', (.16, .17, .18), .66, .3); DOORW = mat('woodpaint', (.62, .62, .62), 1, .4)
def sill(c, x0, x1, z, k=0): c.box(x0 - .04, z - .035, x1 + .04, z, -.05, .055, FRAME); c.poly([(x0 - .03, z), (x1 + .03, z), (x1 + .02, z + .035 + .012 * k), (x0 + (x1 - x0) * .7, z + .06 + .01 * k), (x0 + (x1 - x0) * .3, z + .045), (x0 - .02, z + .03)], -.03, .055, SNOWY, .012)
def wood_frame(c, x0, z0, x1, z1, w=.042, m=FRAME):
    for a in ((x0 - w, z0 - w, x0, z1 + w), (x1, z0 - w, x1 + w, z1 + w), (x0, z1, x1, z1 + w), (x0, z0 - w, x1, z0)): c.box(*a, -.05, .030, m)
def curtain(c, x0, z0, x1, z1, m=CLOTH, y=-.0705, n=9):
    for i in range(n): a = x0 + (x1 - x0) * i / n; b = x0 + (x1 - x0) * (i + 1) / n; c.box(a, z0, b, z1, y - .012, y + .004 * (i % 2), m, .003)
def planks(c, x0, z0, x1, z1, n, m, y0=.0, y1=.026, gap=.004):
    for i in range(n): a = x0 + (x1 - x0) * i / n; b = x0 + (x1 - x0) * (i + 1) / n; c.box(a + gap, z0, b - gap, z1, y0, y1 + .003 * ((i * 7) % 3 - 1), m, .003)
# 0 two leaves, light curtains
c = Cell(0); c.wall(.14, .16, .86, .90, sill=False); wood_frame(c, .14, .16, .86, .90); c.leaf(.14, .16, .50, .90, FRAME, (1, 2)); c.leaf(.50, .16, .86, .90, FRAME, (1, 2)); curtain(c, .165, .19, .27, .87); curtain(c, .74, .19, .835, .87); sill(c, .14, .86, .16)
# 1 between open shutters
c = Cell(1); c.wall(.30, .16, .70, .90, sill=False); wood_frame(c, .30, .16, .70, .90, .03); c.leaf(.30, .16, .50, .90, FRAME, (1, 3)); c.leaf(.50, .16, .70, .90, FRAME, (1, 3)); curtain(c, .32, .56, .68, .87, n=16)
for a in (.02, .735): planks(c, a, .13, a + .245, .93, 4, DOORW, .012, .034); [c.box(a + .01, z, a + .235, z + .045, .034, .048, DOORW) for z in (.23, .76)]
sill(c, .30, .70, .16)
# 2 two narrow ones
c = Cell(2); c.wall(.10, .14, .90, .90, sill=False)
for a in (.10, .54): wood_frame(c, a, .14, a + .36, .90, .035); c.leaf(a, .14, a + .36, .90, FRAME, (1, 1)); sill(c, a, a + .36, .14, a)
c.box(.46, .10, .54, .94, -.3, -.02, FRAME); curtain(c, .565, .165, .70, .87); 
# 3 a band of three
c = Cell(3); c.wall(.04, .24, .96, .84, sill=False); wood_frame(c, .04, .24, .96, .84, .03, ZINC)
for i in range(3): c.leaf(.04 + i * .3067, .24, .04 + (i + 1) * .3067, .84, ZINC, (1, 1))
curtain(c, .06, .27, .16, .81, n=5); c.box(.67, .52, .94, .815, -.072, -.066, WARM, .002); sill(c, .04, .96, .24)
# 4 the blind half down
c = Cell(4); c.wall(.16, .16, .84, .90, sill=False); wood_frame(c, .16, .16, .84, .90); c.leaf(.16, .16, .84, .90, FRAME, (2, 1)); [c.box(.185, .50 + i * .024, .815, .522 + i * .024, -.074, -.064 + .003 * (i % 2), CLOTH, .002) for i in range(15)]; sill(c, .16, .84, .16, 1)
# 5 small, with a cross of bars
c = Cell(5); c.wall(.20, .20, .80, .80, sill=False); wood_frame(c, .20, .20, .80, .80, .07); c.leaf(.20, .20, .80, .80, FRAME, (2, 2)); curtain(c, .23, .23, .77, .42, WARM, n=14); sill(c, .20, .80, .20)
# 6 round
c = Cell(6); c.wall(.18, .18, .82, .82, arch=.5, sill=False); c.leaf(.18, .18, .82, .82, FRAME, (2, 2)); [c.box(.14, z, .86, z + .05, -.02, .030, FRAME) for z in (.13, .82)]; [c.box(x, .13, x + .05, .87, -.02, .030, FRAME) for x in (.13, .82)]
# 7 shut
c = Cell(7); c.wall(.14, .14, .86, .90, sill=False); wood_frame(c, .14, .14, .86, .90, .035); planks(c, .14, .14, .497, .90, 5, DOORW, -.03, .012); planks(c, .503, .14, .86, .90, 5, DOORW, -.03, .012); [c.box(a, z, a + .33, z + .05, .012, .028, DOORW) for a in (.155, .515) for z in (.24, .74)]; [c.poly([(a, .29), (a + .06, .29), (a + .33, .74), (a + .27, .74)], .012, .024, DOORW) for a in (.155, .515)]; sill(c, .14, .86, .14)
# 8 a glazed door to the balcony
c = Cell(8); c.wall(.10, .0, .90, .94, sill=False); wood_frame(c, .10, .03, .90, .94, .035); c.leaf(.10, .0, .50, .94, FRAME, (1, 1)); c.leaf(.50, .0, .90, .94, FRAME, (1, 1)); curtain(c, .125, .03, .26, .91); curtain(c, .72, .03, .875, .91); c.box(.12, .02, .88, .10, -.058, -.050, FRAME)
# 9 door and window side by side
c = Cell(9); c.wall(.03, .0, .97, .92, sill=False); wood_frame(c, .03, .02, .97, .92, .02); c.leaf(.03, .0, .36, .92, FRAME, (1, 1)); c.leaf(.38, .36, .67, .92, FRAME, (1, 1)); c.leaf(.67, .36, .97, .92, FRAME, (1, 1)); planks(c, .37, .0, .98, .36, 8, PALE, -.05, .0); curtain(c, .39, .39, .52, .89, n=5); curtain(c, .86, .39, .955, .89, n=4); c.box(.37, .345, .98, .37, -.05, .04, FRAME)
# 10 the house door
c = Cell(10); c.wall(.14, .0, .86, .94, sill=False); wood_frame(c, .14, .03, .86, .94, .06); planks(c, .14, .0, .86, .94, 6, DOORW, -.07, -.03); c.leaf(.34, .56, .66, .84, FRAME, (2, 2), y=-.015); c.box(.18, .10, .82, .16, -.03, -.012, DOORW); c.box(.18, .44, .82, .50, -.03, -.012, DOORW); c.ball(.24, .47, .018, STEEL, .02); c.box(.20, .0, .80, .05, -.03, -.01, ZINC)
# 11 garage or barn
c = Cell(11); c.wall(.05, .0, .95, .92, sill=False); wood_frame(c, .05, .02, .95, .92, .045); planks(c, .05, .0, .497, .92, 7, DOORW, -.05, -.015); planks(c, .503, .0, .95, .92, 7, DOORW, -.05, -.015); [c.box(a, z, a + .42, z + .055, -.015, .004, DOORW) for a in (.065, .515) for z in (.14, .74)]; [c.box(a, z, a + .26, z + .018, .004, .010, IRON) for a in (.06, .68) for z in (.158, .758)]; c.box(.08, .0, .92, .05, -.01, .012, SNOWY)
# 12 a shop
c = Cell(12); c.wall(.03, .02, .97, .93, sill=False); wood_frame(c, .03, .04, .97, .93, .035); [c.leaf(.03 + i * .3133, .16, .03 + (i + 1) * .3133, .93, FRAME, (1, 1)) for i in range(3)]; planks(c, .03, .02, .97, .16, 12, PALE, -.05, .0); c.box(.06, .78, .94, .90, -.074, -.066, WARM, .002); c.box(.08, .19, .30, .46, -.078, -.069, RED, .003); c.box(.40, .19, .60, .40, -.078, -.069, BLUE, .003); c.box(.70, .19, .92, .52, -.078, -.069, CLOTH, .003)
# 13 a glass front behind a balcony
c = Cell(13); c.wall(.03, .0, .97, .93, sill=False); wood_frame(c, .03, .02, .97, .93, .02); [c.leaf(.03 + i * .3133, .0, .03 + (i + 1) * .3133, .93, FRAME, (1, 1)) for i in range(3)]; curtain(c, .05, .03, .17, .90, n=6); curtain(c, .80, .03, .95, .90, n=7); c.box(.37, .03, .62, .32, -.078, -.070, WARM, .003)
# 14 the light of a staircase
c = Cell(14); c.wall(.12, .0, .88, 1., sill=False)
for i in range(2):
    for j in range(4): c.leaf(.12 + i * .38, j * .25, .12 + (i + 1) * .38, (j + 1) * .25, ZINC, (1, 1))
[c.box(x, .0, x + .05, 1., -.02, .06, FRAME) for x in (.07, .475, .88)]
# 15 slats under the roof
c = Cell(15); c.wall(.16, .14, .84, .86, sill=False); wood_frame(c, .16, .14, .84, .86); c.louvre(.16, .14, .84, .86, PALE, y=.0, n=13)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 4; o = bpy.data.objects.new('c', cam); o.location = (2, -8, 2); o.rotation_euler = (pi / 2, 0, 0); S.collection.objects.link(o); S.camera = o
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.render.threads_mode = 'FIXED'; S.render.threads = 8; S.cycles.use_denoising = False; S.render.resolution_x = S.render.resolution_y = SIZE; S.render.image_settings.file_format = 'PNG'; S.render.film_transparent = False; S.cycles.max_bounces = 0; w = bpy.data.worlds.new('w'); S.world = w
S.view_settings.view_transform = 'Standard'; S.cycles.samples = 24; S.render.filepath = OUT + '/alpopen_d.png'; bpy.ops.render.render(write_still=True)
for q in SWITCH: q.default_value = 1
S.view_settings.view_transform = 'Raw'; S.cycles.samples = 8; S.render.filepath = OUT + '/alpopen_n.png'; bpy.ops.render.render(write_still=True); print('done', round(time.time() - T00, 1), 's')
