# Muñeca estilo juguete de arcilla, modelada desde cero (sin MakeHuman ni otras bases):
# cabeza grande con ojos ovalados negros y nariz mínima, melena bob con flequillo de dos
# lóbulos y mechones delante de las orejas, blusa crema, chaqueta camel recta y abierta
# con solapas y bolsillos, falda lápiz verde oliva con cinturón y botines marrones.
# Unidades: la figura mide 1.0 de alto, mira hacia -Y, pies en z = 0.
# Uso: blender -b --python scripts/muneca-chaqueta.py -- assets/muneca-chaqueta.blend [assets/muneca-chaqueta.glb]
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["muneca-chaqueta.blend"]
out = args[0]
glb = args[1] if len(args) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
root = bpy.data.collections.new("Muneca")
scene.collection.children.link(root)


# ---------------------------------------------------------------- materiales
def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c]


def material(name, hexcol, rough=0.6, metal=0.0, sss=0.0, strands=0.0, coat=0.0):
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
    if strands:
        # Mechones: ruido muy estirado en vertical como relieve, y variación de tono
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (260, 260, 9)
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 1.0
        nz.inputs["Detail"].default_value = 6
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = strands
        bump.inputs["Distance"].default_value = 0.002
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = (*[c * 0.65 for c in lin], 1)
        ramp.color_ramp.elements[1].color = (*[min(1, c * 1.35) for c in lin], 1)
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
        nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(bump.outputs["Normal"], p.inputs["Normal"])
        nt.links.new(ramp.outputs["Color"], p.inputs["Base Color"])
    m.diffuse_color = (*lin, 1)
    return m


MAT = {
    "skin": material("Piel", "#F6D3B5", 0.5, sss=0.25),
    "nose": material("Nariz", "#E7A57E", 0.5, sss=0.2),
    "eyes": material("Ojos", "#141110", 0.15, coat=1.0),
    "hair": material("Pelo", "#4B3020", 0.55, strands=0.35),
    "blouse": material("Blusa", "#EFE2CC", 0.7),
    "jacket": material("Chaqueta", "#CDA77C", 0.75),
    "skirt": material("Falda", "#59633B", 0.8),
    "belt": material("Cinturon", "#3E2A1D", 0.45),
    "gold": material("Hebilla", "#C9A45C", 0.3, metal=1.0),
    "btn_dark": material("Boton oscuro", "#211B18", 0.3),
    "btn_brown": material("Boton marron", "#6B4630", 0.4),
    "boots": material("Botines", "#5C3B27", 0.45),
    "sole": material("Suela", "#47301F", 0.6),
}


# ---------------------------------------------------------------- utilidades de malla
def make_object(name, verts, faces, mat, subsurf=2, solidify=0.0, sol_offset=-1.0, merge=1e-6, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], faces)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=merge)
    bm.to_mesh(me)
    bm.free()
    me.update()
    ob = bpy.data.objects.new(name, me)
    root.objects.link(ob)
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = smooth
    if solidify:
        s = ob.modifiers.new("Grosor", "SOLIDIFY")
        s.thickness, s.offset = solidify, sol_offset
        s.use_even_offset = True
    if subsurf:
        s = ob.modifiers.new("Suavizado", "SUBSURF")
        s.levels, s.render_levels = min(subsurf, 2), subsurf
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
    out = np.stack([z] + cols, 1)
    for _ in range(smooth):
        out[1:-1, 1:] = 0.25 * out[:-2, 1:] + 0.5 * out[1:-1, 1:] + 0.25 * out[2:, 1:]
    return out


def lofted_body(name, table, mat, n=64, p=2.4, gap=None, cap_bottom=False, cap_top=False, nz=40, **kw):
    """Cuerpo de revolución por secciones; gap(z, rx) = semiancho de abertura frontal en X."""
    rows = section_table(table, nz)
    rings = []
    for z, rx, ryf, ryb, *rest in rows:
        cy = rest[0] if rest else 0.0
        t0 = 0.0
        if gap:
            w = gap(z, rx)
            t0 = math.asin(min(0.999, (min(w, rx) / rx) ** (p / 2))) if w > 0 else 0.0
        ts = np.linspace(t0, 2 * math.pi - t0, n + (1 if gap else 0), endpoint=bool(gap))
        rings.append([(*np.add(superellipse(t, rx, ryf, ryb, p), (0, cy)), z) for t in ts])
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
    ob = bpy.data.objects.new(name, me)
    root.objects.link(ob)
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    ob.location = center
    ob.rotation_euler = [math.radians(a) for a in rot]
    ob.scale = radii
    if subsurf:
        s = ob.modifiers.new("Suavizado", "SUBSURF")
        s.levels = s.render_levels = subsurf
    return ob


def oriented(ob, normal):
    """Orienta un objeto (eje Z local) según la normal, manteniendo +Z mundial arriba."""
    q = Vector(normal).to_track_quat("Z", "Y")
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = q
    return ob


def rounded_box(name, center, size, normal, mat, bevel=0.35):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    root.objects.link(ob)
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    ob.location = center
    ob.scale = size
    oriented(ob, normal)
    b = ob.modifiers.new("Bisel", "BEVEL")
    b.width, b.segments, b.affect = bevel, 3, "EDGES"
    b.offset_type = "PERCENT"
    b.width_pct = 45
    s = ob.modifiers.new("Suavizado", "SUBSURF")
    s.levels = s.render_levels = 1
    return ob


def tube(name, path, radii, mat, n=24, cap_start=True, cap_end=True, subsurf=2, solidify=0.0):
    """Tubo a lo largo de una polilínea (de abajo a arriba); radii = (rx, ry) por punto."""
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


def bezier(p0, p1, p2, p3, k):
    t = np.linspace(0, 1, k)[:, None]
    p0, p1, p2, p3 = map(np.array, (p0, p1, p2, p3))
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3


# ---------------------------------------------------------------- cabeza
HEAD_C = Vector((0, 0.004, 0.872))
HEAD_R = (0.088, 0.083, 0.098)
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=40, radius=1.0)
for v in bm.verts:
    x, y, z = v.co
    # Barbilla redondeada y algo más estrecha; frente apenas más plana
    k = 1 - 0.16 * max(0.0, -z) ** 2
    y2 = y * (0.94 if y < 0 else 1.0)
    v.co = Vector((x * HEAD_R[0] * k, y2 * HEAD_R[1] * k, z * HEAD_R[2])) + HEAD_C
me = bpy.data.meshes.new("Cabeza")
bm.to_mesh(me)
head_tree = BVHTree.FromBMesh(bm)
bm.free()
head = bpy.data.objects.new("Cabeza", me)
root.objects.link(head)
me.materials.append(MAT["skin"])
for p in me.polygons:
    p.use_smooth = True
head.modifiers.new("Suavizado", "SUBSURF").render_levels = 2


def on_head(x, z):
    hit, nrm, _, _ = head_tree.ray_cast(Vector((x, -1.0, z)), Vector((0, 1, 0)))
    return hit, nrm


# Ojos: óvalos negros brillantes, poco salientes
for s, suf in ((1, "L"), (-1, "R")):
    hit, nrm = on_head(s * 0.039, 0.861)
    e = ellipsoid(f"Ojo.{suf}", hit - nrm * 0.0015, (0.0165, 0.0195, 0.0065), MAT["eyes"], seg=32, subsurf=1)
    oriented(e, nrm)
hit, nrm = on_head(0, 0.833)
nose = ellipsoid("Nariz", hit - nrm * 0.001, (0.0032, 0.0042, 0.0025), MAT["nose"], seg=16, subsurf=1)
oriented(nose, nrm)

# Orejas
for s, suf in ((1, "L"), (-1, "R")):
    ellipsoid(f"Oreja.{suf}", (s * 0.084, 0.006, 0.852), (0.011, 0.016, 0.02), MAT["skin"],
              rot=(0, s * 12, 0), seg=24)

# Cuello
tube("Cuello", [(0, 0.006, 0.735), (0, 0.006, 0.79)], [(0.022, 0.021)] * 2, MAT["skin"], cap_start=False,
     cap_end=False, subsurf=1)

# ---------------------------------------------------------------- pelo
HC = Vector((0, 0.012, 0.874))
HR_X, HR_YF, HR_YB, HR_Z = 0.108, 0.100, 0.114, 0.122
HAIR_BOTTOM = 0.768
NT = 96


def hair_gap(z):
    """Ángulo de la abertura de la cara: cerrado arriba, detrás de las orejas abajo."""
    a = np.clip((0.935 - z) / (0.935 - 0.893), 0, 1)
    a = a * a * (3 - 2 * a)
    return 1.78 * a


rows = []
# Casquete por ángulo polar, de la coronilla al ecuador
for ph in np.linspace(0.04, math.pi / 2, 18):
    rows.append((HC.z + HR_Z * math.cos(ph), math.sin(ph)))
# Cortina hasta la mandíbula, algo abombada, y remate metido hacia dentro
for t in np.linspace(0, 1, 13)[1:]:
    rows.append((HC.z + (HAIR_BOTTOM - HC.z) * t, 1 + 0.045 * math.sin(math.pi * t * 0.85)))
rows.append((HAIR_BOTTOM + 0.004, 0.93))
rows.append((HAIR_BOTTOM + 0.012, 0.86))
rows = rows[::-1]  # de abajo a arriba
rings = []
for z, sc in rows:
    t0 = hair_gap(z)
    # Detrás de la oreja la cortina queda algo más abierta hacia los lados
    rings.append([(*np.add(superellipse(t, HR_X * sc, HR_YF * sc, HR_YB * sc, 2.2), (0, HC.y)), z)
                  for t in np.linspace(t0, 2 * math.pi - t0, NT + 1)])
n1 = NT + 1
hv = [p for r in rings for p in r] + [(0, HC.y, HC.z + HR_Z)]
hf = [(r * n1 + i, r * n1 + i + 1, (r + 1) * n1 + i + 1, (r + 1) * n1 + i)
      for r in range(len(rings) - 1) for i in range(n1 - 1)]
top = len(hv) - 1
o = (len(rings) - 1) * n1
hf += [(o + i, o + i + 1, top) for i in range(n1 - 1)]
hair = make_object("Pelo", hv, hf, MAT["hair"], subsurf=2, solidify=0.014, merge=1e-5)

# Flequillo: casquete delantero con raya al medio y dos lóbulos que bajan hasta las sienes.
# Cada lado es una lámina sobre el elipsoide del pelo, abombada y con el borde metido hacia dentro.
def bang_bottom(t):
    return float(np.interp(abs(t), [0.0, 0.25, 0.7, 1.2, 1.62], [0.916, 0.906, 0.886, 0.858, 0.842]))


for s, suf in ((1, "L"), (-1, "R")):
    TH = np.linspace(0.02, 1.62, 34)
    V = np.linspace(0, 1, 22)
    grid = []
    for v in V:
        row = []
        for t in (TH if s > 0 else -TH[::-1]):
            zb = bang_bottom(t)
            z = zb + (HC.z + HR_Z * 0.97 - zb) * (v ** 1.15)
            sc = math.sqrt(max(0.0, 1 - ((z - HC.z) / (HR_Z * 1.04)) ** 2)) if z > HC.z else 1.0
            u = (abs(t) - 0.02) / 1.6
            lobe = 0.019 * math.sin(math.pi * min(1, v * 1.3)) * math.sin(math.pi * min(1.0, 0.15 + u * 0.95))
            groove = 1 - 0.75 * math.exp(-((abs(t) - 0.02) / 0.06) ** 2)
            k = 1.05 * sc + (lobe / HR_X) * groove
            if v < 0.08:  # remate redondeado hacia la cara
                k -= 0.10 * (1 - v / 0.08) ** 2
            x, y = superellipse(t, HR_X * k, HR_YF * k, HR_YF * k, 2.2)
            row.append((x, y + HC.y, z + (0.004 * (1 - v / 0.08) if v < 0.08 else 0)))
        grid.append(row)
    nu = len(TH)
    v_ = [p for r in grid for p in r]
    f_ = [(r * nu + i, r * nu + i + 1, (r + 1) * nu + i + 1, (r + 1) * nu + i)
          for r in range(len(grid) - 1) for i in range(nu - 1)]
    make_object(f"Flequillo.{suf}", v_, f_, MAT["hair"], subsurf=2, solidify=0.012)
    # Mechones finos delante de las orejas, que acaban curvándose hacia la barbilla
    path = bezier((s * 0.074, -0.05, 0.905), (s * 0.084, -0.052, 0.85), (s * 0.084, -0.055, 0.79),
                  (s * 0.066, -0.07, 0.765), 14)
    rad = [(r, r) for r in np.linspace(0.0085, 0.0045, 14)]
    tube(f"Mechon.{suf}", path[::-1], rad[::-1], MAT["hair"], n=16)

# ---------------------------------------------------------------- blusa
blouse, blouse_rows = lofted_body("Blusa", [
    (0.585, 0.082, 0.056, 0.052),
    (0.68, 0.084, 0.054, 0.050),
    (0.72, 0.074, 0.046, 0.046),
    (0.745, 0.050, 0.035, 0.035),
    (0.762, 0.029, 0.027, 0.027),
], MAT["blouse"], nz=20, cap_bottom=True, subsurf=2)
# Tapeta y botones
for k, z in enumerate((0.700, 0.668, 0.636)):
    y = surface_y(blouse_rows, 0.0, z)
    ellipsoid(f"Boton.blusa.{k}", (0, y - 0.002, z), (0.0042, 0.002, 0.0042), MAT["blouse"], seg=16)
rounded_box("Tapeta", (0, surface_y(blouse_rows, 0, 0.66) - 0.001, 0.66), (0.0065, 0.035, 0.0012),
            (0, -1, 0), MAT["blouse"])
# Cuello de la blusa: dos picos pequeños
for s, suf in ((1, "L"), (-1, "R")):
    pts = [(s * 0.004, 0.735), (s * 0.026, 0.758), (s * 0.03, 0.722)]
    v = [(x, surface_y(blouse_rows, x, z) - 0.003, z) for x, z in pts]
    f = [(0, 1, 2)] if s > 0 else [(0, 2, 1)]
    make_object(f"Cuello.blusa.{suf}", v, f, MAT["blouse"], subsurf=2, solidify=0.002, sol_offset=0)

# ---------------------------------------------------------------- falda lápiz y cinturón
skirt, skirt_rows = lofted_body("Falda", [
    (0.255, 0.071, 0.057, 0.058),
    (0.35, 0.075, 0.059, 0.061),
    (0.47, 0.079, 0.061, 0.064),
    (0.55, 0.076, 0.057, 0.060),
    (0.62, 0.070, 0.052, 0.055),
], MAT["skirt"], nz=30, cap_top=True, subsurf=2, solidify=0.006)

belt_z = 0.603
rb = np.interp(belt_z, skirt_rows[:, 0], skirt_rows[:, 1]) + 0.003
ryb = np.interp(belt_z, skirt_rows[:, 0], skirt_rows[:, 2]) + 0.003
ring = lambda z, d: [(*superellipse(t, rb + d, ryb + d, ryb + d, 2.4), z)
                     for t in np.linspace(0, 2 * math.pi, 64, endpoint=False)]
bv, bf = loft([ring(belt_z - 0.009, 0), ring(belt_z + 0.009, 0)])
make_object("Cinturon", bv, bf, MAT["belt"], subsurf=1, solidify=0.004)
# Hebilla: aro dorado
bpy.ops.mesh.primitive_torus_add(major_radius=0.0085, minor_radius=0.0017, major_segments=32, minor_segments=10,
                                 location=(0, -ryb - 0.006, belt_z), rotation=(math.radians(90), 0, 0))
buckle = bpy.context.object
buckle.name = "Hebilla"
buckle.scale = (1.15, 0.8, 1.0)
for c in buckle.users_collection:
    c.objects.unlink(buckle)
root.objects.link(buckle)
buckle.data.materials.append(MAT["gold"])
for p in buckle.data.polygons:
    p.use_smooth = True

# ---------------------------------------------------------------- chaqueta
JACKET = [
    (0.392, 0.112, 0.074, 0.073),
    (0.45, 0.108, 0.072, 0.071),
    (0.55, 0.102, 0.068, 0.066),
    (0.63, 0.101, 0.067, 0.063),
    (0.69, 0.104, 0.062, 0.060),
    (0.712, 0.102, 0.056, 0.056),
    (0.73, 0.090, 0.049, 0.049),
    (0.746, 0.066, 0.041, 0.041),
    (0.758, 0.038, 0.034, 0.034),
]


def jacket_gap(z, rx):
    zs = [0.392, 0.47, 0.60, 0.70, 0.745, 0.758]
    ws = [0.020, 0.006, 0.026, 0.042, 0.034, 0.030]
    return float(np.interp(z, zs, ws))


jacket, jrows = lofted_body("Chaqueta", JACKET, MAT["jacket"], n=72, p=2.6, gap=jacket_gap, nz=44,
                            subsurf=2, solidify=0.007)


def jacket_front(x, z, off=0.0):
    return (x, surface_y(jrows, x, z, 2.6) - off, z)


# Solapas: tiras que siguen el borde de la abertura con muesca a la altura del pecho
LZ = np.linspace(0.605, 0.748, 18)
lw = np.interp(LZ, [0.605, 0.695, 0.700, 0.712, 0.716, 0.748], [0.006, 0.052, 0.032, 0.032, 0.042, 0.016])
for s, suf in ((1, "L"), (-1, "R")):
    U = np.linspace(0, 1, 6)
    cols = U if s > 0 else U[::-1]
    grid = []
    for z, w in zip(LZ, lw):
        x0 = jacket_gap(z, 0) - 0.003
        grid.append([jacket_front(s * (x0 + w * u), z, 0.007 + 0.006 * (1 - u) ** 2) for u in cols])
    nu = len(U)
    v = [p for r in grid for p in r]
    f = [(r * nu + i, r * nu + i + 1, (r + 1) * nu + i + 1, (r + 1) * nu + i)
         for r in range(len(grid) - 1) for i in range(nu - 1)]
    make_object(f"Solapa.{suf}", v, f, MAT["jacket"], subsurf=2, solidify=0.005, sol_offset=0)

# Bolsillos con tapa y botones
for s, suf in ((1, "L"), (-1, "R")):
    x, z = s * 0.064, 0.452
    rounded_box(f"Bolsillo.{suf}", jacket_front(x, z, 0.003), (0.024, 0.011, 0.0035), (s * 0.4, -1, 0),
                MAT["jacket"])
hit = jacket_front(-0.021, 0.452, 0.003)
ellipsoid("Boton.chaqueta.R", hit, (0.0055, 0.0028, 0.0055), MAT["btn_brown"], seg=20)
hit = jacket_front(0.027, 0.452, 0.003)
ellipsoid("Boton.chaqueta.L", hit, (0.0062, 0.003, 0.0062), MAT["btn_dark"], seg=20)

# Mangas: rectas, algo anchas, abiertas en el puño
for s, suf in ((1, "L"), (-1, "R")):
    path = bezier((s * 0.121, 0.004, 0.462), (s * 0.118, 0.004, 0.56), (s * 0.108, 0.002, 0.65),
                  (s * 0.090, 0.0, 0.695), 16)
    rad = [(0.0305 + 0.003 * (1 - t), 0.034 + 0.002 * (1 - t)) for t in np.linspace(0, 1, 16)]
    # Copa del hombro: anillos que se cierran
    path = np.vstack([path, [(s * 0.084, 0.0, 0.706), (s * 0.079, 0.0, 0.712)]])
    rad += [(0.024, 0.027), (0.012, 0.014)]
    tube(f"Manga.{suf}", path, rad, MAT["jacket"], n=28, cap_start=False, cap_end=True, solidify=0.004)

    # Manos tipo manopla con pulgar, asomando del puño
    ellipsoid(f"Mano.{suf}", (s * 0.122, 0.002, 0.43), (0.018, 0.024, 0.037), MAT["skin"],
              rot=(0, s * -4, 0), seg=32, subsurf=2)
    ellipsoid(f"Pulgar.{suf}", (s * 0.114, -0.018, 0.437), (0.0075, 0.0085, 0.017), MAT["skin"],
              rot=(10, s * 18, 0), seg=20)

# ---------------------------------------------------------------- piernas y botines
for s, suf in ((1, "L"), (-1, "R")):
    tube(f"Pierna.{suf}", [(s * 0.031, 0.0, 0.06), (s * 0.031, 0.0, 0.2), (s * 0.032, 0.0, 0.33)],
         [(0.0185, 0.0185), (0.0195, 0.0195), (0.021, 0.021)], MAT["skin"], cap_start=False, subsurf=1)

    BOOT = [  # z, rx, ryf, ryb, cy
        (0.014, 0.0275, 0.049, 0.033, -0.012),
        (0.030, 0.0285, 0.048, 0.033, -0.012),
        (0.046, 0.0285, 0.041, 0.032, -0.009),
        (0.062, 0.0272, 0.033, 0.030, -0.004),
        (0.078, 0.0265, 0.028, 0.028, -0.001),
        (0.105, 0.0262, 0.027, 0.027, 0.0),
        (0.135, 0.0262, 0.027, 0.027, 0.0),
    ]
    boot, brows = lofted_body(f"Botin.{suf}", BOOT, MAT["boots"], n=48, p=2.3, nz=18, cap_bottom=True,
                              subsurf=2, solidify=0.003)
    boot.location.x = s * 0.034
    sole_rows = [(z, 0.029, 0.051, 0.035, -0.012) for z in (0.0, 0.007, 0.015)]
    sole, _ = lofted_body(f"Suela.{suf}", sole_rows, MAT["sole"], n=48, p=2.6, nz=3, cap_bottom=True,
                          cap_top=True, subsurf=2)
    sole.location.x = s * 0.034

# ---------------------------------------------------------------- escena
world = bpy.data.worlds.new("Mundo")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.03, 0.032, 0.036, 1)

bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out))
print("Guardado:", out, "| objetos:", len(root.objects))
if glb:
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(glb), export_format="GLB", export_apply=True)
    print("Exportado:", glb)
