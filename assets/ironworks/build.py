"""Build Ironworks with Blender 4.1 in background mode. See README.md."""
import json
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.world = bpy.data.worlds.new('Ironworks')
scene.world.color = (0.32, 0.53, 0.72)
scene.unit_settings.system = 'METRIC'
palette = json.loads((ROOT / 'palette.json').read_text())


def paint(name, hex_colour):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*[(v / 255) ** 2.2 for v in bytes.fromhex(hex_colour.lstrip('#'))], 1)
    mat.roughness = 0.75
    return mat


STEEL = paint('Mill steel', '344459')
INK = paint('Black rubber', '172135')
SLAB = paint('Cast concrete', 'd4cbbc')
WHITE = paint('Ivory', 'fff5dc')
TEAL = paint('Mill teal', '23878b')
RED = paint('Mill orange', 'e94e32')
GOLD = paint('Safety paint', 'ffb526')
ZINC = paint('Zinc', 'a4b7c1')
PAINT = {key: paint('Cargo.' + key, colour) for key, colour in palette.items()}


def collection(name):
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    return group


# The layout uses game coordinates. Convert to Blender's Z-up frame at the mesh boundary.
def point(x, y, z):
    return Vector((x, -z, y))


vertices, faces, colours = [], [], []


def tube(a, b, width, colour, sides=4, depth=None):
    a, b = point(*a), point(*b)
    axis = (b - a).normalized()
    u = axis.cross(Vector((0, 0, 1)) if abs(axis.z) < 0.999 else Vector((0, 1, 0))).normalized()
    v = axis.cross(u)
    start = len(vertices)
    for centre in (a, b):
        for i in range(sides):
            if sides == 4:
                du, dv = [(1, 1), (-1, 1), (-1, -1), (1, -1)][i]
            else:
                du, dv = cos(2*pi*i/sides), sin(2*pi*i/sides)
            vertices.append(centre + u * (du * width / 2) + v * (dv * (depth or width) / 2))
    faces.append(tuple(reversed(range(start, start + sides))))
    faces.append(tuple(range(start + sides, start + 2*sides)))
    for i in range(sides):
        j, k = start + i, start + (i + 1) % sides
        faces.append((j, k, k + sides, j + sides))
    colours.extend([colour] * (sides + 2))


def box(x, y, z, w, h, d, colour):
    tube((x-w/2, y, z), (x+w/2, y, z), d, colour, depth=h)


def finish(group, name, location=(0, 0, 0), bevel=0):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    materials = list(dict.fromkeys(colours))
    for mat in materials:
        mesh.materials.append(mat)
    for poly, colour in zip(mesh.polygons, colours):
        poly.material_index = materials.index(colour)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    group.objects.link(obj)
    obj.location = point(*location)
    if bevel:
        mod = obj.modifiers.new('Painted edges', 'BEVEL')
        mod.width = bevel
        mod.segments = 1
    vertices.clear()
    faces.clear()
    colours.clear()
    return obj


def duplicate(group, obj, location):
    instance = obj.copy()
    instance.location = point(*location)
    group.objects.link(instance)
    return instance


def cranes():
    with bpy.data.libraries.load(str(ROOT.parent / 'crane' / 'crane.blend')) as (source, target):
        target.objects = [name for name in source.objects if name != 'Preview']
    for name, x, z, height in [('West crane', 14, -12, 35), ('East crane', 48, 36, 26)]:
        group = collection(name)
        pivot = bpy.data.objects.new(name, None)
        group.objects.link(pivot)
        pivot.location = point(x, 0, z)
        for part in target.objects:
            if part.type != 'MESH':
                continue
            obj = part.copy()
            obj.parent = pivot
            group.objects.link(obj)
            if part.name.startswith('02'):
                obj.scale.z = (height - 0.5) / 34.5
            elif not part.name.startswith('01'):
                obj.location.z = height - 35


def cargo(group, colour):
    shell = PAINT[colour]
    box(0, 1.4, 0, 5.78, 2.58, 2.38, shell)
    for s in (-1, 1):
        for y in (0.09, 2.71):
            box(0, y, s*1.21, 6, 0.18, 0.16, shell)
            box(s*2.91, y, 0, 0.18, 0.18, 2.58, shell)
        for i in range(18):
            x = -2.635 + 0.31*i
            box(x, 1.4, s*1.212, 0.19, 2.46, 0.09, shell)
        box(0, 1.95, s*1.264, 2.1, 0.52, 0.035, INK)
        for i in range(3):
            tube((-0.9+i*0.25, 1.78, s*1.29), (-0.68+i*0.25, 2.12, s*1.29), 0.105, WHITE)
        box(0.42, 2.03, s*1.29, 1.03, 0.09, 0.03, WHITE)
        box(0.29, 1.86, s*1.29, 0.77, 0.07, 0.03, WHITE)
        for t in (-1, 1):
            box(s*2.91, 1.4, t*1.21, 0.18, 2.8, 0.18, shell)
            for y in (0.1, 2.7):
                box(s*2.91, y, t*1.21, 0.19, 0.2, 0.19, STEEL)
            box(s*2.9, 1.4, t*0.57, 0.08, 2.38, 1.08, shell)
            for dz in (0.22, 0.88):
                box(s*2.96, 1.4, t*dz, 0.055, 2.48, 0.055, ZINC)
                for y in (0.38, 1.15, 2.42):
                    box(s*2.97, y, t*dz, 0.07, 0.08, 0.12, STEEL)
            box(s*3, 1.05, t*0.5, 0.035, 0.06, 0.63, INK)
        box(s*2.95, 2.02, 0.57, 0.04, 0.26, 0.39, WHITE)
    for i in range(16):
        box(-2.625+i*0.35, 2.72, 0, 0.16, 0.08, 2.31, shell)
    return finish(group, 'Cargo ' + colour)


def containers():
    group = collection('Freight')
    prototypes = {}
    for x, z in [(-18, -6), (30, 8), (-40, -44), (-18, 32), (34, -60), (6, 39)]:
        for colour, pos in [('orange', (x, 0, z)), ('ocean', (x, 0, z-3)),
                            ('yellow', (x+0.5, 2.8, z-3)), ('ocean', (x+8, 0, z))]:
            if colour not in prototypes:
                prototypes[colour] = cargo(group, colour)
                prototypes[colour].location = point(*pos)
            else:
                duplicate(group, prototypes[colour], pos)


def tower(x, z, floors, accent):
    group = collection(f'Tower {floors:02d}')
    height = floors * 5
    for dx in (-10, 0, 10):
        for dz in (-9, 0, 9):
            if dx == dz == 0:
                continue
            box(dx, height/2, dz, 0.75, height, 0.75, SLAB)
            box(dx, 0.8, dz, 0.82, 1.6, 0.82, accent)
            box(dx, 1.5, dz, 0.84, 0.15, 0.84, WHITE)
    finish(group, 'Concrete columns', (x, 0, z), 0.04)
    for i in range(1, floors+1):
        for side in (-1, 1):
            box(side*8, 0, 0, 7, 0.5, 21, SLAB)
            box(0, 0, side*7.5, 9, 0.5, 6, SLAB)
            box(0, 0, side*10.51, 23, 0.24, 0.06, accent)
            box(side*11.51, 0, 0, 0.06, 0.24, 21, accent)
            box(side*4.62, 0.26, 0, 0.23, 0.025, 9.46, GOLD)
            box(0, 0.26, side*4.62, 9, 0.025, 0.23, GOLD)
            for dx in (-5, 5):
                box(dx, -0.46, side*9, 9.5, 0.42, 0.44, STEEL)
                box(dx, -0.69, side*9, 4, 0.06, 0.2, WHITE)
        box(-7, -2.5, 0, 5, 5, 0.45, accent if i % 2 else STEEL)
        for y in (-0.75, -4.25):
            box(5, y, -9, 9.5, 1, 0.4, accent)
        finish(group, f'Deck {i:02d}', (x, i*5, z))
        lettering(group, f'{i:02d}', (x-7, i*5-2.5, z+0.24), 2.35)
    box(-8, 1.5, 6, 5, 2.6, 4, STEEL)
    for i in range(5):
        box(-8, 0.8+i*0.34, 8.02, 4, 0.12, 0.12, ZINC)
    for dx in (-9, -7):
        tube((dx, 2.8, 6), (dx, 3.2, 6), 1.55, ZINC, 12)
        tube((dx, 3.2, 6), (dx, 3.24, 6), 1.24, INK, 12)
    finish(group, 'Roof extractors', (x, height, z))


def lettering(group, text, location, size):
    font = bpy.data.curves.new(text, 'FONT')
    font.body = text
    font.align_x = 'CENTER'
    font.align_y = 'CENTER'
    font.size = size
    font.shear = 0.18
    font.resolution_u = 3
    font.materials.append(WHITE)
    obj = bpy.data.objects.new('Stencil ' + text, font)
    group.objects.link(obj)
    obj.rotation_euler.x = pi/2
    obj.location = point(*location)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    obj.select_set(False)


def bridge():
    group = collection('Skybridge')
    box(0, 0, 0, 19, 0.5, 6.4, STEEL)
    for z in (-3, 3):
        for y in (0.5, 2.5):
            box(0, y, z, 21, 0.24, 0.3, TEAL)
        for i in range(8):
            x = i*3 - 10.5
            box(x, 1.4, z, 0.25, 2.4, 0.32, TEAL)
            if i < 7:
                a, b = (0.5, 2.5) if i % 2 == 0 else (2.5, 0.5)
                tube((x, a, z), (x+3, b, z), 0.2, TEAL)
        for x in range(-9, 10, 2):
            box(x, 0, z*1.07, 1, 0.4, 0.08, GOLD)
    finish(group, 'Bridge girders', (1, 10, -26))


def loading_bays():
    group = collection('Loading bays')
    for i in range(3):
        x = (i-1)*11
        box(0, 6.4, 0, 11, 0.6, 26, STEEL)
        for side in (-1, 1):
            box(0, 7.6, side*13, 11, 2, 0.5, RED if i == 1 else TEAL)
            box(0, 8.65, side*13, 11, 0.15, 0.72, STEEL)
        for dz in range(-12, 13, 4):
            box(0, 6, dz, 10.8, 0.25, 0.3, GOLD)
            box(0, 5.84, dz, 5, 0.08, 0.35, WHITE)
        for dx in range(-5, 6):
            box(dx, 6.74, 0, 0.11, 0.1, 25.6, ZINC)
        finish(group, f'Tunnel {i+1}', (x, 0, -68))
        lettering(group, f'BAY 0{i+1}', (x, 7.6, -54.73), 1.86)
    for x in (-16.5, -5.5, 5.5, 16.5):
        box(x, 3.2, 0, 0.6, 6.4, 26, SLAB)
        for dz in (-13, 13):
            box(x, 1, dz, 0.68, 2, 0.2, GOLD)
            for y in (0.4, 1.24):
                box(x, y, dz*1.002, 0.7, 0.35, 0.2, INK)
    finish(group, 'Tunnel walls', (0, 0, -68))


def perimeter():
    group = collection('Stacks and steelwork')
    for i in range(3):
        h = 22 + 6*i
        for j in range(6):
            y = h - j*2
            tube((0, y-2, 0), (0, y, 0), 4, RED if j % 2 == 0 else SLAB, 16)
        tube((0, 0, 0), (0, h-12, 0), 4, SLAB, 16)
        for y in (1, h-12, h):
            tube((0, y, 0), (0, y+0.55, 0), 4.4, STEEL, 16)
        tube((0, h+0.55, 0), (0, h+0.58, 0), 3.8, INK, 16)
        stack = finish(group, 'Exhaust', (-56, 0, i*12-28))
        duplicate(group, stack, (55, 0, i*12-28))
    for x in (-9, 9):
        box(x, 4, 0, 0.45, 8, 0.45, RED)
        box(x, 0.65, 0, 1, 1.3, 1, STEEL)
        tube((x, 6, 0), (x*0.78, 8, 0), 0.22, RED)
    box(0, 8, 0, 18.5, 0.5, 0.5, RED)
    for x in (-7, 0, 7):
        box(x, 8.34, 0, 1.2, 0.18, 0.32, WHITE)
    portal = finish(group, 'Red gantry', (0, 0, 10))
    for z in range(16, 35, 6):
        duplicate(group, portal, (0, 0, z))
    for dx in (-2, 2):
        for dz in (-7, 7):
            box(dx, 8, dz, 0.2, 16, 0.2, STEEL)
            box(dx, 0.4, dz, 0.62, 0.8, 0.62, SLAB)
        for y in range(4, 17, 4):
            box(dx, y, 0, 0.25, 0.25, 14, GOLD)
            box(0, y, dx*3.5, 4, 0.25, 0.25, GOLD)
    scaffold = finish(group, 'Scaffold', (-37, 0, -3))
    duplicate(group, scaffold, (39, 0, -3))


cranes()
containers()
tower(-20, -23, 4, TEAL)
tower(22, -32, 6, RED)
tower(-44, 26, 3, RED)
bridge()
loading_bays()
perimeter()

scene.render.engine = 'BLENDER_WORKBENCH'
shade = scene.display.shading
shade.color_type = 'MATERIAL'
shade.show_object_outline = True
shade.show_cavity = True
shade.cavity_type = 'WORLD'
shade.background_type = 'WORLD'
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_percentage = 100
camera = bpy.data.objects.new('Overview', bpy.data.cameras.new('Overview'))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = 'ORTHO'
camera.location = (85, -145, 105)
camera.rotation_euler = (Vector((0, 15, 10)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
camera.data.ortho_scale = 174
camera.data.clip_end = 450
scene.render.resolution_x = 1600
scene.render.resolution_y = 1200
scene.render.filepath = str(ROOT / 'preview.png')
bpy.ops.render.render(write_still=True)
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        view = area.spaces.active
        view.region_3d.view_perspective = 'CAMERA'
        view.shading.color_type = 'MATERIAL'
        view.overlay.show_overlays = False

bpy.ops.export_scene.gltf(filepath=str(ROOT / 'ironworks.glb'), export_format='GLB', export_apply=True,
                          export_cameras=False, export_lights=False)
scene.render.filepath = '//preview.png'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'ironworks.blend'))
