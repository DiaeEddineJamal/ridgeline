# The finished spruces as pictures for far off: from two sides and from 35 degrees above, as they are (p<cell>d.png) and which way they face (p<cell>n.png: red to the right, green up, blue how open).   blender -b --factory-startup -P pictures.py -- folder   (needs <name>_0.json, sheet.png, sheet_n.png in it)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from common import *
D = sys.argv[sys.argv.index('--') + 1]; S = begin(384, 1024, 32, view='Standard'); S.world = None; S.cycles.use_denoising = False; S.cycles.max_bounces = 0; S.render.film_transparent = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; T0 = time.time()
img = bpy.data.images.load(D + '/sheet.png'); mats = []
for kind in (0, 1, 2):  # leaf, bark, snow
    m, N, K = nodes('m%d' % kind); o = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); mix = N.new('ShaderNodeMixShader'); tr = N.new('ShaderNodeBsdfTransparent'); K.new(tr.outputs[0], mix.inputs[1]); K.new(em.outputs[0], mix.inputs[2]); K.new(mix.outputs[0], o.inputs[0]); mix.inputs[0].default_value = 1
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = 1.4; ao.samples = 5; mu = N.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = (.60, .7, .35)[kind]; K.new(ao.outputs[0], mu.inputs[7])
    geo = N.new('ShaderNodeNewGeometry')
    if kind == 0: t = N.new('ShaderNodeTexImage'); t.image = img; K.new(t.outputs[0], mu.inputs[6]); th = N.new('ShaderNodeMath'); th.operation = 'GREATER_THAN'; th.inputs[1].default_value = .35; K.new(t.outputs[1], th.inputs[0]); K.new(th.outputs[0], mix.inputs[0])
    elif kind == 1: mu.inputs[6].default_value = (.10, .078, .060, 1)
    else: mu.inputs[6].default_value = (.80, .84, .90, 1); f = N.new('ShaderNodeMath'); f.operation = 'SUBTRACT'; f.inputs[0].default_value = 1; K.new(geo.outputs['Backfacing'], f.inputs[1]); K.new(f.outputs[0], mix.inputs[0])
    vt = N.new('ShaderNodeVectorTransform'); vt.vector_type = 'NORMAL'; vt.convert_from = 'WORLD'; vt.convert_to = 'CAMERA'; at = N.new('ShaderNodeAttribute'); at.attribute_name = 'n'; vo = N.new('ShaderNodeVectorTransform'); vo.vector_type = 'NORMAL'; vo.convert_from = 'OBJECT'; vo.convert_to = 'WORLD'; K.new(at.outputs[1], vo.inputs[0]); K.new(vo.outputs[0], vt.inputs[0]); sp = N.new('ShaderNodeSeparateXYZ'); K.new(vt.outputs[0], sp.inputs[0]); cx = N.new('ShaderNodeCombineXYZ')
    for i in (0, 1): a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .46; a.inputs[2].default_value = .5; K.new(sp.outputs[i], a.inputs[0]); K.new(a.outputs[0], cx.inputs[i])
    K.new(ao.outputs[1], cx.inputs[2]); K.new(mu.outputs[2], em.inputs[0]); mats.append((m, em, mu, cx))
which = lambda a: 0 if a[2] < 18 else 2 if a[2] < 20 else 1
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.sensor_fit = 'VERTICAL'; c = bpy.data.objects.new('c', cam); S.collection.objects.link(c); S.camera = c; E = math.radians(35); INFO = {}
O = []
for name, cells in (('tree8', (0, 1, 2)), ('tree9', (3, 4, 5)), ('tree7', (6, None, 7))): d, J = load(f'{D}/{name}_0.json', [m[0] for m in mats], which, name); O.append((put(d), J['H'], J['half'], cells))
for data in (0, 1):
    S.view_settings.view_transform = 'Raw' if data else 'Standard'
    for m, em, mu, cx in mats: m.node_tree.links.new(cx.outputs[0] if data else mu.outputs[2], em.inputs[0])
    for o, H, half, cells in O:
        for q in O: q[0].hide_render = q[0] is not o
        for i, cell in enumerate(cells):
            if cell is None: continue
            if i < 2: c.location = (0, -60, H / 2 - .05); c.rotation_euler = (pi / 2, 0, 0); h = H
            else: h = H * cos(E) + 2 * half * sin(E); mid = h / 2 - half * sin(E); c.location = (0, -60 * cos(E) + mid * sin(E), 60 * sin(E) + mid * cos(E)); c.rotation_euler = (pi / 2 - E, 0, 0)
            cam.ortho_scale = h; a = (half * 2 / 384) / (h / 1024); S.render.pixel_aspect_x = max(1, a); S.render.pixel_aspect_y = max(1, 1 / a); o.rotation_euler[2] = i * 1.7; S.render.filepath = f'{D}/p{cell}{"nd"[1 - data] if data else "d"}.png'; bpy.ops.render.render(write_still=True)
print('done', round(time.time() - T0, 1), 's', flush=True)
