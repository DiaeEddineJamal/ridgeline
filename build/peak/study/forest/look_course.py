import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from common import *
W, P = sys.argv[sys.argv.index('--') + 1:][:2]; begin(1600, 900, 40, sun=(32, 150), strength=4.6)
def painted():
    m, N, K = nodes('paint'); o = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = .5; a = N.new('ShaderNodeAttribute'); a.attribute_name = 'a'; s = N.new('ShaderNodeSeparateColor'); K.new(a.outputs[0], s.inputs[0]); c = N.new('ShaderNodeCombineColor'); K.new(s.outputs[0], c.inputs[0]); K.new(s.outputs[1], c.inputs[1]); K.new(a.outputs['Alpha'], c.inputs[2]); K.new(c.outputs[0], b.inputs['Base Color']); K.new(b.outputs[0], o.inputs[0]); return m
def netting():
    m, N, K = nodes('net'); o = N.new('ShaderNodeOutputMaterial'); d = N.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (.75, .05, .012, 1); t = N.new('ShaderNodeBsdfTransparent'); x = N.new('ShaderNodeMixShader'); a = N.new('ShaderNodeAttribute'); a.attribute_name = 'a'; s = N.new('ShaderNodeSeparateColor'); K.new(a.outputs[0], s.inputs[0]); f = []
    for i in (0, 1): q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = 13; K.new(s.outputs[i], q.inputs[0]); g = N.new('ShaderNodeMath'); g.operation = 'FRACT'; K.new(q.outputs[0], g.inputs[0]); h = N.new('ShaderNodeMath'); h.operation = 'LESS_THAN'; h.inputs[1].default_value = .13; K.new(g.outputs[0], h.inputs[0]); f.append(h)
    r = N.new('ShaderNodeMath'); r.operation = 'GREATER_THAN'; r.inputs[1].default_value = .965; K.new(a.outputs['Alpha'], r.inputs[0]); u = N.new('ShaderNodeMath'); u.operation = 'MAXIMUM'; K.new(f[0].outputs[0], u.inputs[0]); K.new(f[1].outputs[0], u.inputs[1]); w = N.new('ShaderNodeMath'); w.operation = 'MAXIMUM'; K.new(u.outputs[0], w.inputs[0]); K.new(r.outputs[0], w.inputs[1]); K.new(w.outputs[0], x.inputs[0]); K.new(t.outputs[0], x.inputs[1]); K.new(d.outputs[0], x.inputs[2]); K.new(x.outputs[0], o.inputs[0]); return m
def cloth():
    m, N, K = nodes('cloth'); o = N.new('ShaderNodeOutputMaterial'); d = N.new('ShaderNodeBsdfDiffuse'); t = N.new('ShaderNodeBsdfTranslucent'); x = N.new('ShaderNodeMixShader'); x.inputs[0].default_value = .35; a = N.new('ShaderNodeAttribute'); a.attribute_name = 'a'; r = N.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; e = r.color_ramp.elements; e[0].color = (.72, .035, .012, 1); e[1].position = .23; e[1].color = (.012, .07, .42, 1); q = e.new(.48); q.color = (.72, .68, .58, 1); q = e.new(.73); q.color = (.85, .16, .02, 1); v = N.new('ShaderNodeMath'); v.operation = 'DIVIDE'; v.inputs[1].default_value = 4; K.new(a.outputs['Alpha'], v.inputs[0]); K.new(v.outputs[0], r.inputs[0]); K.new(r.outputs[0], d.inputs[0]); K.new(r.outputs[0], t.inputs[0]); K.new(d.outputs[0], x.inputs[1]); K.new(t.outputs[0], x.inputs[2]); K.new(x.outputs[0], o.inputs[0]); return m
mats = [painted(), netting(), snowy('snow', 14, .3), cloth()]; which = lambda a: 0 if a[2] > 8.5 else 1 if a[2] < 7.6 else 2 if a[2] < 7.8 else 3; D = {}
def item(k, x, y, z=0, turn=0):
    if k not in D:
        J = json.load(open(f'{W}/c_{k}.json'))
        for i, a in enumerate(J['a']):
            if abs(a[2] - 7.9) < .05: n = J['n'][i]; p = J['v'][i]; s = a[0] * .12 * math.sin(a[0] * 8.9 + a[1] * 3.1 + p[0] * 2.1); J['v'][i] = [p[0] + n[0] * s, p[1] + n[1] * s, p[2]]
        D[k] = load(J, mats, which, k)[0]
    return put(D[k], x, y, z, turn)
ground(260, wave=.12)
for i in range(5): item('net', 6.5, -8 + i * 3)
for i in range(3): item('rail' if i != 1 else 'railB', -7.5, -9 + i * 3)
for i, (k, x, y) in enumerate((('poleRed', -4.4, -8), ('poleRed', -4.5, -2), ('marker', 5, -9), ('marker', 5.1, -3), ('gateRed', -2, -6), ('gateBlue', 1.5, -2), ('gateRed', -2.6, 3), ('panelRed', 2.6, 5), ('panelBlue', -.8, 9), ('logs', -9.5, 1))): item(k, x, y, 0, .15 * i if 'gate' not in k else 0)
item('bunting', 0, 13); item('column', -5.6, 19); item('column', 5.6, 19); item('pylon', -14, 22, 0, .12); item('pylon1', 24, 60, 0, .12)
item('chair', -14 + 2.1, 12, 10.2, .12); item('cabin', 3.5, 10, 9.2, .5)
def line(a, b):
    c = bpy.data.curves.new('l', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .02; s = c.splines.new('POLY'); s.points.add(1); s.points[0].co = (*a, 1); s.points[1].co = (*b, 1); c.materials.append(plain('wire', (.02, .02, .02))); put(c)
line((-14 - 2.1, 22, 10.4), (-15, -40, 9)); line((-14 + 2.1, 22, 10.4), (-10.6, -40, 9)); line((3.5 + 14, 10 - 25, 9.5), (3.5 - 20, 10 + 36, 9.5))
shoot(P + '/course.jpg', (0, -22, 3.4), (0, 8, 3.6), 52)
shoot(P + '/course_near.jpg', (1.2, -13.5, 1.9), (2.8, 0, 1.1), 56)
shoot(P + '/lift.jpg', (9.5, 2.5, 6.4), (3.2, 10.2, 7.2), 50)
shoot(P + '/chair.jpg', (-6.5, 4.5, 8), (-12.4, 14, 8.2), 50)
