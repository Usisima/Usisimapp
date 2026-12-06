# Genera un humano articulado tipo maniquí: esqueleto completo con dedos (3 falanges)
# y una malla rígida por hueso, con esferas en las articulaciones.
# Uso: blender -b --python scripts/articulated-human.py -- assets/articulated-human.blend
import os
import sys
import bpy
from mathutils import Vector, Quaternion

out = sys.argv[sys.argv.index("--") + 1]

bpy.ops.wm.read_factory_settings(use_empty=True)

mat = bpy.data.materials.new("Maniqui")
mat.diffuse_color = (0.82, 0.68, 0.55, 1.0)
mat_joint = bpy.data.materials.new("Articulacion")
mat_joint.diffuse_color = (0.35, 0.3, 0.28, 1.0)

# ---------------------------------------------------------------- huesos
# (nombre, cabeza, cola, padre, forma, rx, ry, radio_articulación, bola_en_punta)
# forma: "cyl" (cilindro), "elip" (elipsoide) o None (hueso sin malla)
BONES = []


def bone(name, head, tail, parent, shape, rx=0.0, ry=None, joint=0.0, tip=False):
    BONES.append((name, Vector(head), Vector(tail), parent, shape, rx, ry or rx, joint, tip))


# Cuerpo central (z arriba, mira hacia -Y, ~1.8 m)
bone("pelvis", (0, 0, 0.95), (0, 0, 1.08), None, "elip", 0.16, 0.11)
bone("spine", (0, 0, 1.08), (0, 0, 1.25), "pelvis", "elip", 0.14, 0.10)
bone("chest", (0, 0, 1.25), (0, 0, 1.47), "spine", "elip", 0.18, 0.11)
bone("neck", (0, 0, 1.47), (0, 0, 1.56), "chest", "cyl", 0.045, joint=0.05)
bone("head", (0, 0, 1.56), (0, 0, 1.80), "neck", "elip", 0.095, 0.11)

# Dedos: (nombre, y del nudillo, longitudes de falanges, radio)
FINGERS = [
    ("index", -0.03, (0.038, 0.024, 0.020), 0.0085),
    ("middle", -0.01, (0.042, 0.027, 0.021), 0.0088),
    ("ring", 0.01, (0.039, 0.025, 0.020), 0.0083),
    ("pinky", 0.03, (0.030, 0.020, 0.018), 0.0075),
]

for s, suf in ((1, ".L"), (-1, ".R")):
    # Piernas
    bone("thigh" + suf, (s * 0.1, 0, 0.95), (s * 0.1, 0, 0.52), "pelvis", "cyl", 0.07, joint=0.078)
    bone("shin" + suf, (s * 0.1, 0, 0.52), (s * 0.1, 0, 0.09), "thigh" + suf, "cyl", 0.05, joint=0.062)
    bone("foot" + suf, (s * 0.1, 0.02, 0.07), (s * 0.1, -0.17, 0.03), "shin" + suf, "elip", 0.045, 0.035, joint=0.05)

    # Brazos (pose en T)
    z = 1.44
    bone("clavicle" + suf, (s * 0.03, 0, z), (s * 0.19, 0, z), "chest", None)
    bone("upperarm" + suf, (s * 0.19, 0, z), (s * 0.46, 0, z), "clavicle" + suf, "cyl", 0.045, joint=0.058)
    bone("forearm" + suf, (s * 0.46, 0, z), (s * 0.71, 0, z), "upperarm" + suf, "cyl", 0.037, joint=0.046)
    bone("hand" + suf, (s * 0.71, 0, z), (s * 0.80, 0, z), "forearm" + suf, "elip", 0.047, 0.018, joint=0.032)

    # Pulgar
    pts = [(0.725, -0.025, z - 0.008), (0.76, -0.055, z - 0.012), (0.785, -0.072, z - 0.012), (0.807, -0.083, z - 0.012)]
    radii = [0.012, 0.0100, 0.0092]
    parent = "hand" + suf
    for i in range(3):
        a, b = pts[i], pts[i + 1]
        name = f"thumb.{i + 1}{suf}"
        bone(name, (s * a[0], a[1], a[2]), (s * b[0], b[1], b[2]), parent, "cyl", radii[i],
             joint=radii[i] * 1.12, tip=(i == 2))
        parent = name

    # Resto de dedos
    for fname, y, lengths, r in FINGERS:
        x = 0.795
        parent = "hand" + suf
        for i, L in enumerate(lengths):
            name = f"{fname}.{i + 1}{suf}"
            ri = r * (1 - 0.08 * i)
            bone(name, (s * x, y, z), (s * (x + L), y, z), parent, "cyl", ri, joint=ri * 1.12, tip=(i == 2))
            parent = name
            x += L

# ---------------------------------------------------------------- esqueleto
arm_data = bpy.data.armatures.new("Esqueleto")
arm = bpy.data.objects.new("Esqueleto", arm_data)
bpy.context.scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
eb = arm_data.edit_bones
for name, h, t, parent, *_ in BONES:
    b = eb.new(name)
    b.head, b.tail = h, t
    if parent:
        b.parent = eb[parent]
        b.use_connect = (eb[parent].tail - h).length < 1e-6
# Roll coherente: el eje Z local de cada hueso apunta hacia arriba (o adelante en verticales)
bpy.ops.armature.select_all(action="SELECT")
bpy.ops.armature.calculate_roll(type="GLOBAL_POS_Z")
for b in eb:
    if abs((b.tail - b.head).normalized().z) > 0.9:
        b.roll = 0.0
bpy.ops.object.mode_set(mode="OBJECT")
arm_data.display_type = "STICK"

# ---------------------------------------------------------------- malla
Z = Vector((0, 0, 1))


def orient(d):
    """Rota Z local hacia d; en huesos verticales sin giro para mantener X/Y del mundo."""
    d = d.normalized()
    if d.dot(Z) > 0.999:
        return Quaternion()
    if d.dot(Z) < -0.999:
        return Quaternion((1, 0, 0), 3.14159265)
    return d.to_track_quat("Z", "Y")


pieces = []


def add_piece(ob, group, material):
    ob.data.materials.append(material)
    vg = ob.vertex_groups.new(name=group)
    vg.add(range(len(ob.data.vertices)), 1.0, "REPLACE")
    pieces.append(ob)


def sphere(center, r, group, small):
    seg, rings = (12, 6) if small else (20, 10)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=r, location=center)
    add_piece(bpy.context.object, group, mat_joint)


for name, h, t, parent, shape, rx, ry, joint, tip in BONES:
    if not shape:
        continue
    small = rx < 0.02
    mid, d = (h + t) / 2, t - h
    if shape == "cyl":
        bpy.ops.mesh.primitive_cylinder_add(vertices=10 if small else 16, radius=1, depth=1, location=mid)
        ob = bpy.context.object
        ob.scale = (rx, ry, d.length)
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1, location=mid)
        ob = bpy.context.object
        ob.scale = (rx, ry, d.length / 2)
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = orient(d)
    add_piece(ob, name, mat)
    # La esfera de la articulación se mueve con el hueso hijo
    if joint:
        sphere(h, joint, name, small)
    if tip:
        sphere(t, rx, name, small)

bpy.ops.object.select_all(action="DESELECT")
for ob in pieces:
    ob.select_set(True)
bpy.context.view_layer.objects.active = pieces[0]
bpy.ops.object.join()
body = bpy.context.object
body.name = "Humano"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.shade_smooth()

body.parent = arm
mod = body.modifiers.new("Esqueleto", "ARMATURE")
mod.object = arm

bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out))
print("Guardado:", out, "| huesos:", len(BONES), "| vertices:", len(body.data.vertices))
