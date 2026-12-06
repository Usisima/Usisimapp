# Genera el modelo 3D de humano más simple posible: cabeza, torso, brazos y piernas.
# Uso: blender -b --python scripts/simple-human.py -- assets/simple-human.blend
import os
import sys
import bpy

out = sys.argv[sys.argv.index("--") + 1]

# Escena vacía
bpy.ops.wm.read_factory_settings(use_empty=True)

mat = bpy.data.materials.new("Piel")
mat.diffuse_color = (0.85, 0.65, 0.5, 1.0)


def parte(nombre, tipo, loc, escala):
    if tipo == "esfera":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, location=loc)
    else:
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, location=loc)
    ob = bpy.context.object
    ob.name = nombre
    ob.scale = escala
    ob.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return ob


# Medidas en metros, de pie sobre el suelo (z = 0), ~1.8 m de alto
partes = [
    parte("Cabeza", "esfera", (0, 0, 1.65), (0.13, 0.13, 0.15)),
    parte("Torso", "cilindro", (0, 0, 1.15), (0.2, 0.12, 0.3)),
    parte("Brazo.L", "cilindro", (0.28, 0, 1.15), (0.05, 0.05, 0.3)),
    parte("Brazo.R", "cilindro", (-0.28, 0, 1.15), (0.05, 0.05, 0.3)),
    parte("Pierna.L", "cilindro", (0.1, 0, 0.425), (0.07, 0.07, 0.425)),
    parte("Pierna.R", "cilindro", (-0.1, 0, 0.425), (0.07, 0.07, 0.425)),
]

# Unir todo en una sola malla
bpy.ops.object.select_all(action="DESELECT")
for ob in partes:
    ob.select_set(True)
bpy.context.view_layer.objects.active = partes[1]
bpy.ops.object.join()
humano = bpy.context.object
humano.name = "Humano"
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out))
print("Guardado:", out)
