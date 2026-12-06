# Humano realista (MPFB) con proporciones de figura estilizada tipo muñeca:
# cabeza grande, cuello corto, cuerpo y extremidades finos, manos y pies pequeños.
# Conserva la malla anatómica, el esqueleto completo (dedos incluidos) y los pesos.
# Requiere la extensión MPFB.
# Uso: blender -b --python scripts/doll-human.py -- assets/doll-human.blend
import os
import sys
import bpy

from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService

out = sys.argv[sys.argv.index("--") + 1]

bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------------------------------------------------------------- cuerpo base
macros = TargetService.get_default_macro_info_dict()
macros.update(gender=0.0, age=0.5, muscle=0.45, weight=0.3, height=0.5,
              proportions=0.5, cupsize=0.2, firmness=0.5)
body = HumanService.create_human(macro_detail_dict=macros, feet_on_ground=True)
body.name = "Humano"
rig = HumanService.add_builtin_rig(body, "default", import_weights=True)
rig.name = "Esqueleto"

# ---------------------------------------------------------------- proporciones
# Escala por hueso: (ancho X, largo Y, fondo Z) en ejes locales del hueso.
# Y es a lo largo del hueso: < 1 acorta el segmento.
THIN_ARM = (0.68, 1.0, 0.68)
THIN_LEG = (0.72, 1.0, 0.72)
SCALE = {
    "head": (2.3, 1.95, 2.05),
    "neck01": (0.72, 0.75, 0.72), "neck02": (0.72, 0.75, 0.72), "neck03": (0.72, 0.75, 0.72),
    "spine01": (0.80, 1.0, 0.85), "spine02": (0.80, 1.0, 0.85), "spine03": (0.80, 1.0, 0.85),
    "spine04": (0.82, 1.0, 0.85), "spine05": (0.85, 1.0, 0.88),
    "breast": (0.6, 0.6, 0.6),
    "clavicle": (0.85, 0.80, 0.85), "shoulder01": (0.75, 0.85, 0.75),
    "upperarm01": THIN_ARM, "upperarm02": THIN_ARM,
    "lowerarm01": THIN_ARM, "lowerarm02": THIN_ARM,
    "wrist": (0.82, 0.82, 0.82), "metacarpal": (0.82, 0.82, 0.82), "finger": (0.82, 0.82, 0.82),
    "pelvis": (0.85, 1.0, 0.85),
    "upperleg01": THIN_LEG, "upperleg02": THIN_LEG,
    "lowerleg01": (0.70, 1.0, 0.70), "lowerleg02": (0.70, 1.0, 0.70),
    "foot": (0.85, 0.85, 0.85), "toe": (0.85, 0.85, 0.85),
}


def scale_for(name):
    base = name.split(".")[0]
    if base in SCALE:
        return SCALE[base]
    for key, val in SCALE.items():  # finger2-3, metacarpal1, toe4-2...
        if base.startswith(key) and key in ("finger", "metacarpal", "toe"):
            return val
    return None


# Los huesos de la cara siguen la escala de la cabeza; el resto ignora la del padre
# para que cada segmento tenga solo su propia escala (sin acumular).
face = {b.name for b in rig.data.bones["head"].children_recursive}
for b in rig.data.bones:
    if b.name not in face:
        b.inherit_scale = "NONE"

for pb in rig.pose.bones:
    s = scale_for(pb.name)
    if s:
        pb.scale = s

# ---------------------------------------------------------------- fijar como reposo
bpy.context.view_layer.update()
bpy.context.view_layer.objects.active = body
body.select_set(True)
if body.data.shape_keys:  # los macros de MPFB van en shape keys: hornearlas
    bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
arm_mod = next(m for m in body.modifiers if m.type == "ARMATURE")
mod_name = arm_mod.name
bpy.ops.object.modifier_apply(modifier=mod_name)

body.select_set(False)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
bpy.ops.object.mode_set(mode="POSE")
bpy.ops.pose.select_all(action="SELECT")
bpy.ops.pose.armature_apply(selected=False)
bpy.ops.object.mode_set(mode="OBJECT")
for b in rig.data.bones:
    b.inherit_scale = "FULL"

new_mod = body.modifiers.new(mod_name, "ARMATURE")
new_mod.object = rig
# Primero en la pila, como lo deja MPFB
bpy.ops.object.modifier_move_to_index(modifier=mod_name, index=0)

bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out))
zs = [(body.matrix_world @ v.co).z for v in body.data.vertices]
print("Guardado:", out, "| huesos:", len(rig.data.bones), "| alto:", round(max(zs) - min(zs), 3))
