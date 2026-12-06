# Viste y estiliza el humano de proporciones muñeca (assets/doll-human.blend):
# cara plana con ojos de punto y nariz mínima, melena bob con raya al medio,
# blusa, chaqueta con solapas, falda lápiz con cinturón, botines y colores.
# Todo queda pesado al mismo esqueleto: se mueve con él.
# Uso: blender -b --python scripts/doll-character.py -- assets/doll-human.blend assets/doll-character.blend
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

src, out = sys.argv[sys.argv.index("--") + 1:][:2]
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(src))
scene = bpy.context.scene
coll = scene.collection.objects
body = bpy.data.objects["Humano"]
rig = bpy.data.objects["Esqueleto"]
BONES = rig.data.bones


def bhead(n):
    return np.array(rig.matrix_world @ BONES[n].head_local)


HIP_Z = bhead("upperleg01.L")[2]
KNEE_Z = bhead("lowerleg01.L")[2]
ANKLE_Z = bhead("foot.L")[2]
NECK_Z = bhead("neck01")[2]
CHEST_Z = bhead("spine01")[2] - 0.02
WAIST_Z = bhead("spine03")[2] + 0.03
HEM_Z = HIP_Z - 0.055
SKIRT_BOTTOM = KNEE_Z + 0.005
BOOT_TOP = ANKLE_Z + 0.38 * (KNEE_Z - ANKLE_Z)


# ---------------------------------------------------------------- utilidades
def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c]


def material(name, hexcol, rough=0.7, metal=0.0):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    lin = srgb(hexcol)
    p = m.node_tree.nodes.get("Principled BSDF") if m.node_tree else None
    if p:
        p.inputs["Base Color"].default_value = (*lin, 1)
        p.inputs["Roughness"].default_value = rough
        p.inputs["Metallic"].default_value = metal
    m.diffuse_color = (*lin, 1)
    m.roughness, m.metallic = rough, metal
    return m


MAT = {
    "skin": material("Piel", "#F2D5BF", 0.6),
    "eyes": material("Ojos", "#1C1816", 0.3),
    "hair": material("Pelo", "#2B1C15", 0.55),
    "blouse": material("Blusa", "#F1E6D2", 0.7),
    "jacket": material("Chaqueta", "#B99C79", 0.8),
    "skirt": material("Falda", "#4E5D3E", 0.8),
    "boots": material("Botines", "#4A3024", 0.5),
    "belt": material("Cinturon", "#4A3024", 0.5),
    "gold": material("Hebilla", "#C9A25A", 0.35, 1.0),
    "button": material("Botones", "#2A211C", 0.4),
}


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


def get_normals(me):
    a = np.empty(len(me.vertices) * 3)
    me.vertex_normals.foreach_get("vector", a)
    return a.reshape(-1, 3)


def polys(me):
    return [list(p.vertices) for p in me.polygons]


def bvh_of(co, me):
    return BVHTree.FromPolygons([tuple(c) for c in co], polys(me))


def smooth(co, E, mask=None, iters=10, lam=0.5, mu=-0.53):
    """Laplaciano (mu=0) o Taubin (mu<0, sin encoger) restringido por mask."""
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


def weight_table(ob):
    names = [g.name for g in ob.vertex_groups]
    W = np.zeros((len(ob.data.vertices), len(names)), dtype=np.float32)
    for v in ob.data.vertices:
        for g in v.groups:
            W[v.index, g.group] = g.weight
    return names, W


face_bones = {b.name for b in BONES["head"].children_recursive}
bone_names = [b.name for b in BONES]
CAT = {
    "head": {"head"} | face_bones,
    "neck": {"neck01", "neck02", "neck03"},
    "torso": {"root", "spine01", "spine02", "spine03", "spine04", "spine05", "breast.L", "breast.R",
              "clavicle.L", "clavicle.R", "shoulder01.L", "shoulder01.R", "pelvis.L", "pelvis.R"},
    "arm": {f"{p}.{s}" for p in ("upperarm01", "upperarm02", "lowerarm01", "lowerarm02") for s in "LR"},
    "hand": {n for n in bone_names if n.startswith(("wrist", "metacarpal", "finger"))},
    "leg": {f"{p}.{s}" for p in ("upperleg01", "upperleg02", "lowerleg01", "lowerleg02") for s in "LR"},
    "foot": {n for n in bone_names if n.startswith(("foot", "toe"))},
}


def cats(names, W):
    return {c: W[:, [i for i, n in enumerate(names) if n in s]].sum(1) for c, s in CAT.items()}


def finish(ob, mat, thickness=0.0, subsurf=0):
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.parent = rig
    mod = ob.modifiers.new("Esqueleto", "ARMATURE")
    mod.object = rig
    if thickness:
        s = ob.modifiers.new("Grosor", "SOLIDIFY")
        s.thickness, s.offset = thickness, 1.0
    if subsurf:
        s = ob.modifiers.new("Suavizado", "SUBSURF")
        s.levels, s.render_levels = subsurf, subsurf


def rigid(ob, bone):
    vg = ob.vertex_groups.new(name=bone)
    vg.add(range(len(ob.data.vertices)), 1.0, "REPLACE")


def transfer_weights(dst, src_ob, smooth_iters=0):
    """Pesos de la superficie más cercana de src_ob, opcionalmente suavizados sobre dst."""
    names, W = weight_table(src_ob)
    sco = get_co(src_ob.data)
    sp = polys(src_ob.data)
    tree = bvh_of(sco, src_ob.data)
    dco = get_co(dst.data)
    Wd = np.zeros((len(dco), len(names)), dtype=np.float32)
    for i, p in enumerate(dco):
        loc, _, fi, _ = tree.find_nearest(Vector(p))
        vs = sp[fi]
        d = np.linalg.norm(sco[vs] - np.array(loc), axis=1) + 1e-5
        w = (1 / d) / (1 / d).sum()
        Wd[i] = (W[vs] * w[:, None]).sum(0)
    if smooth_iters:
        E = get_edges(dst.data)
        n = len(dco)
        deg = np.bincount(E.ravel(), minlength=n).astype(np.float32)[:, None]
        deg[deg == 0] = 1
        for _ in range(smooth_iters):
            s = np.zeros_like(Wd)
            np.add.at(s, E[:, 0], Wd[E[:, 1]])
            np.add.at(s, E[:, 1], Wd[E[:, 0]])
            Wd = 0.5 * Wd + 0.5 * s / deg
    keep = [j for j, nm in enumerate(names) if nm in BONES]
    Wd = Wd[:, keep]
    kn = [names[j] for j in keep]
    top = np.argsort(-Wd, 1)[:, :4]
    groups = {}
    for i in range(len(dco)):
        ws = Wd[i, top[i]]
        tot = ws.sum()
        if tot <= 0:
            continue
        for j, w in zip(top[i], ws / tot):
            if w > 0.01:
                g = groups.get(j) or groups.setdefault(j, dst.vertex_groups.new(name=kn[j]))
                g.add([i], float(w), "REPLACE")


def smooth_boundary(ob, co, iters):
    """Alisa los bordes abiertos (escotes, puños, aberturas) a lo largo del propio borde."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    nb = {}
    for v in bm.verts:
        if v.is_boundary:
            ns = [e.other_vert(v).index for e in v.link_edges if e.is_boundary]
            if len(ns) == 2:
                nb[v.index] = ns
    bm.free()
    if not nb:
        return co
    idx = np.array(list(nb.keys()))
    nbs = np.array(list(nb.values()))
    for _ in range(iters):
        co[idx] = 0.5 * co[idx] + 0.25 * (co[nbs[:, 0]] + co[nbs[:, 1]])
    return co


def enforce_gap(co, tree, gap):
    for i, p in enumerate(co):
        loc, nrm, _, _ = tree.find_nearest(Vector(p))
        if loc is None:
            continue
        sd = (Vector(p) - loc).dot(nrm)
        if sd < gap:
            co[i] = np.array(Vector(p) + nrm * (gap - sd))
    return co


def new_object(name, verts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    coll.link(ob)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    return ob


def loft(name, rings):
    nt = len(rings[0])
    faces = [(r * nt + i, r * nt + (i + 1) % nt, (r + 1) * nt + (i + 1) % nt, (r + 1) * nt + i)
             for r in range(len(rings) - 1) for i in range(nt)]
    return new_object(name, np.concatenate(rings), faces)


def placed_blob(name, center, normal, size, mat, bone=None, src=None, kind="sphere"):
    """Pieza pequeña orientada a la superficie: botón, ojo, nariz, solapa de bolsillo."""
    if kind == "sphere":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1)
    else:
        bpy.ops.mesh.primitive_cube_add(size=2)
        bpy.ops.object.modifier_add(type="BEVEL")
        bpy.context.object.modifiers[-1].width = 0.3
        bpy.context.object.modifiers[-1].segments = 3
        bpy.ops.object.modifier_apply(modifier=bpy.context.object.modifiers[-1].name)
    ob = bpy.context.object
    ob.name = name
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = Vector(normal).to_track_quat("Z", "Y")
    ob.scale = size
    ob.location = Vector(center)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if bone:
        rigid(ob, bone)
    else:
        transfer_weights(ob, src)
    finish(ob, mat)
    return ob


# ---------------------------------------------------------------- limpieza
# Fuera la geometría auxiliar de MakeHuman (ropa de ajuste, dientes, ojos...)
me = body.data
bm = bmesh.new()
bm.from_mesh(me)
dl = bm.verts.layers.deform.active
gi = body.vertex_groups["body"].index
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v[dl].get(gi, 0) < 0.5], context="VERTS")
bm.to_mesh(me)
bm.free()
for m in list(body.modifiers):
    if m.type == "MASK":
        body.modifiers.remove(m)

# ---------------------------------------------------------------- cara plana
# Se quita el frente de la cara (nariz, labios, cuencas y la bolsa de la boca), se rellena
# con malla nueva y se proyecta sobre un elipsoide ajustado al contorno: cara lisa de muñeca.
co = get_co(me)
names, W = weight_table(body)
C_ = cats(names, W)
hw = C_["head"]
hv = hw > 0.6
hmin, hmax = co[hv].min(0), co[hv].max(0)
HC, HR = (hmin + hmax) / 2, (hmax - hmin) / 2
HH = hmax[2] - hmin[2]
ears = W[:, names.index("ears")] if "ears" in names else np.zeros(len(co))
front = (HC[1] - co[:, 1]) / HR[1]
mask = np.clip((front - 0.15) / 0.35, 0, 1) * np.clip((hw - 0.5) / 0.4, 0, 1) * (1 - np.clip(ears * 3, 0, 1))

bm = bmesh.new()
bm.from_mesh(me)
bm.verts.ensure_lookup_table()
mlay = bm.verts.layers.float.new("mask")
for v in bm.verts:
    v[mlay] = mask[v.index]
bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(mask[v.index] > 0.45 for v in f.verts)], context="FACES")
# Islas sueltas que quedan dentro de la cabeza (bolsa de la boca...): fuera
seen, comps = set(), []
for v in bm.verts:
    if v in seen:
        continue
    comp, stack = [], [v]
    seen.add(v)
    while stack:
        x = stack.pop()
        comp.append(x)
        for e in x.link_edges:
            o = e.other_vert(x)
            if o not in seen:
                seen.add(o)
                stack.append(o)
    comps.append(comp)
comps.sort(key=len, reverse=True)
bmesh.ops.delete(bm, geom=[v for c in comps[1:] for v in c], context="VERTS")
ring_co = [v.co.copy() for v in bm.verts if v.is_boundary]
ftag = bm.faces.layers.int.new("fill")
res = bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False,
                              edges=[e for e in bm.edges if e.is_boundary])
for f in res["geom"]:
    if isinstance(f, bmesh.types.BMFace):
        f[ftag] = 1
for _ in range(3):  # densificar el relleno
    edges = [e for e in bm.edges if e.link_faces and all(f[ftag] for f in e.link_faces) and len(e.link_faces) == 2]
    bmesh.ops.subdivide_edges(bm, edges=edges, cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if f[ftag] and len(f.verts) > 4])
new_verts = [v for v in bm.verts if v.link_faces and all(f[ftag] for f in v.link_faces)]
# Elipsoide centrado en la cabeza que pasa por el contorno: A x² + B y² + C z² = 1
P = np.array([tuple(c) for c in ring_co] + [tuple(v.co) for v in bm.verts if 0.15 < v[mlay] < 0.45]) - HC
abc = np.linalg.lstsq(P ** 2, np.ones(len(P)), rcond=None)[0]


def on_ellipsoid(p):
    d = p - HC
    d /= np.linalg.norm(d)
    return HC + d / math.sqrt(abs((abc * d * d).sum()))


nv = set(new_verts)
for _ in range(60):  # relajar el relleno antes de proyectar
    for v in new_verts:
        v.co = v.co.lerp(sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges), 0.5)
for v in new_verts:
    v.co = Vector(on_ellipsoid(np.array(v.co)))
for v in bm.verts:
    if v not in nv and 0.15 < v[mlay] < 0.45:
        w = (v[mlay] - 0.15) / 0.30
        v.co = v.co.lerp(Vector(on_ellipsoid(np.array(v.co))), w)
blend = [v for v in bm.verts if v in nv or v[mlay] > 0.1]
for _ in range(10):
    for v in blend:
        if v not in nv and v.is_boundary:
            continue
        v.co = v.co.lerp(sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges), 0.3)
    for v in new_verts:
        v.co = Vector(on_ellipsoid(np.array(v.co)))
bm.verts.layers.float.remove(mlay)
bm.faces.layers.int.remove(ftag)
bm.to_mesh(me)
bm.free()
me.update()

co = get_co(me)
E = get_edges(me)
names, W = weight_table(body)
C_ = cats(names, W)
body_tree = bvh_of(co, me)
finish_body_mat = MAT["skin"]
me.materials.clear()
me.materials.append(finish_body_mat)
for p in me.polygons:
    p.material_index = 0
    p.use_smooth = True


def surface_point(x, z, tree=None):
    hit, nrm, _, _ = (tree or body_tree).ray_cast(Vector((x, HC[1] - 1.0, z)), Vector((0, 1, 0)))
    return hit, nrm


# Ojos de punto y nariz mínima
eye_z = hmax[2] - 0.63 * HH
eye_r = 0.12 * HR[0]
for s, suf in ((1, "L"), (-1, "R")):
    hit, nrm = surface_point(s * 0.33 * HR[0], eye_z)
    placed_blob(f"Ojo.{suf}", hit - nrm * eye_r * 0.12, nrm, (eye_r, eye_r * 1.08, eye_r * 0.32), MAT["eyes"], "head")
hit, nrm = surface_point(0, eye_z - 0.11 * HH)
placed_blob("Nariz", hit - nrm * 0.004, nrm, (0.012 * HH, 0.02 * HH, 0.012 * HH), MAT["skin"], "head")

# ---------------------------------------------------------------- pelo (bob)
NT, NP, NZ = 96, 22, 12
th = np.arange(NT) / NT * 2 * math.pi           # 0 = frente (-Y)
thd = (th + math.pi) % (2 * math.pi) - math.pi  # en [-pi, pi)
phis = np.linspace(0, math.pi / 2, NP)
center = Vector((0, HC[1] + 0.05 * HR[1], HC[2] + 0.05 * HH))
R = np.zeros((NP, NT))
for a, ph in enumerate(phis):
    for b, t in enumerate(th):
        d = Vector((math.sin(ph) * math.sin(t), -math.sin(ph) * math.cos(t), math.cos(ph)))
        hit, _, _, dist = body_tree.ray_cast(center, d)
        R[a, b] = dist if hit else (R[a - 1, b] if a else HR[2])
    k = np.array([1, 2, 3, 2, 1], float)
    k /= k.sum()
    R[a] = np.convolve(np.r_[R[a, -2:], R[a], R[a, :2]], k, "valid")
R += 0.024 + 0.010 * np.cos(phis)[:, None]
part = 0.006 * np.exp(-(thd / 0.06) ** 2)[None, :] * np.clip(1 - phis / math.radians(50), 0, 1)[:, None]
R -= part
R[0] = R[0].mean()
hair_bottom = hmin[2] + 0.02 * HH
# Filas: casquete (por ángulo polar) y cortina recta hasta la mandíbula
rows = [("dome", ph, R[a]) for a, ph in enumerate(phis)]
for t in np.linspace(0, 1, NZ)[1:]:
    rr = R[-1] * (1 + 0.05 * math.sin(math.pi * t * 0.8) - 0.10 * max(0.0, (t - 0.8) / 0.2) ** 2)
    rows.append(("curtain", center.z + (hair_bottom - center.z) * t, rr))
row_phi = list(phis) + [math.pi / 2 + 0.01 * k for k in range(1, NZ)]


def hair_point(r, t):
    kind, v, rad_row = rows[r]
    rad = np.interp(t % (2 * math.pi), th, rad_row, period=2 * math.pi)
    if kind == "dome":
        return (rad * math.sin(v) * math.sin(t), center.y - rad * math.sin(v) * math.cos(t),
                center.z + rad * math.cos(v))
    return (rad * math.sin(t), center.y - rad * math.cos(t), v)


def open_angle(ph):
    a0, a1 = math.radians(74), math.radians(102)
    if ph <= a0:
        return 0.0
    return math.radians(52) * math.sqrt(min(1.0, (ph - a0) / (a1 - a0)))


def vid(r, i):  # vértice 0 = coronilla
    return 0 if r == 0 else 1 + (r - 1) * NT + i % NT


faces = []
for r in range(len(rows) - 1):
    ph = 0.5 * (row_phi[r] + row_phi[r + 1])
    for i in range(NT):
        tc = abs(((th[i] + math.pi / NT) + math.pi) % (2 * math.pi) - math.pi)
        if tc < open_angle(ph):
            continue
        if r == 0:
            faces.append((0, vid(1, i), vid(1, i + 1)))
        else:
            faces.append((vid(r, i), vid(r, i + 1), vid(r + 1, i + 1), vid(r + 1, i)))
# El borde de la cara se ajusta a la curva exacta de la abertura (sin escalones)
edge_count = {}
for f in faces:
    for a, b in zip(f, f[1:] + f[:1]):
        k = (min(a, b), max(a, b))
        edge_count[k] = edge_count.get(k, 0) + 1
border = {v for e, n in edge_count.items() if n == 1 for v in e}
last = len(rows) - 1
verts = [hair_point(0, 0.0)]
for r in range(1, len(rows)):
    for i in range(NT):
        t = th[i]
        if vid(r, i) in border and r != last:
            t = math.copysign(open_angle(row_phi[r]), thd[i])
        verts.append(hair_point(r, t))
hair = new_object("Pelo", verts, faces)
rigid(hair, "head")
finish(hair, MAT["hair"], thickness=0.012, subsurf=1)


# ---------------------------------------------------------------- capas sacadas del cuerpo
def shell(name, keep_face, offset, smooth_iters, gap, mat, thickness, extra=None, cut=None, edge_iters=15):
    me = body.data.copy()
    ob = bpy.data.objects.new(name, me)
    coll.link(ob)
    for g in body.vertex_groups:
        ob.vertex_groups.new(name=g.name)
    bm = bmesh.new()
    bm.from_mesh(me)
    dele = []
    for f in bm.faces:
        idx = [v.index for v in f.verts]
        c = np.array(f.calc_center_median())
        if not keep_face(idx, c) or (cut and cut(c)):
            dele.append(f)
    bmesh.ops.delete(bm, geom=dele, context="FACES")
    bm.to_mesh(me)
    bm.free()
    c = get_co(me)
    c = smooth(c, get_edges(me), None, iters=smooth_iters)
    set_co(me, c)
    c = c + get_normals(me) * offset
    if extra:
        c = extra(c, ob)
    c = smooth_boundary(ob, c, edge_iters)
    c = enforce_gap(c, body_tree, gap)
    set_co(me, c)
    finish(ob, mat, thickness)
    return ob


def avg(cat, idx):
    return C_[cat][idx].mean()


def zmin(idx):
    return co[idx, 2].min()


# Blusa: torso de la cintura al cuello, con escote en V pequeño
def blouse_keep(idx, c):
    return avg("torso", idx) > 0.6 and WAIST_Z - 0.03 < c[2] < NECK_Z + 0.01 and avg("neck", idx) + avg("head", idx) < 0.5


def blouse_cut(c):
    v = 0.03 * max(0.0, (c[2] - (NECK_Z - 0.07)) / 0.08)
    return c[1] < -0.02 and abs(c[0]) < v


blouse = shell("Blusa", blouse_keep, 0.004, 15, 0.003, MAT["blouse"], 0.003, cut=blouse_cut)

# Falda lápiz: lofting de la silueta de cadera y piernas, recta hacia la rodilla
sel = (C_["torso"] + C_["leg"]) > 0.5
band_hip = sel & (np.abs(co[:, 2] - HIP_Z) < 0.05)
cy = co[band_hip, 1].mean()
zs = np.linspace(WAIST_Z, SKIRT_BOTTOM, 28)
NTS = 72
ths = np.arange(NTS) / NTS * 2 * math.pi
env = np.zeros((len(zs), NTS))
for i, z in enumerate(zs):
    band = sel & (np.abs(co[:, 2] - z) < 0.012)
    x, y = co[band, 0], co[band, 1] - cy
    ang = np.arctan2(x, -y) % (2 * math.pi)
    rad = np.hypot(x, y)
    rb = np.zeros(NTS)
    np.maximum.at(rb, (ang / (2 * math.pi) * NTS).astype(int) % NTS, rad)
    good = rb > 0
    rb = np.interp(np.arange(NTS), np.arange(NTS)[good], rb[good], period=NTS)
    rb = np.max([np.roll(rb, s) for s in range(-3, 4)], 0)  # envolvente: máximo, no media
    env[i] = np.convolve(np.r_[rb[-1:], rb, rb[:1]], np.ones(3) / 3, "valid")
ih = int(np.argmax(env.mean(1)))
for i in range(ih + 1, len(zs)):
    t = (i - ih) / (len(zs) - 1 - ih)
    env[i] = np.maximum(env[i], env[ih] * (1 - 0.08 * t))
env += 0.009
for _ in range(3):
    env[1:-1] = 0.25 * env[:-2] + 0.5 * env[1:-1] + 0.25 * env[2:]
skirt = loft("Falda", [np.stack([env[i] * np.sin(ths), cy - env[i] * np.cos(ths), np.full(NTS, z)], 1)
                       for i, z in enumerate(zs)])
transfer_weights(skirt, body, smooth_iters=20)
finish(skirt, MAT["skirt"], 0.005)

# Cinturón con hebilla
rb = env[0] + 0.006
belt = loft("Cinturon", [np.stack([rb * np.sin(ths), cy - rb * np.cos(ths), np.full(NTS, z)], 1)
                         for z in (WAIST_Z + 0.013, WAIST_Z - 0.013)])
transfer_weights(belt, body, smooth_iters=10)
finish(belt, MAT["belt"], 0.004)
bf = Vector((0, cy - rb[0] - 0.006, WAIST_Z))
placed_blob("Hebilla", bf, (0, -1, 0), (0.016, 0.012, 0.003), MAT["gold"], src=body, kind="cube")
placed_blob("Hebilla.centro", bf + Vector((0, -0.003, 0)), (0, -1, 0), (0.009, 0.0065, 0.002), MAT["belt"],
            src=body, kind="cube")

# Botones de la blusa
blouse_tree = bvh_of(get_co(blouse.data), blouse.data)
for k in range(3):
    hit, nrm = surface_point(0, NECK_Z - 0.10 - 0.055 * k, blouse_tree)
    if hit:
        placed_blob(f"Boton.blusa.{k}", hit + nrm * 0.003, nrm, (0.0045, 0.0045, 0.002), MAT["blouse"], src=blouse)


# Chaqueta: torso, caderas y mangas hasta la muñeca; recta (sin entallar) y abierta delante
def jacket_keep(idx, c):
    return (avg("torso", idx) + avg("arm", idx) + avg("leg", idx) > 0.6 and avg("hand", idx) < 0.25
            and avg("neck", idx) + avg("head", idx) < 0.35 and zmin(idx) >= HEM_Z)


def jacket_cut(c):
    if c[1] > cy or c[2] > NECK_Z or abs(c[0]) > 0.1:
        return False
    if c[2] > WAIST_Z:
        w = 0.008 + (0.065 - 0.008) * (c[2] - WAIST_Z) / (NECK_Z - WAIST_Z)
    else:
        w = 0.008 + (0.04 - 0.008) * (WAIST_Z - c[2]) / (WAIST_Z - HEM_Z)
    return abs(c[0]) < w


def boxy(c, ob):
    n2, W2 = weight_table(ob)
    armw = cats(n2, W2)["arm"] + cats(n2, W2)["hand"]
    torso = armw < 0.3
    band = torso & (np.abs(c[:, 2] - CHEST_Z) < 0.025)
    ax = np.abs(c[band, 0]).max()
    af = (cy - c[band, 1]).max()
    ab = (c[band, 1] - cy).max()
    x, y = c[:, 0], c[:, 1] - cy
    ang = np.arctan2(y, x)
    ay = np.where(y < 0, af, ab)
    rell = 1 / np.sqrt((np.cos(ang) / ax) ** 2 + (np.sin(ang) / ay) ** 2)
    rv = np.hypot(x, y)
    k = 1 - 0.03 * np.clip((CHEST_Z - c[:, 2]) / (CHEST_Z - HEM_Z), 0, 1)
    f = np.clip((CHEST_Z - c[:, 2]) / 0.08, 0, 1) * torso
    tgt = np.maximum(rv, rell * k)
    new = rv + f * (tgt - rv)
    sc = np.where(rv > 1e-6, new / np.maximum(rv, 1e-6), 1)
    c[:, 0] = x * sc
    c[:, 1] = cy + y * sc
    c = smooth(c, get_edges(ob.data), torso.astype(float), iters=8)
    return c


jacket = shell("Chaqueta", jacket_keep, 0.016, 25, 0.015, MAT["jacket"], 0.005, extra=boxy, cut=jacket_cut)
jc = get_co(jacket.data)
for ob in (blouse, skirt, belt):
    t = BVHTree.FromPolygons([tuple(v) for v in get_co(ob.data)], polys(ob.data))
    jc = enforce_gap(jc, t, 0.007)
set_co(jacket.data, jc)
jacket_tree = bvh_of(jc, jacket.data)

# Solapas: tiras que salen del borde de la abertura y se doblan sobre el pecho
bm = bmesh.new()
bm.from_mesh(jacket.data)
edge_verts = {v.index for e in bm.edges if e.is_boundary for v in e.verts}
bm.free()
jn = get_normals(jacket.data)
for s, suf in ((1, "L"), (-1, "R")):
    vs = [i for i in edge_verts if s * jc[i, 0] > 0 and abs(jc[i, 0]) < 0.09 and jc[i, 1] < cy
          and WAIST_Z + 0.005 < jc[i, 2] < NECK_Z - 0.015]
    vs.sort(key=lambda i: jc[i, 2])
    if len(vs) < 3:
        continue
    inner, outer = [], []
    for i in vs:
        t = (jc[i, 2] - WAIST_Z) / (NECK_Z - WAIST_Z)
        w = 0.05 * math.sin(math.pi * min(1.0, t * 1.15) / 2) ** 1.2
        p = Vector(jc[i]) + Vector(jn[i]) * 0.003
        q = Vector(jc[i]) + Vector((s * w, 0.0, -0.01 * t))
        loc, nrm, _, _ = jacket_tree.find_nearest(q)
        inner.append(p)
        outer.append(loc + nrm * 0.004)
    n = len(inner)
    lap = new_object(f"Solapa.{suf}", inner + outer,
                     [(k, k + 1, n + k + 1, n + k) for k in range(n - 1)])
    transfer_weights(lap, jacket)
    finish(lap, MAT["jacket"], 0.003)

# Bolsillos con botón y botón de cierre
n2, W2 = weight_table(jacket)
band = (cats(n2, W2)["arm"] < 0.3) & (np.abs(jc[:, 2] - CHEST_Z) < 0.025)
ax = np.abs(jc[band, 0]).max()
for s, suf in ((1, "L"), (-1, "R")):
    hit, nrm = surface_point(s * 0.6 * ax, HEM_Z + 0.075, jacket_tree)
    if hit:
        placed_blob(f"Bolsillo.{suf}", hit + nrm * 0.004, nrm, (0.034, 0.011, 0.003), MAT["jacket"], src=jacket,
                    kind="cube")
        placed_blob(f"Boton.bolsillo.{suf}", hit + nrm * 0.008 + Vector((-s * 0.022, 0, 0)), nrm,
                    (0.005, 0.005, 0.0025), MAT["button"], src=jacket)
hit, nrm = surface_point(0.022, WAIST_Z - 0.005, jacket_tree)
if hit:
    placed_blob("Boton.chaqueta", hit + nrm * 0.004, nrm, (0.006, 0.006, 0.003), MAT["button"], src=jacket)


# Botines: pies y tercio inferior de la espinilla, sin dedos marcados
def boot_keep(idx, c):
    return avg("foot", idx) > 0.5 or (avg("leg", idx) + avg("foot", idx) > 0.5 and co[idx, 2].max() < BOOT_TOP)


tmp = shell("tmp_botas", boot_keep, 0.011, 20, 0.009, MAT["boots"], 0.0)
tc = get_co(tmp.data)
bpy.data.objects.remove(tmp)
for s, suf in ((1, "L"), (-1, "R")):
    bmh = bmesh.new()
    for p in tc[s * tc[:, 0] > 0]:
        bmh.verts.new(p)
    res = bmesh.ops.convex_hull(bmh, input=bmh.verts)
    bmesh.ops.delete(bmh, geom=list({v for v in res["geom_interior"] + res["geom_unused"]
                                     if isinstance(v, bmesh.types.BMVert)}), context="VERTS")
    mb = bpy.data.meshes.new(f"Botin.{suf}")
    bmh.to_mesh(mb)
    bmh.free()
    boot = bpy.data.objects.new(f"Botin.{suf}", mb)
    coll.link(boot)
    rm = boot.modifiers.new("remesh", "REMESH")
    rm.mode, rm.voxel_size = "VOXEL", 0.004
    bpy.context.view_layer.objects.active = boot
    bpy.ops.object.modifier_apply(modifier="remesh")
    c = smooth(get_co(boot.data), get_edges(boot.data), None, iters=10)
    set_co(boot.data, c)
    transfer_weights(boot, body, smooth_iters=10)
    finish(boot, MAT["boots"])

# ---------------------------------------------------------------- limpieza final
for ob in [body] + [o for o in bpy.data.objects if o.type == "MESH" and o is not body]:
    for g in list(ob.vertex_groups):
        if g.name not in BONES:
            ob.vertex_groups.remove(g)

world = scene.world or bpy.data.worlds.new("Mundo")
scene.world = world
world.color = tuple(srgb("#EFE6D6"))

bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out))
print("Guardado:", out, "| objetos:", len([o for o in bpy.data.objects if o.type == "MESH"]))
