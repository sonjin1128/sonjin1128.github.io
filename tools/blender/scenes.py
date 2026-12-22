"""Clay-style research illustrations for sonjin1128.github.io.
Usage: python3 scenes.py <scene|all> <width> <samples> <outdir>
White matte clay, one blue accent (#1F5FBF), soft studio light."""
import bpy, math, sys, time
from mathutils import Vector, Quaternion

SCENE, W, SAMPLES, OUT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
H = round(W * 190 / 300)


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1,)


BLUE = srgb('1F5FBF')
CLAY = srgb('ECEEF2')
BG = srgb('F7F9FC')
STEEL = srgb('C9D1DC')
DARK = srgb('2A2F3A')


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.view_settings.exposure = 0.85
    world = bpy.data.worlds.new('world')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (1, 1, 1, 1)
    bg.inputs[1].default_value = 0.22
    return sc


def mat(name, color, rough=0.55, metal=0.0, emit=0.0, alpha=1.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = color
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if coat:
        p.inputs['Coat Weight'].default_value = coat
    if emit:
        p.inputs['Emission Color'].default_value = color
        p.inputs['Emission Strength'].default_value = emit
    if alpha < 1:
        p.inputs['Alpha'].default_value = alpha
    return m


def assign(obj, m):
    obj.data.materials.clear()
    obj.data.materials.append(m)
    return obj


def smooth(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def backdrop():
    # Curved cyclorama so the floor fades into the wall
    bpy.ops.mesh.primitive_plane_add(size=1)
    p = bpy.context.object
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.object.mode_set(mode='OBJECT')
    import bmesh
    me = bpy.data.meshes.new('cyc')
    bm = bmesh.new()
    prof = []
    for i in range(0, 41):
        t = i / 40
        if t < 0.5:
            prof.append((-6 + 12 * t * 2 * 0.5, 0))  # floor from y=-6 to 0
        else:
            a = (t - 0.5) * 2 * (math.pi / 2)
            prof.append((0 + math.sin(a) * 2.0, 2.0 - math.cos(a) * 2.0))
    prof = [(-6 + 6 * (i / 20), 0) for i in range(21)] + [
        (math.sin((i / 20) * math.pi / 2) * 2.0, 2.0 - math.cos((i / 20) * math.pi / 2) * 2.0) for i in range(1, 21)
    ] + [(2.0, 2.0 + 4 * (i / 10)) for i in range(1, 11)]
    rows = []
    for x in (-8, 8):
        rows.append([bm.verts.new((x, y, z)) for (y, z) in prof])
    for j in range(len(prof) - 1):
        bm.faces.new((rows[0][j], rows[1][j], rows[1][j + 1], rows[0][j + 1]))
    bm.to_mesh(me)
    bpy.data.objects.remove(p)
    o = bpy.data.objects.new('cyc', me)
    bpy.context.collection.objects.link(o)
    o.location = (0, 1.2, 0)
    smooth(o)
    assign(o, mat('bg', BG, rough=0.9))
    return o


def lights():
    def area(loc, energy, size, rot):
        bpy.ops.object.light_add(type='AREA', location=loc)
        L = bpy.context.object
        L.data.energy = energy
        L.data.size = size
        L.rotation_euler = rot
        return L

    area((-1.8, -2.2, 3.2), 150, 2.2, (math.radians(40), 0, math.radians(-35)))
    area((2.6, -1.6, 1.4), 18, 2.5, (math.radians(70), 0, math.radians(55)))
    area((0.5, 2.0, 2.5), 45, 2.0, (math.radians(-50), 0, math.radians(180)))


def camera(loc, target, lens=55):
    bpy.ops.object.camera_add(location=loc)
    cam = bpy.context.object
    cam.data.lens = lens
    d = Vector(target) - Vector(loc)
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam
    return cam


def meta(name, parts, m, res=0.012):
    """parts: ('cap', p1, p2, r) | ('ball', p, r) | ('ell', p, r, (sx,sy,sz))"""
    mb = bpy.data.metaballs.new(name)
    mb.resolution = res * 2
    mb.render_resolution = res
    mb.threshold = 0.6
    for part in parts:
        if part[0] == 'cap':
            _, a, b, r = part
            a, b = Vector(a), Vector(b)
            e = mb.elements.new(type='CAPSULE')
            e.co = (a + b) / 2
            e.radius = r
            e.size_x = (b - a).length / 2
            e.rotation = Vector((1, 0, 0)).rotation_difference(b - a)
        elif part[0] == 'ball':
            _, p, r = part
            e = mb.elements.new(type='BALL')
            e.co = p
            e.radius = r
        elif part[0] == 'ell':
            _, p, r, s = part
            e = mb.elements.new(type='ELLIPSOID')
            e.co = p
            e.radius = r
            e.size_x, e.size_y, e.size_z = s
    o = bpy.data.objects.new(name, mb)
    bpy.context.collection.objects.link(o)
    mb.materials.append(m)
    return o


def cyl(p1, p2, r, m, verts=48, caps=True):
    a, b = Vector(p1), Vector(p2)
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
    smooth(o)
    bev = o.modifiers.new('bevel', 'BEVEL')
    bev.width = min(r * 0.35, 0.01)
    bev.segments = 4
    bev.limit_method = 'ANGLE'
    return assign(o, m)


def sphere(p, r, m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=p, segments=48, ring_count=24)
    return assign(smooth(bpy.context.object), m)


def box(p, size, m, bevel=0.012, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    b = o.modifiers.new('bevel', 'BEVEL')
    b.width = bevel
    b.segments = 5
    smooth(o)
    o.data.shade_auto_smooth() if hasattr(o.data, 'shade_auto_smooth') else None
    return assign(o, m)


def torus(p, R, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(location=p, major_radius=R, minor_radius=r, rotation=rot,
                                     major_segments=96, minor_segments=24)
    return assign(smooth(bpy.context.object), m)


def arrow(p1, p2, r, m):
    a, b = Vector(p1), Vector(p2)
    d = (b - a)
    head = min(0.06, d.length * 0.35)
    shaft_end = b - d.normalized() * head
    cyl(a, shaft_end, r, m, verts=24)
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=r * 2.6, radius2=0, depth=head,
                                    location=(shaft_end + b) / 2)
    c = bpy.context.object
    c.rotation_mode = 'QUATERNION'
    c.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
    assign(smooth(c), m)


# ── Arm builder (stylized mannequin) ─────────────────────────────────────
def arm(shoulder, elbow, wrist, m, hand='mitten', hand_dir=None, r_up=0.085, r_fore=0.07):
    S, E, Wr = Vector(shoulder), Vector(elbow), Vector(wrist)
    fdir = (Wr - E).normalized()
    hd = Vector(hand_dir).normalized() if hand_dir else fdir
    parts = [
        ('ball', S, r_up * 1.25),
        ('cap', S, E, r_up),
        ('ball', E, r_up * 0.95),
        ('cap', E, Wr, r_fore),
        ('cap', Wr - fdir * 0.06, Wr, r_fore * 0.85),
    ]
    if hand == 'mitten':
        parts.append(('ell', Wr + hd * 0.055, r_fore * 1.05, (1.35, 0.85, 0.55)))
    elif hand == 'fist':
        parts.append(('ball', Wr + hd * 0.055, r_fore * 1.15))
    elif hand == 'open':
        side = hd.cross(Vector((0, 0, 1))).normalized()
        palm_end = Wr + hd * 0.07
        parts.append(('ell', Wr + hd * 0.035, r_fore, (1.2, 1.0, 0.5)))
        for k, off in enumerate((-1.5, -0.5, 0.5, 1.5)):
            base = palm_end + side * off * 0.022
            tip = base + hd * (0.06 - abs(off) * 0.008) + Vector((0, 0, -0.004))
            parts.append(('cap', base, tip, 0.016))
        tb = Wr + hd * 0.03 + side * 0.035
        parts.append(('cap', tb, tb + (hd * 0.5 + side).normalized() * 0.05, 0.018))
    return meta('arm', parts, m)


def torso(m, shoulder=(-0.06, 0.0, 1.0)):
    S = Vector(shoulder)
    return meta('torso', [
        ('ell', S + Vector((-0.17, 0.02, -0.18)), 0.16, (0.9, 0.6, 1.4)),
        ('ball', S + Vector((-0.2, 0.02, 0.17)), 0.09),
    ], m)


def render(name):
    sc = bpy.context.scene
    sc.render.filepath = f'{OUT}/{name}.png'
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f'[{name}] {round(time.time() - t, 1)}s')


# ── Scenes ───────────────────────────────────────────────────────────────
def scene_spasticity():
    reset(); backdrop(); lights()
    clay, blue, steel = mat('clay', CLAY), mat('blue', BLUE, rough=0.32, coat=0.5), mat('steel', STEEL, rough=0.35, metal=0.6)
    # Support block and resting arm (elbow ~90°, forearm forward)
    box((0.05, 0.02, 0.38), (0.5, 0.36, 0.06), mat('block', srgb('E2E6EC'), rough=0.7), bevel=0.02)
    S, E, Wr = (-0.22, 0.12, 0.56), (0.0, 0.08, 0.455), (0.2, -0.12, 0.45)
    arm(S, E, Wr, clay, hand='mitten')
    # Tendon tapper: housing + probe pressing at the distal biceps tendon
    contact = Vector((-0.035, 0.07, 0.505))
    box(contact + Vector((-0.02, 0.0, 0.2)), (0.07, 0.07, 0.14), steel, bevel=0.012)
    cyl(contact + Vector((-0.02, 0, 0.13)), contact + Vector((0, 0, 0.012)), 0.011, blue)
    sphere(contact + Vector((0, 0, 0.01)), 0.016, blue)
    torus(contact + Vector((0, 0, 0.002)), 0.035, 0.0035, mat('glow', BLUE, emit=2.5), rot=(0, 0, 0))
    # Ultrasound probe resting on the forearm
    box((0.07, -0.02, 0.5), (0.05, 0.022, 0.06), clay, bevel=0.01, rot=(0, math.radians(8), math.radians(-40)))
    camera((0.85, -1.3, 1.05), (0.0, 0.02, 0.52), lens=58)
    render('spasticity')


def scene_directional():
    reset(); backdrop(); lights()
    clay, blue = mat('clay', CLAY), mat('blue', BLUE, rough=0.32, coat=0.5)
    light_blue = mat('lb', srgb('9EC0EC'), rough=0.4)
    S, E, Wr = (-0.3, 0.15, 0.62), (-0.08, 0.05, 0.58), (0.14, -0.05, 0.56)
    arm(S, E, Wr, clay, hand='fist')
    hand = Vector((0.19, -0.075, 0.56))
    cyl(hand + Vector((0, 0, -0.16)), hand + Vector((0, 0, -0.03)), 0.018, mat('st', STEEL, rough=0.35, metal=0.6))
    box(hand + Vector((0, 0, -0.2)), (0.14, 0.14, 0.05), mat('plate', srgb('E2E6EC'), rough=0.7), bevel=0.015)
    radii = [0.17, 0.15, 0.12, 0.09, 0.105, 0.14, 0.16, 0.18]
    for k in range(8):
        a = math.radians(90 - k * 45)
        d = Vector((math.cos(a), math.sin(a), 0))
        weak = k in (5, 6)
        arrow(hand + d * 0.07, hand + d * (0.07 + radii[k]), 0.0065, light_blue if weak else blue)
    # Vulnerable zone wedge
    import bmesh
    me = bpy.data.meshes.new('wedge'); bm = bmesh.new()
    c = bm.verts.new(hand + Vector((0, 0, -0.004)))
    ring = []
    for i in range(25):
        a = math.radians(90 - 225 - 45 * (i / 24))
        ring.append(bm.verts.new(hand + Vector((math.cos(a) * 0.26, math.sin(a) * 0.26, -0.004))))
    for i in range(24):
        bm.faces.new((c, ring[i], ring[i + 1]))
    bm.to_mesh(me)
    wo = bpy.data.objects.new('wedge', me); bpy.context.collection.objects.link(wo)
    assign(wo, mat('zone', BLUE, rough=0.5, alpha=0.28))
    torus(hand + Vector((0, 0, -0.004)), 0.26, 0.002, mat('ring', STEEL, rough=0.5))
    camera((0.6, -1.2, 1.45), (0.02, 0.04, 0.54), lens=48)
    render('directional_emg')


def scene_exo():
    reset(); backdrop(); lights()
    clay = mat('clay', CLAY)
    shell = mat('shell', srgb('FFFFFF'), rough=0.25, coat=0.6)
    blue = mat('blue', BLUE, rough=0.3, coat=0.5)
    steel = mat('steel', STEEL, rough=0.3, metal=0.7)
    S, E, Wr = (-0.25, 0.1, 0.72), (-0.05, 0.02, 0.5), (0.18, -0.08, 0.6)
    arm(S, E, Wr, clay, hand='mitten')
    Sv, Ev, Wv = Vector(S), Vector(E), Vector(Wr)
    # Cuffs (open rings) on upper arm and forearm
    for a, b in ((Sv, Ev), (Ev, Wv)):
        mid = a.lerp(b, 0.55)
        d = (b - a).normalized()
        bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.082, depth=0.08, location=mid, end_fill_type='NOTHING')
        c = bpy.context.object
        c.rotation_mode = 'QUATERNION'
        c.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
        sol = c.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = 0.014
        bev = c.modifiers.new('bev', 'BEVEL'); bev.width = 0.004; bev.segments = 3
        smooth(c); assign(c, shell)
    # Links along the outside of the arm
    side = Vector((0, -0.105, 0))
    cyl(Sv + side + Vector((0.02, 0, -0.02)), Ev + side, 0.011, steel)
    cyl(Ev + side, Wv + side + Vector((-0.03, 0, 0.01)), 0.011, steel)
    # The single actuator at the elbow
    n = (Sv - Ev).cross(Wv - Ev).normalized()
    cyl(Ev + side * 0.7 - n * 0.0, Ev + side * 1.45, 0.045, blue)
    torus(Ev + side * 1.45, 0.03, 0.006, shell, rot=(math.radians(90), 0, 0))
    sphere(Ev + side * 1.47, 0.012, shell)
    camera((0.55, -1.25, 1.0), (-0.03, 0.03, 0.6), lens=55)
    render('exoskeleton')


def scene_vr():
    reset(); backdrop(); lights()
    clay = mat('clay', CLAY)
    blue = mat('blue', BLUE, rough=0.3, coat=0.5)
    glow = mat('glow', BLUE, emit=3.0)
    S, E, Wr = (-0.35, 0.2, 0.5), (-0.13, 0.05, 0.48), (0.08, -0.02, 0.56)
    arm(S, E, Wr, clay, hand='open', hand_dir=(1, -0.15, -0.25))
    tips = Vector((0.24, -0.05, 0.53))
    for i, R in enumerate((0.05, 0.085, 0.12)):
        torus(tips + Vector((0, 0, -0.03 - i * 0.004)), R, 0.0035 - i * 0.0007, glow if i == 0 else blue,
              rot=(math.radians(10), 0, 0))
    # Rhythm cues: a row of bars, one lit
    for k in range(7):
        h = [0.05, 0.08, 0.12, 0.08, 0.05, 0.1, 0.07][k]
        x = -0.2 + k * 0.06
        box((x, 0.32, 0.2 + h / 2), (0.032, 0.032, h), glow if k == 2 else mat(f'b{k}', srgb('D6E4F7'), rough=0.5), bevel=0.008)
    camera((0.6, -1.1, 0.95), (0.02, 0.06, 0.42), lens=50)
    render('vr_rehab')


def scene_aih():
    reset(); backdrop(); lights()
    clay = mat('clay', CLAY)
    blue = mat('blue', BLUE, rough=0.3, coat=0.5)
    pale = mat('pale', srgb('D6E4F7'), rough=0.5)
    steel = mat('steel', STEEL, rough=0.3, metal=0.7)
    # Robotic manipulandum: base, column, handle
    box((0.12, 0.05, 0.12), (0.34, 0.28, 0.24), mat('base', srgb('FFFFFF'), rough=0.3, coat=0.5), bevel=0.03)
    cyl((0.15, 0.0, 0.24), (0.15, 0.0, 0.44), 0.03, steel)
    S, E, Wr = (-0.35, 0.18, 0.62), (-0.12, 0.08, 0.47), (0.1, 0.0, 0.47)
    arm(S, E, Wr, clay, hand='fist')
    sphere((0.15, 0.0, 0.46), 0.03, blue)
    # Intermittent cycles: a segmented ring (blue = hypoxia episodes)
    import bmesh
    for k in range(10):
        a0 = math.radians(k * 36 + 4); a1 = math.radians(k * 36 + 32)
        bpy.ops.mesh.primitive_torus_add(location=(0, 0, 0), major_radius=0.34, minor_radius=0.012,
                                         major_segments=96, minor_segments=16)
        t = bpy.context.object
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
        for v in t.data.vertices:
            ang = math.atan2(v.co.y, v.co.x) % (2 * math.pi)
            v.select = not (a0 <= ang <= a1)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='VERT'); bpy.ops.object.mode_set(mode='OBJECT')
        t.location = (0.12, 0.05, 0.004)
        t.rotation_euler = (0, 0, 0)
        assign(smooth(t), blue if k % 2 == 0 else pale)
    camera((0.85, -1.55, 1.25), (0.0, 0.08, 0.36), lens=46)
    render('aih')


def scene_cortical():
    reset(); backdrop(); lights()
    clay = mat('clay', CLAY)
    blue = mat('blue', BLUE, rough=0.3, coat=0.5)
    glow = mat('glow', BLUE, emit=4.0)
    pale = mat('pale', srgb('D6E4F7'), rough=0.5)
    head_c = Vector((0.0, 0.05, 0.6))
    sx, sy, sz = 0.115, 0.135, 0.14
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=head_c, segments=96, ring_count=48)
    h = bpy.context.object; h.scale = (sx, sy, sz); bpy.ops.object.transform_apply(scale=True)
    assign(smooth(h), clay)
    cyl(head_c + Vector((0, 0.01, -0.1)), head_c + Vector((0, 0.02, -0.25)), 0.055, clay)
    meta('shoulders', [('ell', head_c + Vector((0, 0.02, -0.33)), 0.2, (1.5, 0.7, 0.42))], clay)
    # Optode grid on the scalp; a cluster over the left motor area lights up
    for i in range(-3, 4):
        for j in range(-2, 4):
            th = math.radians(17 * j)          # front-back
            ph = math.radians(17 * i)          # left-right
            u = Vector((math.sin(ph), -math.sin(th) * math.cos(ph), math.cos(th) * math.cos(ph)))
            p = head_c + Vector((u.x * sx, u.y * sy, u.z * sz)) * 1.03
            lit = (i in (-2, -1)) and (j in (0, 1))
            sphere(p, 0.0105, glow if lit else (blue if (i + j) % 3 == 0 else pale))
    camera((0.62, -1.0, 0.95), (0.0, 0.05, 0.52), lens=56)
    render('cortical')


SCENES = {
    'spasticity': scene_spasticity, 'directional': scene_directional, 'exo': scene_exo,
    'vr': scene_vr, 'aih': scene_aih, 'cortical': scene_cortical,
}
for k, fn in SCENES.items():
    if SCENE in ('all', k):
        fn()
