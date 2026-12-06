# Exporta un .blend a .glb para la app.
# Uso: blender -b assets/BASEmodel.blend --python scripts/export-model.py -- public/models/base.glb
# (assets/BASEmodel.blend sale de scripts/prepare-model.py)
import sys
import bpy

out = sys.argv[sys.argv.index("--") + 1]

# Solo malla y esqueleto: la cámara y la luz las pone el visor
for ob in bpy.data.objects:
    ob.select_set(ob.type in {"MESH", "ARMATURE"})

bpy.ops.export_scene.gltf(
    filepath=out,
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_animations=True,
    export_skins=True,
    export_def_bones=True,  # sin los huesos de control (IK)
    export_animation_mode="ACTIONS",
)
print("Exportado:", out)
