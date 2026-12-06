# Maniquí "toon": cabeza esférica grande, cuerpo fino, manos grandes tipo guante con puño
# y botas grandes con vuelta. Malla anatómica de MPFB + esqueleto completo (dedos incluidos).
# Requiere la extensión MPFB.
# Uso: blender -b --python scripts/toon-base.py -- assets/toon-hombre.blend hombre [default|game_engine]
#      blender -b --python scripts/toon-base.py -- assets/toon-mujer.blend mujer [default|game_engine]
# default: 163 huesos (cara, metacarpos, dedos de los pies). game_engine: 53 huesos, para la app.
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService

args = sys.argv[sys.argv.index("--") + 1:]
out = args[0]
mujer = len(args) > 1 and args[1] == "mujer"
RIG = args[2] if len(args) > 2 else "default"
LOW = "lowpoly" in args[3:]  # estilo low poly: pocas caras y sombreado plano
SEG, RSEG = (12, 6) if LOW else (48, 16)  # segmentos de toroides (puños y vueltas)
GAME = RIG == "game_engine"
# muneca: proporciones de la figura estilizada (cabeza grande y redondeada de cara plana,
# cuerpo fino, manos y pies pequeños), sin guantes ni botas
MUNECA = "muneca" in args[3:]
if MUNECA:
    mujer = True

bpy.ops.wm.read_factory_settings(use_empty=True)
objs = bpy.context.scene.collection.objects

# ---------------------------------------------------------------- cuerpo base
macros = TargetService.get_default_macro_info_dict()
if MUNECA:
    macros.update(gender=0.0, age=0.5, muscle=0.45, weight=0.3, height=0.5, proportions=0.5, cupsize=0.2)
elif mujer:
    macros.update(gender=0.0, age=0.5, muscle=0.45, weight=0.35, height=0.5, proportions=0.7, cupsize=0.6)
else:
    macros.update(gender=1.0, age=0.5, muscle=0.5, weight=0.35, height=0.5, proportions=0.7)
body = HumanService.create_human(macro_detail_dict=macros, feet_on_ground=True)
body.name = "Toon"
rig = HumanService.add_builtin_rig(body, RIG, import_weights=True)
rig.name = "Esqueleto"
BONES = rig.data.bones

# ---------------------------------------------------------------- proporciones
ARM = (0.72, 1.1, 0.72)
HAND = (1.75, 1.75, 1.75)
FOOT = (1.5, 1.5, 1.5)
SCALE = {
    "neck01": (0.75, 1.0, 0.75), "neck02": (0.75, 1.0, 0.75), "neck03": (0.75, 1.0, 0.75),
    "spine01": (0.85, 1, 0.85), "spine02": (0.80, 1, 0.82), "spine03": (0.72 if mujer else 0.80, 1, 0.80),
    "spine04": (0.80, 1, 0.82), "spine05": (0.90 if mujer else 0.82, 1, 0.85),
    "pelvis": (1.0 if mujer else 0.85, 1, 0.9),
    "breast": (0.9, 0.9, 0.9) if mujer else (0.6, 0.6, 0.6),
    "clavicle": (0.9, 0.85, 0.9), "shoulder01": (0.7, 0.9, 0.7),
    "upperarm01": ARM, "upperarm02": ARM, "lowerarm01": ARM, "lowerarm02": ARM,
    "wrist": HAND, "metacarpal": HAND, "finger": HAND,
    "upperleg01": (0.78, 1.18, 0.78), "upperleg02": (0.75, 1.18, 0.75),
    "lowerleg01": (0.72, 1.18, 0.72), "lowerleg02": (0.72, 1.18, 0.72),
    "foot": FOOT, "toe": FOOT,
}
if MUNECA:  # mismas proporciones que scripts/doll-human.py (la cabeza se sustituye aparte)
    ARM, HAND, FOOT = (0.68, 1.0, 0.68), (0.82, 0.82, 0.82), (0.85, 0.85, 0.85)
    SCALE = {
        "neck01": (0.75, 0.45, 0.75), "neck02": (0.75, 0.45, 0.75), "neck03": (0.75, 0.45, 0.75),
        "spine01": (0.80, 1, 0.85), "spine02": (0.80, 1, 0.85), "spine03": (0.80, 1, 0.85),
        "spine04": (0.82, 1, 0.85), "spine05": (0.85, 1, 0.88),
        "breast": (0.6, 0.6, 0.6), "clavicle": (0.85, 0.80, 0.85), "shoulder01": (0.75, 0.85, 0.75),
        "upperarm01": ARM, "upperarm02": ARM, "lowerarm01": ARM, "lowerarm02": ARM,
        "wrist": HAND, "metacarpal": HAND, "finger": HAND,
        "pelvis": (0.85, 1, 0.85),
        "upperleg01": (0.72, 1, 0.72), "upperleg02": (0.72, 1, 0.72),
        "lowerleg01": (0.70, 1, 0.70), "lowerleg02": (0.70, 1, 0.70),
        "foot": FOOT, "toe": FOOT,
    }


# El esqueleto game_engine usa otros nombres: se traducen a los del default
GAME_ROLE = {"neck_01": "neck01", "spine_01": "spine03", "spine_02": "spine02", "spine_03": "spine01",
             "pelvis": "pelvis", "clavicle": "clavicle", "upperarm": "upperarm01", "lowerarm": "lowerarm01",
             "hand": "wrist", "thigh": "upperleg01", "calf": "lowerleg01", "foot": "foot", "ball": "toe"}


def bn(role, side=""):
    """Nombre de hueso según el esqueleto: bn('lowerarm02', 'L') -> lowerarm02.L o lowerarm_l."""
    if not GAME:
        return f"{role}.{side}" if side else role
    g = {"neck03": "neck_01", "lowerarm02": "lowerarm", "wrist": "hand", "foot": "foot",
         "lowerleg01": "calf", "lowerleg02": "calf", "toe1-1": "ball", "toe3-1": "ball"}[role]
    return f"{g}_{side.lower()}" if side else g


def scale_for(name):
    if GAME:
        if name.startswith(("index", "middle", "ring", "pinky", "thumb")):
            return HAND
        base = name[:-2] if name.endswith(("_l", "_r")) else name
        name = GAME_ROLE.get(base, base)
    base = name.split(".")[0]
    if base in SCALE:
        return SCALE[base]
    for key in ("finger", "metacarpal", "toe"):
        if base.startswith(key):
            return SCALE[key]
    return None


face = {b.name for b in BONES["head"].children_recursive}
for b in BONES:
    if b.name not in face:
        b.inherit_scale = "NONE"
for pb in rig.pose.bones:
    s = scale_for(pb.name)
    if s:
        pb.scale = s
bpy.context.view_layer.update()

# Fijar como pose de reposo
bpy.context.view_layer.objects.active = body
body.select_set(True)
if body.data.shape_keys:
    bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
bpy.ops.object.modifier_apply(modifier=next(m.name for m in body.modifiers if m.type == "ARMATURE"))
body.select_set(False)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="POSE")
bpy.ops.pose.select_all(action="SELECT")
bpy.ops.pose.armature_apply(selected=False)
bpy.ops.object.mode_set(mode="OBJECT")
for b in BONES:
    b.inherit_scale = "FULL"


# ---------------------------------------------------------------- utilidades
def get_co(me):
    a = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get("co", a)
    return a.reshape(-1, 3)


def set_co(me, co):
    me.vertices.foreach_set("co", co.ravel())
    me.update()


def get_edges(me):
    a = np.empty(len(me.edges) * 2, dtype=np.int32)
    me.edges.foreach_get("vertices", a)
    return a.reshape(-1, 2)


def smooth(co, E, mask=None, iters=10, lam=0.5, mu=-0.53):
    n = len(co)
    deg = np.bincount(E.ravel(), minlength=n).astype(float)
    deg[deg == 0] = 1
    m = (np.ones(n) if mask is None else mask)[:, None]
    for _ in range(iters):
        for f in ((lam, mu) if mu else (lam,)):
            s = np.stack([np.bincount(E[:, 0], co[E[:, 1], k], n) + np.bincount(E[:, 1], co[E[:, 0], k], n)
                          for k in range(3)], 1)
            co = co + f * m * (s / deg[:, None] - co)
    return co


def group_sum(ob, pred):
    idx = {g.index for g in ob.vertex_groups if pred(g.name)}
    w = np.zeros(len(ob.data.vertices))
    for v in ob.data.vertices:
        for g in v.groups:
            if g.group in idx:
                w[v.index] += g.weight
    return w


def bone_head(n):
    return Vector(rig.matrix_world @ BONES[n].head_local)


def bone_tail(n):
    return Vector(rig.matrix_world @ BONES[n].tail_local)


def weigh_rigid(ob, bone):
    vg = ob.vertex_groups.new(name=bone)
    vg.add(range(len(ob.data.vertices)), 1.0, "REPLACE")


def weigh_from_bones(ob, bones):
    """Pesos por cercanía a los segmentos de unos pocos huesos (piezas pequeñas)."""
    co = get_co(ob.data)
    segs = [(n, np.array(bone_head(n)), np.array(bone_tail(n))) for n in bones]
    W = []
    for n, a, b in segs:
        ab = b - a
        t = np.clip(((co - a) @ ab) / (ab @ ab), 0, 1)
        d = np.linalg.norm(co - (a + t[:, None] * ab), axis=1)
        W.append(1 / (d + 0.01) ** 4)
    W = np.array(W)
    W /= W.sum(0)
    for (n, _, _), w in zip(segs, W):
        vg = ob.vertex_groups.new(name=n)
        for i, x in enumerate(w):
            if x > 0.01:
                vg.add([i], float(x), "REPLACE")


def weigh_from_skin(ob, region=None, k=6, smooth_iters=4, src=None):
    """Copia los pesos de la piel más cercana (solo vértices de region): la pieza sigue a la piel."""
    from mathutils.kdtree import KDTree
    src = src or body
    bco = get_co(src.data)
    idx = np.where(region)[0] if region is not None else np.arange(len(bco))
    kd = KDTree(len(idx))
    for j, i in enumerate(idx):
        kd.insert(bco[i], j)
    kd.balance()
    gname = {g.index: g.name for g in src.vertex_groups}
    names = sorted({gname[g.group] for i in idx for g in src.data.vertices[i].groups if gname[g.group] in BONES})
    col = {n: c for c, n in enumerate(names)}
    Wb = np.zeros((len(idx), len(names)))
    for j, i in enumerate(idx):
        for g in src.data.vertices[i].groups:
            n = gname[g.group]
            if n in col:
                Wb[j, col[n]] = g.weight
    oco = get_co(ob.data)
    W = np.zeros((len(oco), len(names)))
    for v, p in enumerate(oco):
        near = kd.find_n(Vector(p), k)
        w = np.array([1 / (d + 1e-4) for _, _, d in near])
        W[v] = (Wb[[j for _, j, _ in near]] * w[:, None]).sum(0) / w.sum()
    E = get_edges(ob.data)
    deg = np.bincount(E.ravel(), minlength=len(oco))[:, None].clip(1)
    for _ in range(smooth_iters):
        s = np.zeros_like(W)
        np.add.at(s, E[:, 0], W[E[:, 1]])
        np.add.at(s, E[:, 1], W[E[:, 0]])
        W = 0.5 * W + 0.5 * s / deg
    W /= W.sum(1, keepdims=True).clip(1e-9)
    for c, n in enumerate(names):
        vg = ob.vertex_groups.new(name=n)
        for v in np.where(W[:, c] > 0.01)[0]:
            vg.add([int(v)], float(W[v, c]), "REPLACE")


def oriented(ob, axis, center):
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = Vector(axis).to_track_quat("Z", "Y")
    ob.location = center
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob.select_set(False)


# ---------------------------------------------------------------- limpieza y cabeza esférica
me = body.data
bm = bmesh.new()
bm.from_mesh(me)
dl = bm.verts.layers.deform.active
vg = {g.name: g.index for g in body.vertex_groups}
head_ids = [vg[n] for n in ({"head"} | face) if n in vg]
kill = [v for v in bm.verts if v[dl].get(vg["body"], 0) < 0.5 or sum(v[dl].get(g, 0) for g in head_ids) > 0.5]
bmesh.ops.delete(bm, geom=kill, context="VERTS")
bm.to_mesh(me)
bm.free()
for m in list(body.modifiers):
    if m.type == "MASK":
        body.modifiers.remove(m)

parts = []
neck_top = bone_tail(bn("neck03"))
R = 0.19 * neck_top.z
if MUNECA:
    # Cabeza de muñeca: casi tan ancha como alta, cara redondeada y mentón algo más estrecho.
    # Alto total ~ 4,4 cabezas, como la referencia; cuello casi oculto bajo la cabeza.
    hh = neck_top.z / 3.55
    if LOW:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1)
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1)
    head = bpy.context.object
    hc = get_co(head.data)
    # Cara redondeada (convexa, sin aplanar), mejillas llenas y mentón suave más estrecho.
    low = np.clip(-hc[:, 2], 0, 1)
    taper = 1 - 0.22 * low ** 1.6
    x = hc[:, 0] * 0.49 * hh * taper
    y = hc[:, 1] * 0.48 * hh * (1 - 0.10 * low ** 1.6)
    z = hc[:, 2] * 0.5 * hh
    set_co(head.data, np.stack([x, y, z], 1) + np.array(neck_top + Vector((0, 0.03 * hh, 0.36 * hh))))
elif LOW:
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=R,
                                          location=neck_top + Vector((0, 0.01, R * 0.72)))
else:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=R,
                                     location=neck_top + Vector((0, 0.01, R * 0.72)))
head = bpy.context.object
weigh_rigid(head, "head")
parts.append(head)

# Manos-guante: alisar uñas y nudillos
hand_w = group_sum(body, lambda n: n.startswith(("wrist", "metacarpal", "finger", "hand_", "index", "middle", "ring", "pinky", "thumb")))
co = smooth(get_co(me), get_edges(me), np.clip(hand_w * 1.5, 0, 1), iters=15)
set_co(me, co)

# Puños de los guantes: rodete en la muñeca
forearm = group_sum(body, lambda n: n.startswith(("lowerarm02", "lowerarm_")))
for s in ("" if MUNECA else "LR"):
    a, b = bone_head(bn("lowerarm02", s)), bone_tail(bn("lowerarm02", s))
    axis = (b - a).normalized()
    ring = co[(forearm > 0.5) & (np.abs((co - np.array(b)) @ np.array(axis)) < 0.03)]
    r = np.max(np.linalg.norm(np.cross(ring - np.array(b), np.array(axis)), axis=1)) if len(ring) else 0.03
    bpy.ops.mesh.primitive_torus_add(major_segments=SEG, minor_segments=RSEG, major_radius=r * 1.7,
                                     minor_radius=r * 0.75)
    cuff = bpy.context.object
    cuff.scale = (1, 1, 1.5)
    oriented(cuff, axis, b - axis * 0.02)
    side_x = 1 if s == "L" else -1
    weigh_from_skin(cuff, ((forearm + hand_w) > 0.3) & (side_x * co[:, 0] > 0))
    parts.append(cuff)

# Botas: envolvente del pie y el tobillo, remallada, con vuelta arriba
ankle = bone_head(bn("foot", "L")).z
knee = bone_head(bn("lowerleg01", "L")).z
top = ankle + 0.32 * (knee - ankle)
foot_w = group_sum(body, lambda n: n.startswith(("foot", "toe", "ball")))
leg_w = group_sum(body, lambda n: n.startswith(("lowerleg", "calf")))
nrm = np.empty(len(me.vertices) * 3)
me.vertex_normals.foreach_get("vector", nrm)
nrm = nrm.reshape(-1, 3)
sel = ((foot_w > 0.4) | ((leg_w > 0.4) & (co[:, 2] < top)))
for s, side in (() if MUNECA else ((1, "L"), (-1, "R"))):
    pts = co[sel & (s * co[:, 0] > 0)] + nrm[sel & (s * co[:, 0] > 0)] * 0.022
    bmh = bmesh.new()
    for p in pts:
        bmh.verts.new(p)
    res = bmesh.ops.convex_hull(bmh, input=bmh.verts)
    bmesh.ops.delete(bmh, geom=list({v for v in res["geom_interior"] + res["geom_unused"]
                                     if isinstance(v, bmesh.types.BMVert)}), context="VERTS")
    mb = bpy.data.meshes.new(f"Bota.{side}")
    bmh.to_mesh(mb)
    bmh.free()
    boot = bpy.data.objects.new(f"Bota.{side}", mb)
    objs.link(boot)
    rm = boot.modifiers.new("remesh", "REMESH")
    rm.mode, rm.voxel_size = "VOXEL", 0.006
    bpy.context.view_layer.objects.active = boot
    bpy.ops.object.modifier_apply(modifier="remesh")
    bc = smooth(get_co(boot.data), get_edges(boot.data), None, iters=25)
    set_co(boot.data, bc)
    dec = boot.modifiers.new("simplificar", "DECIMATE")
    target = 220 if LOW else 2500
    dec.ratio = target / max(target, len(boot.data.vertices))
    bpy.ops.object.modifier_apply(modifier="simplificar")
    bc = get_co(boot.data)
    weigh_from_skin(boot, ((foot_w + leg_w) > 0.3) & (s * co[:, 0] > 0), smooth_iters=1)
    parts.append(boot)
    # vuelta de la bota
    # vuelta de la bota: en el borde superior real de esta bota, con sus mismos pesos
    bz = bc[:, 2].max()
    band = bc[np.abs(bc[:, 2] - (bz - 0.02)) < 0.012]
    cx, cy = band[:, 0].mean(), band[:, 1].mean()
    rb = np.max(np.hypot(band[:, 0] - cx, band[:, 1] - cy))
    bpy.ops.mesh.primitive_torus_add(major_segments=SEG, minor_segments=RSEG, major_radius=rb * 1.0,
                                     minor_radius=0.027, location=(cx, cy, bz - 0.02))
    roll = bpy.context.object
    roll.scale = (1, 1, 1.6)
    bpy.ops.object.transform_apply(scale=True)
    weigh_from_skin(roll, src=boot, smooth_iters=0)
    parts.append(roll)

# ---------------------------------------------------------------- low poly: simplificar el cuerpo
if LOW:
    # Simplificado uniforme y moderado: facetas visibles sin perder dedos ni volumen
    dec = body.modifiers.new("lowpoly", "DECIMATE")
    dec.ratio = 0.25
    dec.use_symmetry, dec.symmetry_axis = True, "X"
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.modifier_move_to_index(modifier="lowpoly", index=0)
    bpy.ops.object.modifier_apply(modifier="lowpoly")
# ---------------------------------------------------------------- unir, material y contorno
for p in parts:
    p.select_set(True)
body.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
for g in list(body.vertex_groups):
    if g.name not in BONES:
        body.vertex_groups.remove(g)
color = (0.89, 0.66, 0.53, 1) if MUNECA else (0.62, 0.62, 0.62, 1)  # piel de la referencia / gris
mat = bpy.data.materials.new("Piel" if MUNECA else "Gris")
p = mat.node_tree.nodes.get("Principled BSDF") if mat.node_tree else None
if p:
    p.inputs["Base Color"].default_value = color
    p.inputs["Roughness"].default_value = 0.6
mat.diffuse_color = color
body.data.materials.clear()
body.data.materials.append(mat)
for poly in body.data.polygons:
    poly.material_index = 0
    poly.use_smooth = not LOW
# Al alargar las piernas los pies bajaron del suelo: subir todo hasta apoyar en z = 0
lift = -get_co(body.data)[:, 2].min()
bpy.ops.object.select_all(action="DESELECT")
body.parent = None
for ob in (rig, body):
    ob.location.z += lift
    ob.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
body.parent = rig
if not any(m.type == "ARMATURE" for m in body.modifiers):
    body.modifiers.new("Esqueleto", "ARMATURE").object = rig

scene = bpy.context.scene
scene.render.engine = "CYCLES"  # Freestyle con Workbench cuelga Blender en este equipo
scene.render.use_freestyle = True
scene.render.line_thickness = 1.6
fs = bpy.context.view_layer.freestyle_settings
ls = fs.linesets[0] if len(fs.linesets) else fs.linesets.new("Contorno")
ls.select_by_visibility = True
ls.select_silhouette = ls.select_border = ls.select_crease = True
if ls.linestyle is None:
    ls.linestyle = bpy.data.linestyles.new("Linea")
ls.linestyle.color = (0.05, 0.05, 0.05)
ls.linestyle.thickness = 2.0

bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out))
zs = get_co(body.data)[:, 2]
print("Guardado:", out, "| huesos:", len(BONES), "| alto:", round(zs.max() - zs.min(), 3))
