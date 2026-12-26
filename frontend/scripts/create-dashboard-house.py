"""Rebuild the original exterior-only dashboard asset with Blender 5.

blender --background --python frontend/scripts/create-dashboard-house.py
Produces a transparent render and an editable GLB, without touching live scenes.
"""
import math
import sys
from pathlib import Path
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "models"
OUTPUT.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, metallic=0, roughness=0.65):
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*color, 1)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    return result


plaster = material("Pearl grey plaster", (0.69, 0.71, 0.72))
trim = material("Chalk white frames", (0.88, 0.89, 0.88))
roof = material("Standing seam silver", (0.63, 0.66, 0.69), 0.25)
glass = material("Quiet grey glazing", (0.34, 0.39, 0.42), 0.35, 0.28)
window_light = glass.copy()
window_light.name = "Warm window light"
window_shader = window_light.node_tree.nodes["Principled BSDF"]
window_shader.inputs["Emission Color"].default_value = (0.72, 0.34, 0.08, 1)
window_shader.inputs["Emission Strength"].default_value = 1
panel = material("Graphite solar cells", (0.055, 0.067, 0.083), 0.18, 0.4)
cell_line = material("Solar cell fine grid", (0.10, 0.12, 0.14), 0.15)
base = material("Porcelain foundation", (0.79, 0.81, 0.78))


def box(name, location, scale, mat, bevel=0.025, rotation=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if rotation:
        obj.rotation_euler = rotation
    obj.data.materials.append(mat)
    if bevel:
        modifier = obj.modifiers.new("Soft architectural edges", "BEVEL")
        modifier.width = bevel
        modifier.segments = 3
        obj.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
    return obj


box("Floating foundation", (0, 0, 0.03), (8.2, 6.4, 0.22), base, 0.14)
box("Closed exterior walls", (0, 0, 1.77), (6.6, 4.8, 3.3), plaster, 0.045)
for x in [-3.3, 3.3]:
    mesh = bpy.data.meshes.new("Solid gable mesh")
    mesh.from_pydata([(x, -2.4, 3.42), (x, 2.4, 3.42), (x, 0, 5.12)], [], [(0, 1, 2)])
    mesh.update()
    obj = bpy.data.objects.new("Closed gable", mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(plaster)

angle = math.atan2(1.7, 2.4)
roof_length = math.hypot(2.7, 2.7 * 1.7 / 2.4)
for side in [-1, 1]:
    rotation = (-side * angle, 0, 0)
    box("Silver pitched roof", (0, side * 1.35, 5.12 - 1.35 * 1.7 / 2.4),
        (7.25, roof_length, 0.12), roof, 0.02, rotation)
    for i in range(19):
        box("Standing roof seam", (-3.5 + i * 7 / 18, side * 1.35, 5.20 - 1.35 * 1.7 / 2.4),
            (0.018, roof_length, 0.026), trim, 0.005, rotation)
    for x in [-3.63, 3.63]:
        box("Gable roof fascia", (x, side * 1.35, 5.12 - 1.35 * 1.7 / 2.4),
            (0.11, roof_length + 0.05, 0.17), trim, 0.012, rotation)

# Six individually framed modules on the front-facing roof, no floating overlays.
for index in range(6):
    x = (index - 2.5) * 1.04
    y = -1.35
    z = 5.12 + y * 1.7 / 2.4 + 0.16
    box("Solar module frame", (x, y, z), (1.01, 2.05, 0.065), glass, 0.014, (angle, 0, 0))
    box("Graphite photovoltaic module", (x, y - 0.012, z + 0.024), (0.965, 2.00, 0.025), panel, 0.008, (angle, 0, 0))
    for row in range(1, 12):
        offset = -1 + row * 2 / 12
        box("Fine cell row", (x, y + offset * math.cos(angle) - 0.027, z + offset * math.sin(angle) + 0.045),
            (0.96, 0.007, 0.005), cell_line, 0, (angle, 0, 0))
    for offset in [-0.24, 0, 0.24]:
        box("Fine cell column", (x + offset, y - 0.027, z + 0.045), (0.006, 2.0, 0.005), cell_line, 0, (angle, 0, 0))

# Exterior glazing is opaque: no interior geometry, furniture, appliances or props.
for x in [-1.8, 0.0, 1.8]:
    box("Front window reveal", (x, -2.425, 1.9), (1.27, 0.11, 1.68), trim, 0.025)
    box("Front opaque window", (x, -2.495, 1.9), (1.10, 0.035, 1.48), window_light, 0.01)
    box("Front window mullion", (x, -2.522, 1.9), (0.035, 0.025, 1.5), trim, 0.005)
    box("Window sill", (x, -2.52, 1.04), (1.39, 0.28, 0.085), trim, 0.015)
box("Gable upper window frame", (-3.34, 0, 3.43), (0.11, 1.45, 1.15), trim)
box("Gable upper opaque glazing", (-3.405, 0, 3.43), (0.025, 1.29, 0.99), window_light, 0.008)
box("Gable upper window divider", (-3.43, 0, 3.43), (0.025, 0.035, 1.02), trim, 0.003)
box("Entrance frame", (-3.35, -0.5, 1.27), (0.11, 1.2, 2.3), trim)
box("Closed entrance door", (-3.415, -0.5, 1.27), (0.04, 1.02, 2.12), roof, 0.012)
box("Door handle", (-3.46, -0.86, 1.32), (0.045, 0.035, 0.23), glass, 0.012)
box("Entrance step", (-3.65, -0.5, 0.19), (0.7, 1.5, 0.14), trim, 0.035)

# Small exterior details, all in the same quiet architectural palette.
def pipe(name, points, radius, mat):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 3
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for point, position in zip(spline.points, points):
        point.co = (*position, 1)
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)


for side in [-1, 1]:
    pipe("Rain gutter", [(-3.64, side * 2.73, 3.24), (3.64, side * 2.73, 3.24)], 0.055, roof)
    pipe("Corner downpipe", [(3.40, side * 2.73, 3.24), (3.40, side * 2.52, 2.98), (3.40, side * 2.52, 0.35), (3.62, side * 2.52, 0.24)], 0.037, roof)
box("Front foundation trim", (0, -2.43, 0.30), (6.62, 0.055, 0.16), trim, 0.01)
box("Entrance foundation trim", (-3.33, 0, 0.30), (0.055, 4.8, 0.16), trim, 0.01)
box("Exterior inverter housing", (-3.43, 1.18, 1.62), (0.24, 0.66, 0.98), trim, 0.045)
box("Inverter display", (-3.56, 1.18, 1.83), (0.025, 0.36, 0.16), glass, 0.009)
for index in range(5):
    box("Inverter ventilation", (-3.565, 1.18, 1.50 - index * 0.06), (0.02, 0.35, 0.012), roof, 0.003)
pipe("Solar exterior conduit", [(-3.41, 1.18, 2.12), (-3.41, 1.18, 2.75), (-3.41, 2.1, 2.75), (-3.41, 2.1, 3.45)], 0.018, roof)
box("Entrance wall light", (-3.43, -1.32, 2.48), (0.17, 0.16, 0.29), roof, 0.035)
box("Entrance light diffuser", (-3.53, -1.32, 2.48), (0.025, 0.11, 0.21), trim, 0.015)
for index in range(2):
    box("Path stepping stone", (-4.2 - index * 0.65, -0.5, 0.12), (0.46, 1.15, 0.10), base, 0.035)

scene = bpy.context.scene
scene.world = bpy.data.worlds.new("Soft studio")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.79, 0.81, 0.82, 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.65


def area(name, position, power, size):
    bpy.ops.object.light_add(type="AREA", location=position)
    light = bpy.context.object
    light.name = name
    light.data.energy = power
    light.data.shape = "DISK"
    light.data.size = size
    light.rotation_euler = (Vector((0, 0, 2)) - light.location).to_track_quat("-Z", "Y").to_euler()


area("Large softbox", (-6, -8, 12), 1600, 8)
area("Soft fill", (6, -1, 8), 900, 7)
area("Roof rim", (1, 7, 10), 1200, 6)
bpy.ops.object.camera_add(location=(-10.8, -15.5, 10.1))
camera = bpy.context.object
camera.rotation_euler = (Vector((0, 0, 2.25)) - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.type = "ORTHO"
camera.data.ortho_scale = 11.6
scene.camera = camera
scene.render.engine = "CYCLES"
scene.cycles.samples = 32
scene.cycles.use_denoising = True
scene.render.resolution_x = 1500
scene.render.resolution_y = 1200
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "AgX"
scene.render.filepath = str(OUTPUT / "solar-house.png")
bpy.ops.export_scene.gltf(filepath=str(OUTPUT / "solar-house.glb"), export_format="GLB", export_cameras=False, export_lights=False)
if "--model-only" not in sys.argv:
    bpy.ops.render.render(write_still=True)
print("SOLVEX_HOUSE_ASSETS_READY", OUTPUT)
