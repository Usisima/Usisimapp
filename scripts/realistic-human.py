# Genera un humano realista con MPFB (MakeHuman para Blender, salida CC0):
# malla anatómica continua + esqueleto con dedos de 3 falanges y pesos de piel.
# Requiere la extensión MPFB instalada en Blender.
# Uso: blender -b --python scripts/realistic-human.py -- assets/realistic-human.blend [mujer|hombre]
import os
import sys
import bpy

from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService

args = sys.argv[sys.argv.index("--") + 1:]
out = args[0]
sexo = args[1] if len(args) > 1 else "hombre"

bpy.ops.wm.read_factory_settings(use_empty=True)

macros = TargetService.get_default_macro_info_dict()
macros["gender"] = 1.0 if sexo == "hombre" else 0.0
macros["age"] = 0.5        # adulto (~25 años)
macros["muscle"] = 0.55
macros["weight"] = 0.5
macros["height"] = 0.5
macros["proportions"] = 0.6  # proporciones idealizadas

body = HumanService.create_human(macro_detail_dict=macros, feet_on_ground=True)
body.name = "Humano"
rig = HumanService.add_builtin_rig(body, "default", import_weights=True)
rig.name = "Esqueleto"

bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out))
print("Guardado:", out, "| huesos:", len(rig.data.bones), "| vertices:", len(body.data.vertices))
print("Macros:", {k: macros[k] for k in macros if not isinstance(macros[k], dict)})
