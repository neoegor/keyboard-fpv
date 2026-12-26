"""Run with Blender 4.1: blender -b --factory-startup --python-exit-code 1 -P assets/crane/build.py"""
from math import cos, sin, pi
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.length_unit = 'METERS'
scene.world = bpy.data.worlds.new('Studio sky')
scene.world.color = (0.32, 0.53, 0.72)

def paint(name, colour):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*[(v / 255) ** 2.2 for v in bytes.fromhex(colour)], 1)
    mat.roughness = 0.72
    return mat


GOLD = paint('Signal yellow', 'ffb513')
STEEL = paint('Graphite', '263346')
INK = paint('Cable', '101929')
RED = paint('Vermilion', 'fb472b')
WHITE = paint('Enamel', 'fff3cd')
GLASS = paint('Blue glass', '2699be')
STONE = paint('Ballast', 'aca999')

# One editable mesh per assembly. Local X runs along the jib, Z is up.
verts, faces, colours = [], [], []


def rod(a, b, diameter, colour=GOLD, sides=4, depth=None):
    a, b = Vector(a), Vector(b)
    axis = (b - a).normalized()
    right = axis.cross(Vector((0, 0, 1)) if abs(axis.z) < 0.999 else Vector((0, 1, 0))).normalized()
    up = axis.cross(right)
    start = len(verts)
    radius = diameter / 2
    for centre in (a, b):
        for i in range(sides):
            if sides == 4:
                x, y = [(1, 1), (-1, 1), (-1, -1), (1, -1)][i]
            else:
                x, y = cos(2 * pi * i / sides), sin(2 * pi * i / sides)
            verts.append(centre + right * (x * radius) + up * (y * (depth or diameter) / 2))
    faces.append(tuple(reversed(range(start, start + sides))))
    faces.append(tuple(range(start + sides, start + 2 * sides)))
    for i in range(sides):
        j, k = start + i, start + (i + 1) % sides
        faces.append((j, k, k + sides, j + sides))
    colours.extend([colour] * (sides + 2))


def box(x, y, z, w, d, h, colour=GOLD):
    rod((x - w / 2, y, z), (x + w / 2, y, z), d, colour, depth=h)


def assembly(name, bevel=0):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    materials = list(dict.fromkeys(colours))
    for mat in materials:
        mesh.materials.append(mat)
    for poly, colour in zip(mesh.polygons, colours):
        poly.material_index = materials.index(colour)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    if bevel:
        mod = obj.modifiers.new('Painted edges', 'BEVEL')
        mod.width = bevel
        mod.segments = 1
    verts.clear()
    faces.clear()
    colours.clear()


box(0, 0, 0.55, 5, 5, 1.1, STONE)
box(0, 0, 1.22, 4.6, 4.6, 0.24, STEEL)
for x in (-1.4, 1.4):
    for y in (-1.4, 1.4):
        box(x, y, 1.57, 0.85, 0.85, 0.46)
        for dx in (-0.29, 0.29):
            for dy in (-0.29, 0.29):
                rod((x+dx, y+dy, 1.8), (x+dx, y+dy, 1.91), 0.13, STEEL, 6)
assembly('01 • Footings', 0.035)

for s in (-1, 1):
    for t in (-1, 1):
        box(1.4*s, 1.4*t, 18, 0.26, 0.26, 33)
    for i in range(11):
        z = 1.5 + 3*i
        a = (-1)**i * 1.4
        rod((a, s*1.4, z), (-a, s*1.4, z+3), 0.17)
        rod((s*1.4, a, z), (s*1.4, -a, z+3), 0.17)
        box(0, s*1.4, z, 2.8, 0.15, 0.15)
        box(s*1.4, 0, z, 0.15, 2.8, 0.15)
    box(0.26*s, 1.19, 18, 0.06, 0.06, 33, STEEL)
for i in range(99):
    box(0, 1.19, 1.6+i/3, 0.52, 0.055, 0.055, STEEL)
for z in (10.5, 22.5, 34.5):
    box(0, 0, z, 3.5, 3.5, 0.22, STEEL)
assembly('02 • Tower and access ladder')

rod((0, 0, 34.58), (0, 0, 35.05), 3.3, GOLD, 24)
box(0, 0, 35.14, 4.5, 4.5, 0.28, STEEL)
for s in (-1, 1):
    for t in (-1, 1):
        rod((1.7*s, 1.2*t, 35.2), (0, 0.38*t, 42.8), 0.29)
    for z in (38, 40, 42):
        w = (42.8-z)*0.45
        box(0, s*(0.38+w*0.24), z, w, 0.15, 0.15)
    for x in (-33, -17, 10.5):
        rod((0, s*0.38, 42.8), (x, 0, 37.2), 0.072, STEEL, 8)
box(0, 0, 42.8, 0.7, 1.2, 0.4, STEEL)
rod((0, 0, 43), (0, 0, 43.38), 0.21, RED, 8)
assembly('03 • Slewing ring and suspension')

for i in range(16):
    x = -36 + 3*i
    paintwork = RED if i in (0, 2, 15) else WHITE if i == 1 else GOLD
    box(x+1.5, 0, 37.2, 3, 0.21, 0.21, paintwork)
    for s in (-1, 1):
        box(x+1.5, s, 35.3, 3, 0.21, 0.24, paintwork)
        for dx in (0, 3):
            rod((x+dx, s, 35.3), (x+1.5, 0, 37.2), 0.125, paintwork)
    box(x, 0, 35.3, 0.15, 2, 0.15, paintwork)
    rod((x, -1, 35.3), (x+3, 1, 35.3), 0.115, paintwork)
for x in (-36, 12):
    box(x, 0, 35.3, 0.2, 2.1, 0.2, RED)
    for s in (-1, 1):
        rod((x, s, 35.3), (x, 0, 37.2), 0.18, RED)
for x in (-33, -17, 10.5):
    box(x, 0, 37.2, 0.48, 0.42, 0.4, STEEL)
assembly('04 • Triangular lattice jib')

box(7, 0, 35.18, 10.4, 3.1, 0.27, STEEL)
for i in range(5):
    box(8.15+i*0.82, 0, 34.25, 0.76, 2.9, 2.8, STONE)
for s in (-1, 1):
    box(7, 1.46*s, 36.38, 10.3, 0.085, 0.085)
    for i in range(9):
        box(2+i*1.25, 1.46*s, 35.8, 0.08, 0.08, 1.2)
    box(5.1, s*1.5, 36.24, 4.8, 0.13, 1.6, STEEL)
    for i in range(7):
        box(3.2+i*0.4, s*1.59, 36.3, 0.15, 0.06, 0.86, GOLD)
    box(9.8, s*1.51, 34.4, 4.14, 0.14, 0.64, RED)
assembly('05 • Counterweights and service deck', 0.025)

box(-1.4, -1.72, 35.33, 3, 1.8, 0.25, STEEL)
box(-1.65, -1.82, 35.78, 2.2, 1.5, 0.74)
box(-1.65, -1.82, 36.96, 2.14, 1.45, 1.64, GLASS)
for x in (-2.72, -1.84, -0.58):
    for y in (-2.55, -1.09):
        box(x, y, 36.92, 0.09, 0.09, 1.76, INK)
box(-1.65, -1.82, 36.15, 2.28, 1.56, 0.11, INK)
box(-1.65, -1.82, 37.77, 2.38, 1.68, 0.13, STEEL)
box(-1.73, -1.82, 37.92, 2.66, 1.85, 0.18)
box(-2.87, -1.82, 35.82, 0.12, 0.75, 0.25, WHITE)
assembly('06 • Operator cab', 0.027)

box(-26, 0, 34.93, 1.95, 2.45, 0.44, STEEL)
for s in (-1, 1):
    for x in (-26.63, -25.37):
        rod((x, s*0.85, 35.2), (x, s*1.22, 35.2), 0.52, INK, 12)
    rod((-26+s*0.33, 0, 34.8), (-26+s*0.33, 0, 25.25), 0.058, INK, 8)
box(-26, 0, 25.28, 1.15, 0.72, 0.98, RED)
for y in (-0.37, 0.37):
    for x in (-26.31, -26, -25.69):
        rod((x-0.13, y, 24.9), (x+0.13, y, 25.65), 0.14, INK)
rod((-26, 0, 24.8), (-26, 0, 24.45), 0.21, STEEL, 10)
points = [(-26+0.42*cos(a), 0, 24.04+0.42*sin(a)) for a in (pi/2+i*pi/10 for i in range(17))]
for a, b in zip(points, points[1:]):
    rod(a, b, 0.18, STEEL, 8)
assembly('07 • Travelling hoist and hook')

scene.render.engine = 'BLENDER_WORKBENCH'
shade = scene.display.shading
shade.light = 'STUDIO'
shade.color_type = 'MATERIAL'
shade.show_cavity = True
shade.cavity_type = 'WORLD'
shade.show_object_outline = True
shade.object_outline_color = (0.02, 0.03, 0.05)
shade.background_type = 'WORLD'
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
camera = bpy.data.objects.new('Preview', bpy.data.cameras.new('Preview'))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = 'ORTHO'

def preview(name, target, direction, width, height, scale):
    camera.location = Vector(target) + Vector(direction)
    camera.rotation_euler = (-Vector(direction)).to_track_quat('-Z', 'Y').to_euler()
    camera.data.ortho_scale = scale
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.filepath = str(ROOT / name)
    bpy.ops.render.render(write_still=True)


preview('detail.png', (-7, 0, 35), (-23, -52, 14), 1600, 800, 42)
preview('preview.png', (-12, 0, 22), (-16, -70, 18), 1440, 1440, 54)
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        view = area.spaces.active
        view.region_3d.view_perspective = 'CAMERA'
        view.shading.color_type = 'MATERIAL'
        view.overlay.show_overlays = False

bpy.ops.export_scene.gltf(filepath=str(ROOT / 'crane.glb'), export_format='GLB', export_apply=True,
                          export_cameras=False, export_lights=False)
scene.render.filepath = '//preview.png'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'crane.blend'))
