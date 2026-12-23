# The finished cedars as pictures: each seen from three sides.   blender -b --factory-startup -P build/blender/cards.py -- folder   (needs cedar0.json, cedar1.json and sheet.png in it)
import bpy, sys, json, time
from math import pi, sin, cos
D = sys.argv[sys.argv.index('--') + 1]; bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; T0 = time.time()
img = bpy.data.images.load(D + '/sheet.png'); nrm = bpy.data.images.load(D + '/sheet_n.png'); nrm.colorspace_settings.name = 'Non-Color'; mats = []
for leaf in (1, 0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; N = m.node_tree.nodes; K = m.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); mix = N.new('ShaderNodeMixShader'); tr = N.new('ShaderNodeBsdfTransparent'); K.new(tr.outputs[0], mix.inputs[1]); K.new(em.outputs[0], mix.inputs[2]); K.new(mix.outputs[0], o.inputs[0]); mix.inputs[0].default_value = 1
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = 2.2; ao.samples = 4; mu = N.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = .55; K.new(ao.outputs[0], mu.inputs[7])
    if leaf:
        t = N.new('ShaderNodeTexImage'); t.image = img; K.new(t.outputs[0], mu.inputs[6]); th = N.new('ShaderNodeMath'); th.operation = 'GREATER_THAN'; th.inputs[1].default_value = .35; K.new(t.outputs[1], th.inputs[0]); K.new(th.outputs[0], mix.inputs[0])
    else: mu.inputs[6].default_value = (.11, .085, .065, 1)
    K.new(mu.outputs[2], em.inputs[0]); geo = N.new('ShaderNodeNewGeometry'); tr_ = N.new('ShaderNodeVectorTransform'); tr_.vector_type = 'NORMAL'; tr_.convert_from = 'WORLD'; tr_.convert_to = 'CAMERA'; at = N.new('ShaderNodeAttribute'); at.attribute_name = 'n'; K.new(at.outputs[1], tr_.inputs[0]); sp = N.new('ShaderNodeSeparateXYZ'); K.new(tr_.outputs[0], sp.inputs[0]); cx = N.new('ShaderNodeCombineXYZ')
    for i in (0, 1): a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .42; a.inputs[2].default_value = .5; K.new(sp.outputs[i], a.inputs[0]); K.new(a.outputs[0], cx.inputs[i])
    pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = .8; K.new(ao.outputs[1], pw.inputs[0]); K.new(pw.outputs[0], cx.inputs[2]); mats.append((m, em, cx, mu))
objs = []
for k in (0, 1):
    J = json.load(open(f'{D}/cedar{k}.json')); d = bpy.data.meshes.new('t'); d.from_pydata(J['v'], [], J['f']); uv = d.uv_layers.new(); at = d.attributes.new('n', 'FLOAT_VECTOR', 'POINT')
    for l in d.loops: a = J['a'][l.vertex_index]; uv.data[l.index].uv = (a[0], 1 - a[1])
    for i, n in enumerate(J['n']): at.data[i].vector = n
    for m in mats: d.materials.append(m[0])
    for i, p in enumerate(d.polygons): p.material_index = 0 if J['a'][p.vertices[0]][2] < 19 else 1
    o = bpy.data.objects.new('t', d); S.collection.objects.link(o); objs.append((o, J['h'], J['half']))
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; c = bpy.data.objects.new('c', cam); S.collection.objects.link(c); S.camera = c; c.rotation_euler = (pi / 2, 0, 0)
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.render.threads_mode = 'FIXED'; S.render.threads = 8; S.cycles.samples = 12; S.cycles.use_denoising = False; S.cycles.max_bounces = 0; S.cycles.transparent_max_bounces = 40; S.render.film_transparent = True; S.render.resolution_x = 512; S.render.resolution_y = 1024; S.render.image_settings.color_mode = 'RGBA'
for data in (0,):
    S.view_settings.view_transform = 'Raw' if data else 'Standard'
    for m, em, cx, mu in mats: m.node_tree.links.new(cx.outputs[0] if data else mu.outputs[2], em.inputs[0])
    for k, (o, h, half) in enumerate(objs):
        for q, _, _ in objs: q.hide_render = q is not o
        c.location = (0, -60, h / 2); cam.ortho_scale = max(h, half * 4); S.render.resolution_y = 1024; S.render.pixel_aspect_x = 1; S.render.pixel_aspect_y = 1
        # the picture is as high as the tree and as wide as it is broad, whatever that makes of its dots
        cam.sensor_fit = 'VERTICAL'; cam.ortho_scale = h; S.render.pixel_aspect_x = max(1, (half * 2 / 512) / (h / 1024)); S.render.pixel_aspect_y = max(1, 1 / ((half * 2 / 512) / (h / 1024)))
        for s in range(3): o.rotation_euler[2] = s * 2.1; S.render.filepath = f'{D}/card{k}{s}{"n" if data else "d"}.png'; bpy.ops.render.render(write_still=True)
print('done', round(time.time() - T0, 1), 's', flush=True)
