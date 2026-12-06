# Limpia los pesos del modelo y le crea animaciones articuladas.
# Uso: blender -b <original.blend> --python scripts/prepare-model.py -- <salida.blend>
#
# Ejes del modelo: +X = izquierda del personaje, -Y = frente, +Z = arriba.
import math
import sys

import bpy
from mathutils import Euler

out = sys.argv[sys.argv.index("--") + 1]
arm = bpy.data.objects["Armature"]
mesh = bpy.data.objects["Cube"]

# ---------------------------------------------------------------- pesos
# Modificadores Armature sin objeto: no hacen nada
for m in list(mesh.modifiers):
    if m.type == "ARMATURE" and m.object is None:
        mesh.modifiers.remove(m)

groups = mesh.vertex_groups
# El hueso de control IK no debe deformar: su peso pasa al pie
for side in ("L", "R"):
    src, dst = groups.get(f"hellikk.{side}"), groups.get(f"foot.{side}")
    if src and dst:
        for v in mesh.data.vertices:
            for g in v.groups:
                if g.group == src.index and g.weight > 0:
                    dst.add([v.index], g.weight, "ADD")
        groups.remove(src)

# Grupos sin hueso (restos de un esqueleto anterior)
bone_names = {b.name for b in arm.data.bones}
for g in list(groups):
    if g.name not in bone_names:
        groups.remove(g)

# Vértices del eje de simetría: el espejo les duplicaría cada peso .L como .R
# y pasarían de 4 huesos. En el centro no deben depender de un lado.
mirror = next((m for m in mesh.modifiers if m.type == "MIRROR"), None)
# El espejo funde un vértice con su reflejo si están a menos de merge_threshold
center = (mirror.merge_threshold / 2 if mirror and mirror.use_mirror_merge else 0) + 1e-4
print("CENTRO: umbral", center)
for v in mesh.data.vertices:
    if abs(v.co.x) <= center:
        side = [groups[g.group] for g in v.groups if groups[g.group].name[-2:] in (".L", ".R")]
        if len(side) < len(v.groups):  # solo si le quedan huesos centrales
            for g in side:
                g.remove([v.index])


# ---------------------------------------------------------------- hombro / axila
# El costado del torso bajo la axila seguía al brazo (pesos de 0.2 a 0.9), así
# que al levantarlo se estiraba medio torso. Aquí el peso del brazo se desvanece
# con la distancia a su eje y lo que sobra pasa al pecho; después se suaviza.
def smoothstep(e0, e1, x):
    t = min(1.0, max(0.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


to_arm = arm.matrix_world.inverted() @ mesh.matrix_world
ua_bone = arm.data.bones["upperarm.L"]
head = ua_bone.head_local
axis = (ua_bone.tail_local - head).normalized()
length = ua_bone.length
ARM_R_IN, ARM_R_OUT = 0.15, 0.26  # radio del brazo cerca del hombro, medido en la malla

g_ua, g_ch, g_ktf = groups["upperarm.L"], groups["chest"], groups["KTF.L"]


def weight(v, g):
    return next((x.weight for x in v.groups if x.group == g.index), 0.0)


def set_weight(v, g, w):
    if w > 1e-4:
        g.add([v.index], w, "REPLACE")
    else:
        g.remove([v.index])


region = []
for v in mesh.data.vertices:
    p = to_arm @ v.co
    if p.x < 0.05:
        continue
    q = p - head
    t = q.dot(axis) / length
    r = (q - q.dot(axis) * axis).length
    if -0.25 < t < 0.65 and r < 0.6:
        region.append(v.index)
    if 0.05 < t < 0.6:
        w = weight(v, g_ua)
        keep = w * (1 - smoothstep(ARM_R_IN, ARM_R_OUT, r))
        if w - keep > 1e-4:
            set_weight(v, g_ua, keep)
            set_weight(v, g_ch, weight(v, g_ch) + (w - keep))

# Suavizado laplaciano solo en la zona del hombro
neighbors = {i: set() for i in region}
for e in mesh.data.edges:
    a, b = e.vertices
    if a in neighbors and b in neighbors:
        neighbors[a].add(b)
        neighbors[b].add(a)
verts = mesh.data.vertices
for _ in range(3):
    for g in (g_ua, g_ktf, g_ch):
        cur = {i: weight(verts[i], g) for i in region}
        for i in region:
            if neighbors[i]:
                avg = sum(cur[n] for n in neighbors[i]) / len(neighbors[i])
                set_weight(verts[i], g, 0.5 * cur[i] + 0.5 * avg)

# Las dos mitades del espejo no están soldadas en el centro: si la clavícula
# moviera vértices junto al eje, cada mitad iría a su lado y se abriría una grieta.
for v in mesh.data.vertices:
    x = (to_arm @ v.co).x
    if x < 0.14:
        w = weight(v, g_ktf)
        keep = w * smoothstep(0.03, 0.14, x)
        if w - keep > 1e-4:
            set_weight(v, g_ktf, keep)
            set_weight(v, g_ch, weight(v, g_ch) + (w - keep))
print(f"HOMBRO: {len(region)} vértices reajustados")

for b in arm.data.bones:
    if b.name.startswith("hellikk"):
        b.use_deform = False

bpy.ops.object.mode_set(mode="OBJECT") if bpy.context.object else None
bpy.context.view_layer.objects.active = mesh
for ob in bpy.data.objects:
    ob.select_set(ob is mesh)
bpy.ops.object.vertex_group_clean(group_select_mode="ALL", limit=0.01)
bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)

counts = [sum(1 for g in v.groups if g.weight > 0) for v in mesh.data.vertices]
print(f"PESOS: max {max(counts)} huesos por vértice, {counts.count(0)} vértices sin peso")

# ---------------------------------------------------------------- animación
# El IK de las piernas anularía la animación de caminar
for pb in arm.pose.bones:
    for c in pb.constraints:
        if c.type == "IK":
            c.mute = True

scene = bpy.context.scene
scene.render.fps = 30


def rot(x=0.0, y=0.0, z=0.0):
    """Rotación en grados, expresada con los ejes del modelo."""
    return Euler((math.radians(x), math.radians(y), math.radians(z)), "XYZ").to_matrix()


def local_quat(bone_name, r):
    m = arm.data.bones[bone_name].matrix_local.to_3x3()
    return (m.inverted() @ r @ m).to_quaternion()


def sides(pose, name, x=0.0, y=0.0, z=0.0, mirror=True):
    """Aplica a .L tal cual y a .R reflejado (Y y Z cambian de signo)."""
    pose[f"{name}.L"] = (x, y, z)
    pose[f"{name}.R"] = (x, -y, -z) if mirror else (x, y, z)


S = lambda t, k=1.0, p=0.0: math.sin(2 * math.pi * (k * t + p))


def idle(t):
    p = {"chest": (1.5 * S(t), 0, 0), "head": (-1.5 * S(t, 1, 0.15), 0, 1.5 * S(t, 0.5))}
    sides(p, "upperarm", 2 * S(t), 2 + 2 * S(t), 0)
    sides(p, "lowerarm", 0, 4, 0)
    return p


def wave(t):
    p = {"chest": (0, -3, 0), "head": (0, -4, 4)}
    p["KTF.R"] = (0, 22, 0)  # la clavícula sube con el brazo
    p["upperarm.R"] = (0, 108, 0)
    p["lowerarm.R"] = (0, 5 + 25 * S(t, 2), 0)
    p["upperarm.L"] = (0, 3, 0)
    return p


def walk(t):
    leg = 25 * S(t)
    p = {
        "upperleg.L": (-leg, 0, 0),
        "upperleg.R": (leg, 0, 0),
        "lowerleg.L": (8 + 30 * max(0.0, S(t, 1, 0.2)), 0, 0),
        "lowerleg.R": (8 + 30 * max(0.0, -S(t, 1, 0.2)), 0, 0),
        "upperarm.L": (0.8 * leg, 5, 0),
        "upperarm.R": (-0.8 * leg, -5, 0),
        "chest": (3, 0, 5 * S(t)),
        "head": (0, 0, -4 * S(t)),
    }
    sides(p, "lowerarm", -15, 0, 0, mirror=False)
    return p


def dance(t):
    sway = S(t)
    bounce = abs(S(t))
    p = {
        "upperarm.L": (0, -90 + 15 * sway, 0),
        "upperarm.R": (0, 90 + 15 * sway, 0),
        "chest": (0, 8 * sway, 6 * S(t, 1, 0.25)),
        "hip": (0, 0, 10 * S(t, 1, 0.25)),
        "head": (0, -8 * sway, 0),
    }
    sides(p, "KTF", 0, -20 + 4 * sway, 0)
    sides(p, "lowerarm", 0, -25 + 15 * sway, 0)
    sides(p, "upperleg", -12 * bounce, 0, 0, mirror=False)
    sides(p, "lowerleg", 24 * bounce, 0, 0, mirror=False)
    return p


anims = [("Reposo", idle, 3.0), ("Saludar", wave, 2.0), ("Caminar", walk, 1.2), ("Bailar", dance, 2.0)]

if arm.animation_data is None:
    arm.animation_data_create()

for name, fn, seconds in anims:
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    arm.animation_data.action = act

    frames = round(seconds * scene.render.fps)
    used = set()
    for f in range(0, frames + 1, 2):
        pose = fn(f / frames)
        for bone, angles in pose.items():
            pb = arm.pose.bones[bone]
            pb.rotation_quaternion = local_quat(bone, rot(*angles))
            pb.keyframe_insert("rotation_quaternion", frame=f + 1)
            used.add(bone)

    track = arm.animation_data.nla_tracks.new()
    track.name = name
    track.strips.new(name, 1, act)
    track.mute = True
    arm.animation_data.action = None
    print(f"ANIM {name}: {frames} frames, {len(used)} huesos")

for pb in arm.pose.bones:
    pb.rotation_quaternion = (1, 0, 0, 0)

bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
print("Guardado:", out)
