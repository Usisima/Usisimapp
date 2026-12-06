# Añade al maniquí toon (esqueleto game_engine) las animaciones que usa la app
# (Reposo, Saludar, Caminar, Bailar) y lo exporta a .glb.
# Uso: blender -b assets/toon-hombre-game.blend --python scripts/toon-export.py -- public/models/toon-hombre.glb
import math
import os
import sys

import bpy
from mathutils import Euler, Quaternion, Vector

out = sys.argv[sys.argv.index("--") + 1]
arm = bpy.data.objects["Esqueleto"]
mesh = bpy.data.objects["Toon"]
scene = bpy.context.scene
scene.render.fps = 30

# Brazos en pose A: ángulo del brazo bajo la horizontal en reposo
d = arm.data.bones["upperarm_l"].tail_local - arm.data.bones["upperarm_l"].head_local
ALPHA = math.degrees(math.atan2(-d.z, d.x))
DOWN = 72 - ALPHA  # cuánto bajar desde la pose A para dejar los brazos junto al cuerpo


def bdir(a, b=None):
    ba = arm.data.bones[a]
    return ((arm.data.bones[b].head_local if b else ba.tail_local) - ba.head_local).normalized()


# En la pose de reposo de MPFB el codo viene doblado hacia delante y la mano sigue al antebrazo.
# Cada gesto parte de un brazo recto: antebrazo alineado con el brazo y mano con el antebrazo.
STRAIGHT, HANDFIX = {}, {}
for s in "lr":
    up = bdir(f"upperarm_{s}")
    sf = bdir(f"lowerarm_{s}").rotation_difference(up).to_matrix()
    STRAIGHT[s] = sf
    HANDFIX[s] = bdir(f"hand_{s}", f"middle_01_{s}").rotation_difference(sf.inverted() @ up).to_matrix()


def rot(x=0.0, y=0.0, z=0.0):
    """Rotación en grados con los ejes del modelo (+X izquierda del personaje, -Y frente, +Z arriba)."""
    return Euler((math.radians(x), math.radians(y), math.radians(z)), "XYZ").to_matrix()


def local_quat(bone, r):
    m = arm.data.bones[bone].matrix_local.to_3x3()
    return (m.inverted() @ r @ m).to_quaternion()


def sides(pose, name, x=0.0, y=0.0, z=0.0, mirror=True):
    """A _l tal cual y a _r reflejado (Y y Z cambian de signo)."""
    pose[f"{name}_l"] = (x, y, z)
    pose[f"{name}_r"] = (x, -y, -z) if mirror else (x, y, z)


S = lambda t, k=1.0, p=0.0: math.sin(2 * math.pi * (k * t + p))
FINGERS = ("index", "middle", "ring", "pinky")


def relaxed_hands(p, curl=15.0):
    """Dedos flexionados hacia la palma (giro en el eje de bisagra local del hueso)."""
    for f in FINGERS:
        for i in (1, 2, 3):
            for s in "lr":
                p[f"{f}_0{i}_{s}"] = ("curl", curl * (1.3 if i == 2 else 1.0))


def idle(t):
    p = {"spine_03": (1.5 * S(t), 0, 0), "head": (-2 * S(t, 1, 0.15), 0, 2 * S(t, 0.5))}
    sides(p, "upperarm", 2 * S(t), DOWN + 2 * S(t), 0)
    sides(p, "lowerarm", -10, 0, 0, mirror=False)
    relaxed_hands(p)
    return p


def wave(t, up=22, fore=60):
    p = {"spine_03": (0, -3, 0), "head": (0, -5, 5)}
    p["clavicle_r"] = (0, 15, 0)
    p["upperarm_r"] = (0, ALPHA + up, 0)  # brazo abierto: la mano queda al lado de la cabeza
    p["lowerarm_r"] = (0, fore - 22 * abs(S(t)), 0)  # vaivén hacia fuera, nunca hacia la cabeza
    p["hand_r"] = (0, 0, 10 * S(t, 2))
    p["upperarm_l"] = (0, DOWN, 0)
    p["lowerarm_l"] = (-8, 0, 0)
    relaxed_hands(p)
    for f in FINGERS:  # mano abierta al saludar
        for i in (1, 2, 3):
            p[f"{f}_0{i}_r"] = ("curl", 0.0)
    return p


def walk(t):
    leg = 25 * S(t)
    p = {
        "thigh_l": (-leg, 0, 0), "thigh_r": (leg, 0, 0),
        "calf_l": (8 + 30 * max(0.0, S(t, 1, 0.2)), 0, 0),
        "calf_r": (8 + 30 * max(0.0, -S(t, 1, 0.2)), 0, 0),
        "upperarm_l": (0.8 * leg, DOWN, 0), "upperarm_r": (-0.8 * leg, -DOWN, 0),
        "pelvis": (0, 0, -4 * S(t)),
        "spine_03": (3, 0, 5 * S(t)), "head": (0, 0, -4 * S(t)),
    }
    sides(p, "lowerarm", -15, 0, 0, mirror=False)
    # El pie compensa muslo y gemelo para apoyar plano (y despega un poco al final del paso)
    for s in "lr":
        p[f"foot_{s}"] = (-(p[f"thigh_{s}"][0] + p[f"calf_{s}"][0]) * 0.85, 0, 0)
    relaxed_hands(p, 20)
    return p


def dance(t, up=12, fore=45):
    sway, bounce = S(t), abs(S(t))
    p = {
        "upperarm_l": (0, -(ALPHA + up) + 10 * sway, 0),
        "upperarm_r": (0, (ALPHA + up) + 10 * sway, 0),
        "spine_03": (0, 8 * sway, 6 * S(t, 1, 0.25)),
        "pelvis": (0, 0, 10 * S(t, 1, 0.25)),
        "head": (0, -8 * sway, 0),
    }
    sides(p, "clavicle", 0, -15 + 4 * sway, 0)
    sides(p, "lowerarm", 0, -fore + 12 * sway, 0)
    relaxed_hands(p, 10)
    sides(p, "thigh", -12 * bounce, 0, 0, mirror=False)
    sides(p, "calf", 24 * bounce, 0, 0, mirror=False)
    sides(p, "foot", -12 * bounce, 0, 0, mirror=False)  # pies planos al flexionar
    return p


# Esfera de la cabeza (vértices pesados al hueso head) para comprobar que las manos no la atraviesan
hg = mesh.vertex_groups["head"].index
hv = [mesh.matrix_world @ v.co for v in mesh.data.vertices
      if any(g.group == hg and g.weight > 0.99 for g in v.groups)]
HEAD_C = sum(hv, Vector()) / len(hv)
HEAD_R = max((p - HEAD_C).length for p in hv)
HEAD_OFF = arm.data.bones["head"].matrix_local.inverted() @ (arm.matrix_world.inverted() @ HEAD_C)
HAND_BONES = [b.name for b in arm.data.bones
              if b.name.startswith(("hand_", "index", "middle", "ring", "pinky", "thumb", "lowerarm_"))]
MARGIN = 0.05  # grosor de dedos y guante


def head_clearance():
    hc = arm.matrix_world @ (arm.pose.bones["head"].matrix @ HEAD_OFF)
    worst, who = 1e9, None
    for n in HAND_BONES:
        pb = arm.pose.bones[n]
        for p in (pb.head, pb.tail, (pb.head + pb.tail) / 2):
            c = ((arm.matrix_world @ p) - hc).length - HEAD_R - MARGIN
            if c < worst:
                worst, who = c, (n, tuple(round(x, 2) for x in (arm.matrix_world @ p)), tuple(round(x, 2) for x in hc))
    head_clearance.who = who
    return worst


from functools import partial

# Variantes de más expresiva a más contenida: se usa la primera en la que las manos no tocan la cabeza
WAVES = [partial(wave, up=u, fore=f) for u in (22, 15, 10, 5, 0, -5) for f in (60, 50, 40, 30)]
DANCES = [partial(dance, up=u, fore=f) for u in (12, 5, 0, -5, -10) for f in (45, 35, 25)]
anims = [("Reposo", [idle], 3.0), ("Saludar", WAVES, 2.0), ("Caminar", [walk], 1.2), ("Bailar", DANCES, 2.0)]


def full_pose(fn, tt):
    pose = fn(tt)
    for s in "lr":  # brazo siempre recto de base, aunque el gesto no lo mueva
        pose.setdefault(f"lowerarm_{s}", (0, 0, 0))
        pose.setdefault(f"hand_{s}", (0, 0, 0))
    return pose


def apply_pose(pose):
    for bone, angles in pose.items():
        pb = arm.pose.bones[bone]
        if angles[0] == "curl":
            q = Quaternion((1, 0, 0), math.radians(angles[1]))
        else:
            r = rot(*angles)
            if bone.startswith("lowerarm_"):
                r = r @ STRAIGHT[bone[-1]]
            elif bone.startswith("hand_"):
                r = r @ HANDFIX[bone[-1]]
            q = local_quat(bone, r)
        pb.rotation_quaternion = q


def reset_pose():
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1, 0, 0, 0)


def clearance_of(fn, frames):
    worst = 1e9
    for f in range(0, frames + 1, 2):
        reset_pose()
        apply_pose(full_pose(fn, f / frames))
        bpy.context.view_layer.update()
        worst = min(worst, head_clearance())
    return worst
if arm.animation_data is None:
    arm.animation_data_create()
for name, variants, seconds in anims:
    frames = round(seconds * scene.render.fps)
    fn = next((v for v in variants if clearance_of(v, frames) >= 0.03), variants[-1])
    if len(variants) > 1:
        print(f"ANIM {name}: variante {variants.index(fn) + 1}/{len(variants)} {fn.keywords}")
    reset_pose()
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    arm.animation_data.action = act
    for f in range(0, frames + 1, 2):
        reset_pose()
        pose = full_pose(fn, f / frames)
        apply_pose(pose)
        for bone in pose:
            arm.pose.bones[bone].keyframe_insert("rotation_quaternion", frame=f + 1)
    # Verificación sobre la animación ya grabada (con interpolación entre claves)
    worst, who = 1e9, None
    for f in range(1, frames + 2):
        scene.frame_set(f)
        c = head_clearance()
        if c < worst:
            worst, who = c, (f, head_clearance.who)
    print(f"ANIM {name}: holgura mínima mano-cabeza {worst * 100:.1f} cm" + ("  << CHOQUE " + str(who) if worst < 0 else ""))
    track = arm.animation_data.nla_tracks.new()
    track.name = name
    track.strips.new(name, 1, act)
    track.mute = True
    arm.animation_data.action = None
for pb in arm.pose.bones:
    pb.rotation_quaternion = (1, 0, 0, 0)

# Máximo 4 huesos por vértice (lo que admite glTF sin extensiones)
bpy.context.view_layer.objects.active = mesh
for ob in bpy.data.objects:
    ob.select_set(ob is mesh)
bpy.ops.object.vertex_group_clean(group_select_mode="ALL", limit=0.01)
bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)

for ob in bpy.data.objects:
    ob.select_set(ob.type in {"MESH", "ARMATURE"})
bpy.ops.export_scene.gltf(
    filepath=os.path.abspath(out),
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_animations=True,
    export_skins=True,
    export_animation_mode="ACTIONS",
)
print("Exportado:", out, "| alfa brazos:", round(ALPHA, 1), "| vertices:", len(mesh.data.vertices))
