# what the preview pictures share: our meshes (stride 40, as json) in Blender, with stand-ins for our shaders. only for looking at them
import bpy, json, math, time
import numpy as np
from math import pi, sin, cos
S = None
def begin(w=1280, h=720, samples=48, sun=(35, 200), strength=4.2, sky=(.30, .46, .80), power=.95, view='AgX'):
    global S; bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.render.threads_mode = 'FIXED'; S.render.threads = 8; S.cycles.samples = samples; S.cycles.use_denoising = True; S.cycles.max_bounces = 3; S.cycles.transparent_max_bounces = 40; S.render.resolution_x = w; S.render.resolution_y = h; S.render.image_settings.file_format = 'JPEG'; S.render.image_settings.quality = 90; S.view_settings.view_transform = view
    if view == 'AgX': S.view_settings.look = 'AgX - Medium High Contrast'
    W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; b = W.node_tree.nodes['Background']; b.inputs[0].default_value = (*sky, 1); b.inputs[1].default_value = power
    l = bpy.data.lights.new('s', 'SUN'); l.energy = strength; l.angle = .01; l.color = (1, .95, .86); o = bpy.data.objects.new('s', l); o.rotation_euler = (pi / 2 - math.radians(sun[0]), 0, math.radians(sun[1])); S.collection.objects.link(o); return S
def nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); return m, N, m.node_tree.links
def plain(name, col, rough=.8, sss=0):
    m, N, K = nodes(name); o = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.3, .4, .5); b.inputs['Subsurface Scale'].default_value = .06
    K.new(b.outputs[0], o.inputs[0]); return m
def snowy(name='snow', scale=9., bump=.25, col=(.82, .86, .92)):
    m, N, K = nodes(name); o = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = .9; t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 6; g = N.new('ShaderNodeNewGeometry'); K.new(g.outputs['Position'], t.inputs[0]); u = N.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .1; K.new(t.outputs[0], u.inputs['Height']); K.new(u.outputs[0], b.inputs['Normal']); K.new(b.outputs[0], o.inputs[0]); return m
def leaf(path, cut=.35, norm=True):
    m, N, K = nodes('leaf'); o = N.new('ShaderNodeOutputMaterial'); t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); d = N.new('ShaderNodeBsdfDiffuse'); K.new(t.outputs[0], d.inputs[0]); tl = N.new('ShaderNodeBsdfTranslucent'); K.new(t.outputs[0], tl.inputs[0]); a = N.new('ShaderNodeMixShader'); a.inputs[0].default_value = .25; K.new(d.outputs[0], a.inputs[1]); K.new(tl.outputs[0], a.inputs[2]); tr = N.new('ShaderNodeBsdfTransparent'); x = N.new('ShaderNodeMixShader'); th = N.new('ShaderNodeMath'); th.operation = 'GREATER_THAN'; th.inputs[1].default_value = cut; K.new(t.outputs[1], th.inputs[0]); K.new(th.outputs[0], x.inputs[0]); K.new(tr.outputs[0], x.inputs[1]); K.new(a.outputs[0], x.inputs[2]); K.new(x.outputs[0], o.inputs[0]); return m
def load(J, mats, which, name='t'):  # mats: list of materials, which(a): which of them a corner has
    if isinstance(J, str): J = json.load(open(J))
    d = bpy.data.meshes.new(name); d.from_pydata(J['v'], [], J['f']); uv = d.uv_layers.new(); at = d.attributes.new('n', 'FLOAT_VECTOR', 'POINT'); ca = d.color_attributes.new('a', 'FLOAT_COLOR', 'POINT')
    A = np.array(J['a'], 'f'); vi = np.empty(len(d.loops), 'i'); d.loops.foreach_get('vertex_index', vi); uv.data.foreach_set('uv', np.column_stack([A[vi, 0], 1 - A[vi, 1]]).ravel()); at.data.foreach_set('vector', np.array(J['n'], 'f').ravel()); ca.data.foreach_set('color', A.ravel())
    for m in mats: d.materials.append(m)
    f0 = np.array([f[0] for f in J['f']]); d.polygons.foreach_set('material_index', np.array([which(A[i]) for i in f0], 'i')); d.update(); d.shade_smooth(); d.normals_split_custom_set_from_vertices(np.array(J["n"], "f")); return d, J
def put(d, x=0, y=0, z=0, turn=0, s=1): o = bpy.data.objects.new(d.name, d); o.location = (x, y, z); o.rotation_euler[2] = turn; o.scale = (s, s, s); S.collection.objects.link(o); return o
def ground(size=200, mat=None, z=0, wave=.35):
    n = 120; xs = np.linspace(-size, size, n); X, Y = np.meshgrid(xs, xs); Z = z + wave * (np.sin(X * .13 + 1) * np.sin(Y * .11) + .4 * np.sin(X * .31 + Y * .2)) - wave * .4; v = np.column_stack([X.ravel(), Y.ravel(), Z.ravel()]); i = np.arange(n * n).reshape(n, n); f = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); d = bpy.data.meshes.new('g'); d.from_pydata(v.tolist(), [], f.tolist()); d.shade_smooth(); d.materials.append(mat or snowy('ground', 1.4, .5)); return put(d)
def shoot(path, at, to, fov=45, ortho=None):
    cam = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', cam); S.collection.objects.link(c); S.camera = c; c.location = at; from mathutils import Vector; c.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); cam.angle = math.radians(fov); cam.clip_end = 5000
    if ortho: cam.type = 'ORTHO'; cam.ortho_scale = ortho
    S.render.filepath = path; bpy.ops.render.render(write_still=True)
