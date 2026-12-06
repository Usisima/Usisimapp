# Muñeca estilo juguete de arcilla, modelada desde cero, con cuerpo base, esqueleto y
# varios conjuntos de ropa en capas independientes que se mueven con el mismo esqueleto.
#   Colecciones: "Base" (cuerpo, cabeza, pelo, esqueleto) y "Ropa Oficina", "Ropa Casual",
#   "Ropa Vestido". Se guarda con Oficina visible; las otras se activan con el ojo del outliner.
# Unidades: la figura mide 1.0 de alto, mira hacia -Y, pies en z = 0.
# Uso: blender -b --python scripts/muneca.py -- assets/muneca.blend [carpeta_glb]
#   Con carpeta_glb exporta muneca-base.glb, muneca-oficina.glb, muneca-casual.glb y muneca-vestido.glb
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["muneca.blend"]
out = args[0]
glb_dir = args[1] if len(args) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
COLLS = {}


def collection(name):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    COLLS[name] = c
    return c


CUR = collection("Base")


def use(name):
    global CUR
    CUR = COLLS.get(name) or collection(name)


# ---------------------------------------------------------------- materiales
def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c]


def material(name, hexcol, rough=0.6, metal=0.0, sss=0.0, strands=0.0, coat=0.0, weave=0.0, ribs=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    lin = srgb(hexcol)
    p.inputs["Base Color"].default_value = (*lin, 1)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if sss:
        p.inputs["Subsurface Weight"].default_value = sss
        p.inputs["Subsurface Radius"].default_value = (1.0, 0.45, 0.3)
        p.inputs["Subsurface Scale"].default_value = 0.01
    if coat:
        p.inputs["Coat Weight"].default_value = coat
        p.inputs["Coat Roughness"].default_value = 0.08
    if ribs:  # acanalado vertical: mismo relieve que los mechones
        strands = ribs
    if strands or weave:
        # Relieve: ruido estirado en vertical (mechones) o fino e isótropo (tejido)
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (260, 260, 9) if strands else (900, 900, 900)
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 1.0
        nz.inputs["Detail"].default_value = 6 if strands else 2
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = strands or weave
        bump.inputs["Distance"].default_value = 0.002 if strands else 0.0005
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
        nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], p.inputs["Normal"])
    m.diffuse_color = (*lin, 1)
    return m


MAT = {
    "skin": material("Piel", "#F6D3B5", 0.5, sss=0.25),
    "nose": material("Nariz", "#E7A57E", 0.5, sss=0.2),
    "eyes": material("Ojos", "#141110", 0.15, coat=1.0),
    "hair": material("Pelo", "#4B3020", 0.55, strands=0.35),
    # Oficina
    "blouse": material("Blusa", "#EFE2CC", 0.7),
    "jacket": material("Chaqueta", "#CDA77C", 0.75),
    "skirt": material("Falda", "#59633B", 0.8),
    "belt": material("Cinturon", "#3E2A1D", 0.45),
    "gold": material("Dorado", "#C9A45C", 0.3, metal=1.0),
    "btn_dark": material("Boton oscuro", "#211B18", 0.3),
    "btn_brown": material("Boton marron", "#6B4630", 0.4),
    "boots": material("Botines", "#5C3B27", 0.45, ribs=0.12),
    "sole": material("Suela", "#6F4A31", 0.6),
    # Casual
    "tee": material("Camiseta", "#E2B04A", 0.8, weave=0.15),
    "jeans": material("Vaqueros", "#4D6C94", 0.85, weave=0.3),
    "stitch": material("Costura", "#D59A4A", 0.7),
    "sneaker": material("Zapatilla", "#F3F0EA", 0.6),
    "sneaker_sole": material("Suela zapatilla", "#E1D9CB", 0.7),
    "accent": material("Detalle zapatilla", "#C65A3E", 0.5),
    # Vestido
    "dress": material("Vestido", "#8E3B3F", 0.75, weave=0.1),
    "collar": material("Cuello vestido", "#F4EEE3", 0.7),
    "socks": material("Calcetines", "#F2EEE6", 0.85, weave=0.2),
    "shoes": material("Merceditas", "#1E1A1A", 0.25, coat=0.6),
}


# ---------------------------------------------------------------- utilidades de malla
def link(ob):
    CUR.objects.link(ob)
    return ob


def add_subsurf(ob, levels):
    s = ob.modifiers.new("Suavizado", "SUBSURF")
    s.levels, s.render_levels = min(levels, 2), levels


def make_object(name, verts, faces, mat, subsurf=2, solidify=0.0, sol_offset=-1.0, merge=1e-6, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], faces)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=merge)
    bm.to_mesh(me)
    bm.free()
    me.update()
    ob = link(bpy.data.objects.new(name, me))
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = smooth
    if solidify:
        s = ob.modifiers.new("Grosor", "SOLIDIFY")
        s.thickness, s.offset = solidify, sol_offset
        s.use_even_offset = True
    if subsurf:
        add_subsurf(ob, subsurf)
    return ob


def superellipse(t, rx, ryf, ryb, p):
    """Punto de una sección redondeada; t = 0 delante (-Y), crece hacia +X."""
    s, c = math.sin(t), math.cos(t)
    x = rx * math.copysign(abs(s) ** (2 / p), s)
    ry = ryf if c > 0 else ryb
    y = -ry * math.copysign(abs(c) ** (2 / p), c)
    return x, y


def loft(rings, cap_bottom=False, cap_top=False):
    """rings: lista de abajo a arriba, cada uno con N puntos en el mismo sentido."""
    n = len(rings[0])
    verts = [tuple(p) for r in rings for p in r]
    faces = [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i)
             for r in range(len(rings) - 1) for i in range(n)]
    if cap_bottom:
        verts.append(tuple(np.mean(rings[0], 0)))
        c = len(verts) - 1
        faces += [(c, (i + 1) % n, i) for i in range(n)]
    if cap_top:
        verts.append(tuple(np.mean(rings[-1], 0)))
        c = len(verts) - 1
        o = (len(rings) - 1) * n
        faces += [(c, o + i, o + (i + 1) % n) for i in range(n)]
    return verts, faces


def section_table(table, nz, smooth=2):
    """Interpola una tabla de secciones (z, params...) a nz filas y la suaviza."""
    t = np.array(table, float)
    z = np.linspace(t[0, 0], t[-1, 0], nz)
    cols = [np.interp(z, t[:, 0], t[:, k]) for k in range(1, t.shape[1])]
    res = np.stack([z] + cols, 1)
    for _ in range(smooth):
        res[1:-1, 1:] = 0.25 * res[:-2, 1:] + 0.5 * res[1:-1, 1:] + 0.25 * res[2:, 1:]
    return res


def lofted_body(name, table, mat, n=64, p=2.4, gap=None, cap_bottom=False, cap_top=False, nz=40, cx=0.0, **kw):
    """Cuerpo por secciones (z, rx, ryf, ryb[, cy]); gap(z, rx) = semiancho de abertura frontal."""
    rows = section_table(table, nz)
    rings = []
    for z, rx, ryf, ryb, *rest in rows:
        cy = rest[0] if rest else 0.0
        t0 = 0.0
        if gap:
            w = gap(z, rx)
            t0 = math.asin(min(0.999, (min(w, rx) / rx) ** (p / 2))) if w > 0 else 0.0
        ts = np.linspace(t0, 2 * math.pi - t0, n + (1 if gap else 0), endpoint=bool(gap))
        rings.append([(*np.add(superellipse(t, rx, ryf, ryb, p), (cx, cy)), z) for t in ts])
    if gap:
        n1 = len(rings[0])
        verts = [p_ for r in rings for p_ in r]
        faces = [(r * n1 + i, r * n1 + i + 1, (r + 1) * n1 + i + 1, (r + 1) * n1 + i)
                 for r in range(len(rings) - 1) for i in range(n1 - 1)]
    else:
        verts, faces = loft(rings, cap_bottom, cap_top)
    return make_object(name, verts, faces, mat, **kw), rows


def surface_y(rows, x, z, p=2.4):
    """Y de la cara frontal de un cuerpo de secciones en (x, z)."""
    rx = np.interp(z, rows[:, 0], rows[:, 1])
    ryf = np.interp(z, rows[:, 0], rows[:, 2])
    return -ryf * max(0.0, 1 - min(1.0, abs(x) / rx) ** p) ** (1 / p)


def ellipsoid(name, center, radii, mat, rot=(0, 0, 0), seg=32, subsurf=1):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1.0)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    ob.location = center
    ob.rotation_euler = [math.radians(a) for a in rot]
    ob.scale = radii
    if subsurf:
        add_subsurf(ob, subsurf)
    return ob


def oriented(ob, normal):
    """Orienta el eje Z local según la normal, con +Z mundial hacia arriba."""
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = Vector(normal).to_track_quat("Z", "Y")
    return ob


def rounded_box(name, center, size, normal, mat):
    """Caja redondeada: size = (ancho, alto, grosor) con el grosor según la normal."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    ob.location = center
    ob.scale = size
    oriented(ob, normal)
    b = ob.modifiers.new("Bisel", "BEVEL")
    b.offset_type, b.width_pct, b.segments = "PERCENT", 45, 3
    add_subsurf(ob, 1)
    return ob


def tube(name, path, radii, mat, n=24, cap_start=True, cap_end=True, subsurf=2, solidify=0.0):
    """Tubo por una polilínea (del extremo inferior al superior); radii = (rx, ry) por punto."""
    path = [Vector(p) for p in path]
    rings = []
    for k, c in enumerate(path):
        a = (path[min(k + 1, len(path) - 1)] - path[max(k - 1, 0)]).normalized()
        yv = Vector((0, 1, 0))
        yv = (yv - a * yv.dot(a)).normalized()
        xv = yv.cross(a)
        rx, ry = radii[k]
        rings.append([tuple(c + xv * (rx * math.sin(t)) - yv * (ry * math.cos(t)))
                      for t in np.linspace(0, 2 * math.pi, n, endpoint=False)])
    verts, faces = loft(rings, cap_start, cap_end)
    return make_object(name, verts, faces, mat, subsurf=subsurf, solidify=solidify)


def polyline(points, per=6):
    """Polilínea densificada y suavizada por los puntos dados."""
    pts = [np.array(p, float) for p in points]
    res = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        for t in np.linspace(0, 1, per + 1)[1:]:
            res.append(a + (b - a) * t)
    res = np.array(res)
    for _ in range(3):
        res[1:-1] = 0.25 * res[:-2] + 0.5 * res[1:-1] + 0.25 * res[2:]
    return res


def bezier(p0, p1, p2, p3, k):
    t = np.linspace(0, 1, k)[:, None]
    p0, p1, p2, p3 = map(np.array, (p0, p1, p2, p3))
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3


def taubin(co, E, iters=10, lam=0.5, mu=-0.53):
    n = len(co)
    deg = np.bincount(E.ravel(), minlength=n).astype(float)
    deg[deg == 0] = 1
    for _ in range(iters):
        for f in (lam, mu):
            s = np.stack([np.bincount(E[:, 0], co[E[:, 1], k], n) + np.bincount(E[:, 1], co[E[:, 0], k], n)
                          for k in range(3)], 1)
            co = co + f * (s / deg[:, None] - co)
    return co


def union(name, objects, mat, voxel=0.004, smooth_iters=12, subsurf=1):
    """Fusiona piezas en una sola malla continua (remallado por vóxeles) y la alisa."""
    dg = bpy.context.evaluated_depsgraph_get()
    V, F, off = [], [], 0
    for ob in objects:
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        me.transform(ob.matrix_world)
        co = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get("co", co)
        V.append(co.reshape(-1, 3))
        F += [[i + off for i in p.vertices] for p in me.polygons]
        off += len(me.vertices)
        bpy.data.meshes.remove(me)
        bpy.data.objects.remove(ob)
    me = bpy.data.meshes.new(name + "_src")
    me.from_pydata(np.concatenate(V).tolist(), [], F)
    tmp = link(bpy.data.objects.new(name + "_src", me))
    rm = tmp.modifiers.new("Remallado", "REMESH")
    rm.mode, rm.voxel_size, rm.use_smooth_shade = "VOXEL", voxel, True
    dg = bpy.context.evaluated_depsgraph_get()
    res = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    bpy.data.objects.remove(tmp)
    bpy.data.meshes.remove(me)
    res.name = name
    co = np.empty(len(res.vertices) * 3)
    res.vertices.foreach_get("co", co)
    E = np.empty(len(res.edges) * 2, dtype=np.int64)
    res.edges.foreach_get("vertices", E)
    co = taubin(co.reshape(-1, 3), E.reshape(-1, 2), smooth_iters)
    res.vertices.foreach_set("co", co.ravel())
    res.update()
    ob = link(bpy.data.objects.new(name, res))
    res.materials.clear()
    res.materials.append(mat)
    for p in res.polygons:
        p.use_smooth = True
    if subsurf:
        add_subsurf(ob, subsurf)
    return ob


def side(p, s):
    return (s * p[0], p[1], p[2])


# ---------------------------------------------------------------- articulaciones (lado L, x > 0)
SH = np.array((0.085, 0.0, 0.712))    # hombro
EL = np.array((0.112, 0.006, 0.588))  # codo
WR = np.array((0.128, 0.0, 0.468))    # muñeca
HIP = np.array((0.034, 0.0, 0.47))
KN = np.array((0.032, -0.002, 0.27))
AN = np.array((0.032, 0.004, 0.068))
FOREARM = (WR - EL) / np.linalg.norm(WR - EL)
HAND_TIP = WR + FOREARM * 0.068
TOE = np.array((0.033, -0.045, 0.012))

# ================================================================= BASE
use("Base")

# ---------------------------------------------------------------- cabeza
HEAD_C = Vector((0, 0.004, 0.872))
HEAD_R = (0.088, 0.083, 0.098)
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=40, radius=1.0)
for v in bm.verts:
    x, y, z = v.co
    k = 1 - 0.16 * max(0.0, -z) ** 2       # barbilla redondeada y algo más estrecha
    y2 = y * (0.94 if y < 0 else 1.0)      # frente apenas más plana
    v.co = Vector((x * HEAD_R[0] * k, y2 * HEAD_R[1] * k, z * HEAD_R[2])) + HEAD_C
me = bpy.data.meshes.new("Cabeza")
bm.to_mesh(me)
head_tree = BVHTree.FromBMesh(bm)
bm.free()
head = link(bpy.data.objects.new("Cabeza", me))
me.materials.append(MAT["skin"])
for p in me.polygons:
    p.use_smooth = True
add_subsurf(head, 2)
HEAD_PARTS = [head]


def on_head(x, z):
    hit, nrm, _, _ = head_tree.ray_cast(Vector((x, -1.0, z)), Vector((0, 1, 0)))
    return hit, nrm


for s, suf in ((1, "L"), (-1, "R")):
    hit, nrm = on_head(s * 0.039, 0.861)
    HEAD_PARTS.append(oriented(ellipsoid(f"Ojo.{suf}", hit - nrm * 0.0015, (0.0165, 0.0195, 0.0065),
                                         MAT["eyes"]), nrm))
    HEAD_PARTS.append(ellipsoid(f"Oreja.{suf}", (s * 0.084, 0.006, 0.852), (0.011, 0.016, 0.02), MAT["skin"],
                                rot=(0, s * 12, 0), seg=24))
hit, nrm = on_head(0, 0.833)
HEAD_PARTS.append(oriented(ellipsoid("Nariz", hit - nrm * 0.001, (0.0032, 0.0042, 0.0025), MAT["nose"], seg=16),
                           nrm))

# ---------------------------------------------------------------- pelo
HC = Vector((0, 0.012, 0.874))
HR_X, HR_YF, HR_YB, HR_Z = 0.108, 0.100, 0.114, 0.122
HAIR_BOTTOM = 0.768
NT = 96


def hair_gap(z):
    """Ángulo de la abertura de la cara: cerrado arriba, detrás de las orejas abajo."""
    a = np.clip((0.935 - z) / (0.935 - 0.893), 0, 1)
    return 1.78 * a * a * (3 - 2 * a)


rows = [(HC.z + HR_Z * math.cos(ph), math.sin(ph)) for ph in np.linspace(0.04, math.pi / 2, 18)]
rows += [(HC.z + (HAIR_BOTTOM - HC.z) * t, 1 + 0.045 * math.sin(math.pi * t * 0.85))
         for t in np.linspace(0, 1, 13)[1:]]
rows += [(HAIR_BOTTOM + 0.004, 0.93), (HAIR_BOTTOM + 0.012, 0.86)]
rows = rows[::-1]
rings = []
for z, sc in rows:
    t0 = hair_gap(z)
    rings.append([(*np.add(superellipse(t, HR_X * sc, HR_YF * sc, HR_YB * sc, 2.2), (0, HC.y)), z)
                  for t in np.linspace(t0, 2 * math.pi - t0, NT + 1)])
n1 = NT + 1
hv = [p for r in rings for p in r] + [(0, HC.y, HC.z + HR_Z)]
hf = [(r * n1 + i, r * n1 + i + 1, (r + 1) * n1 + i + 1, (r + 1) * n1 + i)
      for r in range(len(rings) - 1) for i in range(n1 - 1)]
top = len(hv) - 1
o = (len(rings) - 1) * n1
hf += [(o + i, o + i + 1, top) for i in range(n1 - 1)]
HEAD_PARTS.append(make_object("Pelo", hv, hf, MAT["hair"], subsurf=2, solidify=0.014, merge=1e-5))


def bang_bottom(t):
    return float(np.interp(abs(t), [0.0, 0.25, 0.7, 1.2, 1.62], [0.918, 0.908, 0.889, 0.862, 0.846]))


for s, suf in ((1, "L"), (-1, "R")):
    # Flequillo: lámina sobre el casquete, abombada, con raya al medio y borde metido
    TH = np.linspace(0.02, 1.62, 34)
    grid = []
    for v in np.linspace(0, 1, 26) ** 1.3:
        row = []
        for t in (TH if s > 0 else -TH[::-1]):
            zb = bang_bottom(t)
            z = zb + (HC.z + HR_Z * 0.97 - zb) * (v ** 1.15)
            sc = math.sqrt(max(0.0, 1 - ((z - HC.z) / (HR_Z * 1.04)) ** 2)) if z > HC.z else 1.0
            u = (abs(t) - 0.02) / 1.6
            lobe = 0.020 * math.sin(math.pi * min(1, 0.10 + v * 1.25)) ** 0.8 * math.sin(
                math.pi * min(1.0, 0.12 + u * 0.98)) ** 0.7
            groove = 1 - 0.9 * math.exp(-((abs(t) - 0.02) / 0.07) ** 2)
            k = 1.05 * sc + (lobe / HR_X) * groove
            dz = 0.0
            if v < 0.14:  # borde grueso enrollado hacia la cara
                a = 1 - v / 0.14
                fade = 1 - 0.75 * u ** 2  # por los lados se funde con la melena
                k -= 0.17 * fade * (1 - math.cos(a * math.pi / 2))
                dz = 0.009 * fade * math.sin(a * math.pi / 2) ** 2
            # Delante más ceñido a la frente; en las sienes, como la melena
            yf = HR_YF * (0.9 + 0.1 * min(1.0, u * 1.3))
            x, y = superellipse(t, HR_X * k, yf * k, yf * k, 2.2)
            row.append((x, y + HC.y, z + dz))
        grid.append(row)
    nu = len(TH)
    v_ = [p for r in grid for p in r]
    f_ = [(r * nu + i, r * nu + i + 1, (r + 1) * nu + i + 1, (r + 1) * nu + i)
          for r in range(len(grid) - 1) for i in range(nu - 1)]
    HEAD_PARTS.append(make_object(f"Flequillo.{suf}", v_, f_, MAT["hair"], subsurf=2, solidify=0.015))
    # Mechones finos delante de las orejas, curvados hacia la barbilla
    path = bezier((s * 0.074, -0.05, 0.905), (s * 0.084, -0.052, 0.85), (s * 0.084, -0.055, 0.79),
                  (s * 0.066, -0.07, 0.765), 14)
    rad = [(r, r) for r in np.linspace(0.0085, 0.0045, 14)]
    HEAD_PARTS.append(tube(f"Mechon.{suf}", path[::-1], rad[::-1], MAT["hair"], n=16))

# ---------------------------------------------------------------- cuerpo (una sola malla continua)
pieces = []
torso, _ = lofted_body("tmp_torso", [
    (0.44, 0.060, 0.044, 0.048),
    (0.50, 0.071, 0.048, 0.055),
    (0.58, 0.060, 0.042, 0.044),
    (0.65, 0.067, 0.046, 0.043),
    (0.70, 0.073, 0.042, 0.042),
    (0.725, 0.066, 0.036, 0.036),
    (0.745, 0.040, 0.030, 0.030),
    (0.76, 0.022, 0.021, 0.021),
], MAT["skin"], nz=30, cap_bottom=True, cap_top=True, subsurf=0)
pieces.append(torso)
pieces.append(tube("tmp_cuello", [(0, 0.005, 0.745), (0, 0.005, 0.81)], [(0.021, 0.021)] * 2, MAT["skin"],
                   subsurf=0))
for s in (1, -1):
    # Brazo: de la muñeca al interior del hombro
    path = polyline([side(WR + FOREARM * 0.014, s), side(WR, s), side(EL, s), side(SH, s)], 6)
    zr = [(0.0, 0.013), (0.08, 0.0155), (0.3, 0.019), (0.55, 0.0205), (1.0, 0.023)]
    tpar = np.linspace(0, 1, len(path))
    r = np.interp(tpar, [a for a, _ in zr], [b for _, b in zr])
    pieces.append(tube("tmp_brazo", path, [(x, x * 1.05) for x in r], MAT["skin"], subsurf=0))
    # Hombro redondeado que une brazo y torso
    pieces.append(ellipsoid("tmp_hombro", side(SH + (-0.012, 0, -0.004), s), (0.024, 0.022, 0.021), MAT["skin"],
                            subsurf=0))
    # Mano tipo manopla con pulgar
    # Mano: palma, cuatro dedos juntos (los surcos quedan suaves al fundir) y pulgar delante
    ang = math.degrees(math.atan2(FOREARM[0], -FOREARM[2]))
    inward = np.array((-1.0, 0, 0))  # hacia el muslo (lado L; side() lo refleja)
    pieces.append(ellipsoid("tmp_palma", side(WR + FOREARM * 0.02, s), (0.0115, 0.019, 0.024), MAT["skin"],
                            rot=(0, -s * ang, 0), subsurf=0))
    for fy, ln in ((-0.0105, 0.025), (-0.0035, 0.029), (0.0035, 0.027), (0.0105, 0.021)):
        a = WR + FOREARM * 0.03 + np.array((0, fy, 0))
        b = WR + FOREARM * (0.03 + ln) + np.array((0, fy * 0.85, 0)) + inward * 0.004
        m = (a + b) / 2 + inward * 0.0005
        pieces.append(tube("tmp_dedo", [side(b, s), side(m, s), side(a, s)], [(0.0045, 0.0052), (0.0052, 0.0056),
                           (0.0055, 0.006)], MAT["skin"], n=12, subsurf=0))
    thumb = [WR + FOREARM * 0.042 + np.array((0, -0.019, 0)) + inward * 0.007,
             WR + FOREARM * 0.029 + np.array((0, -0.018, 0)) + inward * 0.004,
             WR + FOREARM * 0.014 + np.array((0, -0.011, 0)) + inward * 0.001]
    pieces.append(tube("tmp_pulgar", [side(p_, s) for p_ in thumb], [(0.005, 0.0055), (0.0062, 0.0065),
                       (0.008, 0.008)], MAT["skin"], n=12, subsurf=0))
    # Pierna: del tobillo al interior de la pelvis
    path = polyline([side(AN - (0, 0.004, 0.035), s), side(AN, s), side(KN, s), side(HIP, s), side((0.034, 0, 0.53), s)], 6)
    zs = path[:, 2]
    r = np.interp(zs, [0.068, 0.17, 0.27, 0.43, 0.53], [0.0165, 0.0205, 0.0205, 0.030, 0.032])
    pieces.append(tube("tmp_pierna", path, [(x, x) for x in r], MAT["skin"], subsurf=0))
    pieces.append(ellipsoid("tmp_pie", side((0.033, -0.008, 0.021), s), (0.019, 0.034, 0.021), MAT["skin"],
                            subsurf=0))
body = union("Cuerpo", pieces, MAT["skin"], voxel=0.0028, smooth_iters=8)

# ---------------------------------------------------------------- esqueleto
arm_data = bpy.data.armatures.new("Esqueleto")
rig = link(bpy.data.objects.new("Esqueleto", arm_data))
arm_data.display_type = "STICK"
rig.show_in_front = True
BONES = [  # nombre, cabeza, cola, padre, radio (para repartir los pesos)
    ("hips", (0, 0, 0.47), (0, 0, 0.56), None, 0.065),
    ("spine", (0, 0, 0.56), (0, 0, 0.645), "hips", 0.06),
    ("chest", (0, 0, 0.645), (0, 0, 0.735), "spine", 0.07),
    ("neck", (0, 0.004, 0.735), (0, 0.004, 0.79), "chest", 0.022),
    ("head", (0, 0.004, 0.79), (0, 0.004, 0.99), "neck", 0.10),
]
for s, suf in ((1, "L"), (-1, "R")):
    BONES += [
        (f"shoulder.{suf}", side((0.012, 0, 0.722), s), side(SH, s), "chest", 0.035),
        (f"upper_arm.{suf}", side(SH, s), side(EL, s), f"shoulder.{suf}", 0.023),
        (f"forearm.{suf}", side(EL, s), side(WR, s), f"upper_arm.{suf}", 0.02),
        (f"hand.{suf}", side(WR, s), side(HAND_TIP, s), f"forearm.{suf}", 0.018),
        (f"thigh.{suf}", side(HIP, s), side(KN, s), "hips", 0.03),
        (f"shin.{suf}", side(KN, s), side(AN, s), f"thigh.{suf}", 0.02),
        (f"foot.{suf}", side(AN, s), side(TOE, s), f"shin.{suf}", 0.02),
    ]
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
for name, h, t, parent, _ in BONES:
    eb = arm_data.edit_bones.new(name)
    eb.head, eb.tail = Vector(h), Vector(t)
    if parent:
        eb.parent = arm_data.edit_bones[parent]
        eb.use_connect = (Vector(arm_data.edit_bones[parent].tail) - Vector(h)).length < 1e-6
bpy.ops.object.mode_set(mode="OBJECT")
BONE = {b[0]: b for b in BONES}
ALL = [b[0] for b in BONES]
TORSO = ["hips", "spine", "chest", "neck", "shoulder.L", "shoulder.R"]
LEGS = ["hips", "thigh.L", "thigh.R", "shin.L", "shin.R"]


def arm(s):
    suf = "L" if s > 0 else "R"
    return ["chest", f"shoulder.{suf}", f"upper_arm.{suf}", f"forearm.{suf}"]


def foot(s):
    suf = "L" if s > 0 else "R"
    return [f"shin.{suf}", f"foot.{suf}"]


def seg_dist(P, a, b):
    a, b = np.array(a, float), np.array(b, float)
    ab = b - a
    t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1)


def bind(ob, bones=None, rigid=None, sigma=0.18):
    """Pesa el objeto al esqueleto. Cada vértice va al hueso más cercano en distancia relativa
    al radio del hueso, con mezcla suave donde dos huesos quedan casi a la par (articulaciones)."""
    me = ob.data
    me.transform(ob.matrix_basis)
    ob.matrix_basis = Matrix.Identity(4)
    co = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get("co", co)
    P = co.reshape(-1, 3)
    if rigid:
        ob.vertex_groups.new(name=rigid).add(range(len(P)), 1.0, "REPLACE")
    else:
        names = bones or ALL
        D = np.zeros((len(P), len(names)))
        for j, n in enumerate(names):
            _, h, t, _, r = BONE[n]
            D[:, j] = seg_dist(P, h, t) / r
            if n.endswith(".L"):
                D[P[:, 0] < -0.01, j] = np.inf
            elif n.endswith(".R"):
                D[P[:, 0] > 0.01, j] = np.inf
        W = np.exp(-((D - D.min(1, keepdims=True)) / sigma) ** 2)
        W[~np.isfinite(D)] = 0
        drop = np.argsort(-W, 1)[:, 3:]
        np.put_along_axis(W, drop, 0, 1)
        W[W < 0.02] = 0
        W /= W.sum(1, keepdims=True)
        for j, n in enumerate(names):
            idx = np.nonzero(W[:, j])[0]
            if len(idx):
                g = ob.vertex_groups.new(name=n)
                for i in idx:
                    g.add([int(i)], float(W[i, j]), "REPLACE")
    ob.parent = rig
    mod = ob.modifiers.new("Esqueleto", "ARMATURE")
    mod.object = rig
    while ob.modifiers[0] != mod:  # el esqueleto, primero en la pila
        bpy.context.view_layer.objects.active = ob
        with bpy.context.temp_override(object=ob, active_object=ob):
            bpy.ops.object.modifier_move_up(modifier=mod.name)
    return ob


bind(body)
for ob in HEAD_PARTS:
    bind(ob, rigid="head")

# ================================================================= ROPA OFICINA
use("Ropa Oficina")
blouse, blouse_rows = lofted_body("Blusa", [
    (0.585, 0.082, 0.056, 0.052),
    (0.68, 0.084, 0.054, 0.050),
    (0.72, 0.076, 0.046, 0.046),
    (0.745, 0.050, 0.036, 0.036),
    (0.762, 0.029, 0.027, 0.027),
], MAT["blouse"], nz=20, cap_bottom=True, subsurf=2)
bind(blouse, TORSO)
for k, z in enumerate((0.700, 0.668, 0.636)):
    y = surface_y(blouse_rows, 0.0, z)
    bind(ellipsoid(f"Boton.blusa.{k}", (0, y - 0.002, z), (0.0042, 0.002, 0.0042), MAT["blouse"], seg=16),
         rigid="chest")
bind(rounded_box("Tapeta", (0, surface_y(blouse_rows, 0, 0.66) - 0.001, 0.66), (0.0065, 0.035, 0.0012),
                 (0, -1, 0), MAT["blouse"]), rigid="chest")
for s, suf in ((1, "L"), (-1, "R")):
    pts = [(s * 0.004, 0.735), (s * 0.026, 0.758), (s * 0.03, 0.722)]
    v = [(x, surface_y(blouse_rows, x, z) - 0.003, z) for x, z in pts]
    f = [(0, 1, 2)] if s > 0 else [(0, 2, 1)]
    bind(make_object(f"Cuello.blusa.{suf}", v, f, MAT["blouse"], subsurf=2, solidify=0.002, sol_offset=0),
         rigid="chest")

skirt, skirt_rows = lofted_body("Falda", [
    (0.255, 0.071, 0.057, 0.058),
    (0.35, 0.075, 0.059, 0.061),
    (0.47, 0.080, 0.062, 0.066),
    (0.55, 0.077, 0.058, 0.062),
    (0.62, 0.070, 0.052, 0.055),
], MAT["skirt"], nz=30, cap_top=True, subsurf=2, solidify=0.006)
bind(skirt, ["hips", "thigh.L", "thigh.R"], sigma=0.35)

belt_z = 0.603
rb = np.interp(belt_z, skirt_rows[:, 0], skirt_rows[:, 1]) + 0.003
ryb = np.interp(belt_z, skirt_rows[:, 0], skirt_rows[:, 2]) + 0.003
ring = lambda z: [(*superellipse(t, rb, ryb, ryb, 2.4), z) for t in np.linspace(0, 2 * math.pi, 64, endpoint=False)]
bv, bf = loft([ring(belt_z - 0.009), ring(belt_z + 0.009)])
bind(make_object("Cinturon", bv, bf, MAT["belt"], subsurf=1, solidify=0.004), rigid="hips")
bpy.ops.mesh.primitive_torus_add(major_radius=0.0085, minor_radius=0.0017, major_segments=32, minor_segments=10,
                                 location=(0, -ryb - 0.006, belt_z), rotation=(math.radians(90), 0, 0))
buckle = bpy.context.object
buckle.name = "Hebilla"
buckle.scale = (1.15, 0.8, 1.0)
for c in buckle.users_collection:
    c.objects.unlink(buckle)
link(buckle)
buckle.data.materials.append(MAT["gold"])
for p in buckle.data.polygons:
    p.use_smooth = True
bind(buckle, rigid="hips")

JACKET = [
    (0.392, 0.112, 0.074, 0.073),
    (0.45, 0.108, 0.072, 0.071),
    (0.55, 0.102, 0.068, 0.066),
    (0.63, 0.101, 0.067, 0.063),
    (0.69, 0.104, 0.062, 0.060),
    (0.712, 0.103, 0.056, 0.056),
    (0.73, 0.094, 0.049, 0.049),
    (0.746, 0.068, 0.041, 0.041),
    (0.758, 0.038, 0.034, 0.034),
]


def jacket_gap(z, rx):
    return float(np.interp(z, [0.392, 0.47, 0.60, 0.70, 0.745, 0.758], [0.020, 0.006, 0.026, 0.042, 0.034, 0.030]))


jacket, jrows = lofted_body("Chaqueta", JACKET, MAT["jacket"], n=72, p=2.6, gap=jacket_gap, nz=44,
                            subsurf=2, solidify=0.007)
bind(jacket, TORSO, sigma=0.3)


def jacket_front(x, z, off=0.0):
    return (x, surface_y(jrows, x, z, 2.6) - off, z)


LZ = np.linspace(0.600, 0.752, 22)
lw = np.interp(LZ, [0.605, 0.695, 0.700, 0.712, 0.716, 0.748], [0.006, 0.060, 0.036, 0.036, 0.046, 0.022])
for s, suf in ((1, "L"), (-1, "R")):
    U = np.linspace(0, 1, 6)
    cols = U if s > 0 else U[::-1]
    grid = [[jacket_front(s * (jacket_gap(z, 0) - 0.003 + w * u), z, 0.006 + 0.009 * (1 - u) ** 2 + 0.003 * math.sin(math.pi * u)) for u in cols]
            for z, w in zip(LZ, lw)]
    nu = len(U)
    v = [p for r in grid for p in r]
    f = [(r * nu + i, r * nu + i + 1, (r + 1) * nu + i + 1, (r + 1) * nu + i)
         for r in range(len(grid) - 1) for i in range(nu - 1)]
    bind(make_object(f"Solapa.{suf}", v, f, MAT["jacket"], subsurf=2, solidify=0.0065, sol_offset=0), TORSO, sigma=0.3)
    bind(rounded_box(f"Bolsillo.{suf}", jacket_front(s * 0.064, 0.452, 0.003), (0.024, 0.011, 0.0035),
                     (s * 0.4, -1, 0), MAT["jacket"]), rigid="hips")
# Cuello de la chaqueta: banda que rodea la nuca y continúa las solapas
T = np.linspace(0.62, 2 * math.pi - 0.62, 49)
c_in = [(*superellipse(t, 0.041, 0.037, 0.037, 2.2), 0.766) for t in T]
c_out = [(*superellipse(t, 0.064, 0.054, 0.054, 2.2), 0.744) for t in T]
nT = len(T)
bind(make_object("Cuello chaqueta", c_out + c_in, [(k, k + 1, nT + k + 1, nT + k) for k in range(nT - 1)],
                 MAT["jacket"], subsurf=2, solidify=0.005, sol_offset=0), ["chest", "neck"], sigma=0.5)
bind(ellipsoid("Boton.chaqueta.R", jacket_front(-0.021, 0.452, 0.003), (0.0055, 0.0028, 0.0055),
               MAT["btn_brown"], seg=20), rigid="hips")
bind(ellipsoid("Boton.chaqueta.L", jacket_front(0.027, 0.452, 0.003), (0.0062, 0.003, 0.0062),
               MAT["btn_dark"], seg=20), rigid="hips")


def sleeve(name, s, mat, start=0.0, r0=(0.031, 0.034), r1=(0.030, 0.033), cap_r=(0.014, 0.016), puff=0.0,
           solidify=0.004):
    """Manga sobre el brazo: desde 'start' (0 = muñeca, 1 = hombro) hasta la copa del hombro."""
    path = polyline([side(WR, s), side(EL, s), side(SH - (0, 0, 0.008), s)], 8)
    t = np.linspace(0, 1, len(path))
    keep = t >= start - 1e-9
    path, t = path[keep], t[keep]
    u = (t - t[0]) / max(1e-6, t[-1] - t[0])
    rad = [(r0[0] + (r1[0] - r0[0]) * a + puff * math.sin(math.pi * a),
            r0[1] + (r1[1] - r0[1]) * a + puff * math.sin(math.pi * a)) for a in u]
    cap = side(SH + (-0.004, 0, 0.002), s)
    path = np.vstack([path, [cap]])
    rad.append(cap_r)
    ob = tube(name, path, rad, mat, n=28, cap_start=False, cap_end=True, solidify=solidify)
    return bind(ob, arm(s), sigma=0.25)


for s, suf in ((1, "L"), (-1, "R")):
    sleeve(f"Manga.{suf}", s, MAT["jacket"], r0=(0.031, 0.035), r1=(0.029, 0.032), cap_r=(0.016, 0.018))


def shoe_body(name, s, table, mat, n=48, p=2.3, nz=18, cap_bottom=True, cap_top=False, **kw):
    ob, rows_ = lofted_body(name, table, mat, n=n, p=p, nz=nz, cap_bottom=cap_bottom, cap_top=cap_top,
                            cx=s * 0.034, **kw)
    return ob, rows_


for s, suf in ((1, "L"), (-1, "R")):
    boot, _ = shoe_body(f"Botin.{suf}", s, [  # z, rx, ryf, ryb, cy
        (0.017, 0.0290, 0.048, 0.037, -0.009),
        (0.031, 0.0300, 0.047, 0.037, -0.009),
        (0.044, 0.0296, 0.042, 0.035, -0.007),
        (0.057, 0.0282, 0.035, 0.032, -0.004),
        (0.074, 0.0272, 0.029, 0.029, -0.001),
        (0.105, 0.0270, 0.028, 0.028, 0.0),
        (0.140, 0.0288, 0.0298, 0.0298, 0.0),
    ], MAT["boots"], subsurf=2, solidify=0.003)
    bind(boot, foot(s), sigma=0.4)
    sole, _ = shoe_body(f"Suela.{suf}", s, [(0.0, 0.0292, 0.048, 0.039, -0.009), (0.009, 0.0312, 0.0515, 0.0415, -0.009),
                                            (0.019, 0.0306, 0.0505, 0.0405, -0.009)],
                        MAT["sole"], p=2.6, nz=3, cap_top=True, subsurf=2)
    bind(sole, rigid=f"foot.{suf}")

# ================================================================= ROPA CASUAL
use("Ropa Casual")
tee, tee_rows = lofted_body("Camiseta", [
    (0.465, 0.088, 0.064, 0.068),
    (0.55, 0.083, 0.060, 0.062),
    (0.62, 0.082, 0.057, 0.056),
    (0.69, 0.088, 0.052, 0.052),
    (0.715, 0.090, 0.048, 0.048),
    (0.735, 0.075, 0.042, 0.042),
    (0.752, 0.046, 0.033, 0.033),
    (0.762, 0.027, 0.026, 0.026),
], MAT["tee"], nz=34, subsurf=2, solidify=0.004)
bind(tee, TORSO, sigma=0.3)
# Ribete del cuello
neck_ring = lambda z, r: [(*superellipse(t, r, r * 0.96, r * 0.96, 2.0), z)
                          for t in np.linspace(0, 2 * math.pi, 48, endpoint=False)]
nv_, nf_ = loft([neck_ring(0.757, 0.0315), neck_ring(0.766, 0.0275)])
bind(make_object("Ribete cuello", nv_, nf_, MAT["tee"], subsurf=1, solidify=0.004), rigid="chest")
for s, suf in ((1, "L"), (-1, "R")):
    sleeve(f"Manga corta.{suf}", s, MAT["tee"], start=0.62, r0=(0.031, 0.034), r1=(0.031, 0.034),
           cap_r=(0.021, 0.023))

jeans_parts = []
jtop, _ = lofted_body("tmp_cadera", [
    (0.43, 0.072, 0.050, 0.055),
    (0.47, 0.080, 0.055, 0.062),
    (0.52, 0.079, 0.056, 0.063),
    (0.60, 0.069, 0.050, 0.052),
], MAT["jeans"], nz=12, cap_bottom=True, cap_top=True, subsurf=0)
jeans_parts.append(jtop)
for s in (1, -1):
    path = polyline([side((0.035, 0.002, 0.075), s), side((0.035, 0.0, 0.27), s), side((0.038, 0.0, 0.48), s)], 6)
    r = np.interp(path[:, 2], [0.075, 0.27, 0.43, 0.48], [0.029, 0.031, 0.036, 0.037])
    jeans_parts.append(tube("tmp_pernera", path, [(x, x) for x in r], MAT["jeans"], subsurf=0))
jeans = union("Vaqueros", jeans_parts, MAT["jeans"], voxel=0.003, smooth_iters=10)
bind(jeans, LEGS, sigma=0.3)
for s, suf in ((1, "L"), (-1, "R")):
    # Dobladillo vuelto en el bajo
    c = side((0.035, 0.002, 0.0), s)
    cuff_ring = lambda z, r: [(c[0] + r * math.sin(t), c[1] - r * math.cos(t), z)
                              for t in np.linspace(0, 2 * math.pi, 40, endpoint=False)]
    cv_, cf_ = loft([cuff_ring(0.072, 0.0315), cuff_ring(0.09, 0.0318)])
    bind(make_object(f"Dobladillo.{suf}", cv_, cf_, MAT["jeans"], subsurf=1, solidify=0.004),
         rigid=f"shin.{suf}")

for s, suf in ((1, "L"), (-1, "R")):
    up, up_rows = shoe_body(f"Zapatilla.{suf}", s, [
        (0.018, 0.028, 0.049, 0.037, -0.008),
        (0.035, 0.027, 0.046, 0.035, -0.008),
        (0.048, 0.024, 0.034, 0.030, -0.004),
        (0.058, 0.0215, 0.025, 0.026, 0.0),
    ], MAT["sneaker"], nz=12, subsurf=2, solidify=0.003)
    bind(up, foot(s), sigma=0.4)
    sole, _ = shoe_body(f"Suela zapatilla.{suf}", s, [(z, 0.030, 0.052, 0.040, -0.008) for z in (0.0, 0.01, 0.02)],
                        MAT["sneaker_sole"], p=2.6, nz=3, cap_top=True, subsurf=2)
    bind(sole, rigid=f"foot.{suf}")
    cx = s * 0.034
    # Franja lateral de color
    bind(oriented(ellipsoid(f"Franja.{suf}", (cx + s * 0.0285, -0.006, 0.026), (0.03, 0.0035, 0.0015),
                            MAT["accent"], seg=24), (s, 0, 0)), rigid=f"foot.{suf}")
    # Cordones
    for k, (y, z) in enumerate(((-0.036, 0.040), (-0.028, 0.046), (-0.020, 0.051))):
        bind(rounded_box(f"Cordon.{suf}.{k}", (cx, y - 0.003, z + 0.002), (0.011, 0.0018, 0.0015),
                         (0, -0.55, 0.85), MAT["sneaker_sole"]), rigid=f"foot.{suf}")

# ================================================================= ROPA VESTIDO
use("Ropa Vestido")
dress, dress_rows = lofted_body("Vestido", [
    (0.300, 0.128, 0.106, 0.112),
    (0.40, 0.112, 0.090, 0.096),
    (0.50, 0.090, 0.066, 0.072),
    (0.585, 0.068, 0.050, 0.052),
    (0.65, 0.075, 0.052, 0.049),
    (0.70, 0.081, 0.048, 0.048),
    (0.725, 0.080, 0.044, 0.044),
    (0.745, 0.056, 0.036, 0.036),
    (0.758, 0.030, 0.028, 0.028),
], MAT["dress"], n=72, nz=40, subsurf=2, solidify=0.005)
bind(dress, TORSO, sigma=0.3)
# Cuello bebé blanco: dos alas redondeadas apoyadas en los hombros
for s, suf in ((1, "L"), (-1, "R")):
    T = np.linspace(0.08, math.pi, 24) if s > 0 else -np.linspace(0.08, math.pi, 24)[::-1]
    inner = [(*superellipse(t, 0.031, 0.029, 0.029, 2.0), 0.758) for t in T]
    wid = 0.022 * np.sin(np.clip((np.abs(T) - 0.08) / 0.5, 0, 1) * math.pi / 2) ** 0.5 + 0.004
    outer = [(*superellipse(t, 0.031 + w, 0.029 + w * 0.9, 0.029 + w * 0.6, 2.0), 0.748 - 0.4 * w) for t, w in
             zip(T, wid)]
    n_ = len(T)
    cv_ = outer + inner
    cf_ = [(k, k + 1, n_ + k + 1, n_ + k) for k in range(n_ - 1)]
    bind(make_object(f"Cuello bebe.{suf}", cv_, cf_, MAT["collar"], subsurf=2, solidify=0.003, sol_offset=0),
         rigid="chest")
    sleeve(f"Manga farol.{suf}", s, MAT["dress"], start=0.66, r0=(0.028, 0.031), r1=(0.032, 0.035),
           cap_r=(0.022, 0.024), puff=0.008)
# Lazo en la cintura
bind(ellipsoid("Lazo.centro", (0, surface_y(dress_rows, 0, 0.6) - 0.004, 0.6), (0.006, 0.005, 0.006),
               MAT["collar"], seg=16), rigid="spine")
for s, suf in ((1, "L"), (-1, "R")):
    bind(ellipsoid(f"Lazo.{suf}", (s * 0.012, surface_y(dress_rows, 0.012, 0.6) - 0.004, 0.601),
                   (0.011, 0.004, 0.0075), MAT["collar"], rot=(0, s * 15, 0), seg=20), rigid="spine")

for s, suf in ((1, "L"), (-1, "R")):
    path = polyline([side(AN - (0, 0, 0.04), s), side((0.032, 0.002, 0.19), s)], 6)
    r = np.interp(path[:, 2], [0.03, 0.07, 0.17, 0.19], [0.0215, 0.0205, 0.0235, 0.0235])
    sock = tube(f"Calcetin.{suf}", path, [(x, x) for x in r], MAT["socks"], cap_start=False, cap_end=False,
                subsurf=1, solidify=0.002)
    bind(sock, foot(s), sigma=0.4)
    bind(ellipsoid(f"Calcetin pie.{suf}", side((0.033, -0.008, 0.022), s), (0.0205, 0.0355, 0.0225),
                   MAT["socks"], seg=32), rigid=f"foot.{suf}")
    bind(tube(f"Calcetin vuelta.{suf}", [side((0.032, 0.002, 0.172), s), side((0.032, 0.002, 0.19), s)],
              [(0.026, 0.026)] * 2, MAT["socks"], cap_start=False, cap_end=False, subsurf=1, solidify=0.002),
         rigid=f"shin.{suf}")
    shoe, _ = shoe_body(f"Mercedita.{suf}", s, [
        (0.006, 0.025, 0.047, 0.036, -0.008),
        (0.018, 0.0255, 0.046, 0.036, -0.008),
        (0.030, 0.024, 0.040, 0.034, -0.007),
    ], MAT["shoes"], nz=8, subsurf=2, solidify=0.0025)
    bind(shoe, rigid=f"foot.{suf}")
    sole, _ = shoe_body(f"Suela mercedita.{suf}", s, [(z, 0.026, 0.049, 0.038, -0.008) for z in (0.0, 0.004, 0.008)],
                        MAT["shoes"], p=2.6, nz=3, cap_top=True, subsurf=2)
    bind(sole, rigid=f"foot.{suf}")
    cx = s * 0.034
    strap = bezier((cx - 0.024, 0.0, 0.028), (cx - 0.02, -0.004, 0.05), (cx + 0.02, -0.004, 0.05),
                   (cx + 0.024, 0.0, 0.028), 14)
    bind(tube(f"Tira.{suf}", strap, [(0.0035, 0.0018)] * 14, MAT["shoes"], n=12), rigid=f"foot.{suf}")
    bind(ellipsoid(f"Hebilla zapato.{suf}", (cx + s * 0.0245, 0.0, 0.029), (0.0015, 0.0035, 0.0035),
                   MAT["gold"], seg=12), rigid=f"foot.{suf}")


# ---------------------------------------------------------------- escena y exportación
def show_outfit(name):
    """name: 'Oficina', 'Casual', 'Vestido' o None (solo la base)."""
    for lc in bpy.context.view_layer.layer_collection.children:
        if lc.name.startswith("Ropa "):
            on = lc.name == f"Ropa {name}"
            lc.hide_viewport = not on
            lc.collection.hide_render = not on


world = bpy.data.worlds.new("Mundo")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.03, 0.032, 0.036, 1)

if glb_dir:
    os.makedirs(glb_dir, exist_ok=True)
    # Para la app: sin la subdivisión extra (las mallas base ya son suaves); el .blend la conserva
    scene.render.use_simplify = True
    scene.render.simplify_subdivision = 0
    for name, fn in ((None, "base"), ("Oficina", "oficina"), ("Casual", "casual"), ("Vestido", "vestido")):
        show_outfit(name)
        path = os.path.abspath(os.path.join(glb_dir, f"muneca-{fn}.glb"))
        bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_apply=True, use_visible=True)
        print("Exportado:", path)

scene.render.use_simplify = False
show_outfit("Oficina")
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out))
print("Guardado:", out, "| objetos:", sum(len(c.objects) for c in COLLS.values()),
      "| caras del cuerpo:", len(body.data.polygons))
