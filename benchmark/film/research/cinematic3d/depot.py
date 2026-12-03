"""Procedural industrial set for the depot sight-plane experiment."""

import math
import random

import bpy
from mathutils import Vector


def textured(name, low, high, *, metal=0.0, rough=(0.45, 0.8), scale=3.0, relief=0.017, grain=95.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*high, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links.new
    shader = next(node for node in nodes if node.type == 'BSDF_PRINCIPLED')
    shader.inputs['Metallic'].default_value = metal

    coords = nodes.new('ShaderNodeTexCoord')
    weather = nodes.new('ShaderNodeTexNoise')
    weather.inputs['Scale'].default_value = scale
    weather.inputs['Detail'].default_value = 4.0
    weather.inputs['Roughness'].default_value = 0.71
    links(coords.outputs['Object'], weather.inputs['Vector'])

    pigment = nodes.new('ShaderNodeValToRGB')
    for element, position, color in zip(pigment.color_ramp.elements, (0.25, 0.77), (low, high)):
        element.position = position
        element.color = (*color, 1)
    links(weather.outputs['Fac'], pigment.inputs[0])
    links(pigment.outputs['Color'], shader.inputs['Base Color'])

    roughness = nodes.new('ShaderNodeMapRange')
    for key, value in zip(('From Min', 'From Max', 'To Min', 'To Max'), (0.28, 0.68, *rough)):
        roughness.inputs[key].default_value = value
    links(weather.outputs['Fac'], roughness.inputs['Value'])
    links(roughness.outputs['Result'], shader.inputs['Roughness'])

    grit = nodes.new('ShaderNodeTexNoise')
    grit.inputs['Scale'].default_value = grain
    grit.inputs['Detail'].default_value = 2.0
    links(coords.outputs['Object'], grit.inputs['Vector'])
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.28
    bump.inputs['Distance'].default_value = relief
    links(grit.outputs['Fac'], bump.inputs['Height'])
    links(bump.outputs['Normal'], shader.inputs['Normal'])
    return mat


def luminous(name, color, strength):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = next(node for node in mat.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Emission Color'].default_value = (*color, 1)
    shader.inputs['Emission Strength'].default_value = strength
    shader.inputs['Roughness'].default_value = 0.37
    return mat


def mesh_part(collection, name, vertices, faces, material, *, bevel=0.0, parent=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.parent = parent
    mesh.materials.append(material)
    if bevel:
        edges = obj.modifiers.new('Machined edges', 'BEVEL')
        edges.width = bevel
        edges.segments = 2
        edges.harden_normals = True
    return obj


def build_depot():
    """Build the set and return the shutter parent with a local bottom at z=0."""
    collection = bpy.data.collections.new('Depot | architecture and machinery')
    bpy.context.scene.collection.children.link(collection)
    rng = random.Random(37)

    concrete = textured('Aggregate concrete', (0.065, 0.070, 0.073), (0.30, 0.294, 0.267),
                        scale=1.5, relief=0.038, grain=68)
    patch = textured('Repaired concrete', (0.10, 0.095, 0.087), (0.26, 0.242, 0.202),
                     scale=3.8, relief=0.027)
    floor = textured('Wet depot concrete', (0.025, 0.031, 0.033), (0.17, 0.163, 0.139),
                     rough=(0.23, 0.67), scale=1.25, relief=0.007)
    coal = textured('Soot-stained steel', (0.013, 0.018, 0.023), (0.065, 0.082, 0.090),
                    metal=0.64, rough=(0.34, 0.69), relief=0.008)
    blue = textured('Blue-grey enamel on structural steel', (0.029, 0.057, 0.071),
                    (0.123, 0.188, 0.201), metal=0.53, rough=(0.46, 0.66), scale=4.8, relief=0.010)
    iron = textured('Brushed exposed steel', (0.095, 0.102, 0.112), (0.31, 0.34, 0.37),
                    metal=0.88, rough=(0.24, 0.41), scale=7.5, relief=0.006)
    zinc = textured('Dark galvanised shutter slats', (0.055, 0.068, 0.076), (0.22, 0.25, 0.252),
                    metal=0.76, rough=(0.37, 0.66), scale=6.8, relief=0.004)
    rust = textured('Burnt sienna corrosion', (0.063, 0.025, 0.014), (0.21, 0.090, 0.042),
                    metal=0.38, rough=(0.60, 0.83), scale=8.0, relief=0.019)
    ochre = textured('Faded ochre safety enamel', (0.25, 0.115, 0.033), (0.48, 0.285, 0.080),
                     metal=0.15, rough=(0.45, 0.73), scale=11.0, relief=0.008)
    rubber = textured('Tar and joint seals', (0.009, 0.010, 0.012), (0.030, 0.041, 0.045),
                      rough=(0.66, 0.88), scale=16.0, relief=0.007)
    glass = luminous('Dull blue glazing', (0.154, 0.255, 0.285), 0.58)
    dim_glass = luminous('Dark blue glazing', (0.074, 0.132, 0.15), 0.28)
    sodium = luminous('Amber practical diffuser', (1.0, 0.49, 0.16), 5.0)
    white = luminous('Fluorescent practical diffuser', (0.58, 0.78, 0.88), 4.0)

    def box(name, location, size, material, edge=0.0, parent=None):
        x, y, z = (axis / 2 for axis in size)
        vertices = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
                    (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
        faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        obj = mesh_part(collection, name, vertices, faces, material, bevel=edge, parent=parent)
        obj.location = location
        return obj

    def tube(name, start, end, radius, material, *, sides=12, parent=None):
        start, end = Vector(start), Vector(end)
        delta = end - start
        vertices = [(radius * math.cos(2 * math.pi * i / sides), radius * math.sin(2 * math.pi * i / sides), z)
                    for z in (-delta.length / 2, delta.length / 2) for i in range(sides)]
        faces = [tuple(reversed(range(sides))), tuple(range(sides, sides * 2))]
        faces.extend((i, (i + 1) % sides, (i + 1) % sides + sides, i + sides) for i in range(sides))
        obj = mesh_part(collection, name, vertices, faces, material, parent=parent)
        obj.location = (start + end) / 2
        obj.rotation_mode = 'QUATERNION'
        obj.rotation_quaternion = delta.to_track_quat('Z', 'Y')
        for polygon in obj.data.polygons[2:]:
            polygon.use_smooth = True
        return obj

    # Continuous slab and shallow maintenance tracks. The rails sit almost flush with the slab.
    box('Slab', (0, 5, -0.16), (11.4, 27, 0.32), floor, 0.025)
    for y in range(-7, 19, 3):
        box('Slab expansion seam', (0, y, 0.001), (10.4, 0.016, 0.002), rubber)
    for x in (-3.75, 3.75):
        box('Walkway drainage channel', (x, 5.0, 0.001), (0.16, 25.9, 0.003), rubber)
        for y in range(-6, 18, 2):
            for i in range(7):
                box('Cast drain grate', (x, y + i * 0.034, 0.006), (0.15, 0.019, 0.010), coal, 0.003)
    for center in (-1.24, 1.24):
        for x in (center - 0.71, center + 0.71):
            box('Rail bed', (x, 5.0, 0.006), (0.198, 26.0, 0.012), coal, 0.004)
            box('Rail web', (x, 5.0, 0.020), (0.060, 26.0, 0.030), rust, 0.005)
            box('Polished rail crown', (x, 5.0, 0.039), (0.078, 26.0, 0.021), iron, 0.007)
            for i in range(27):
                y = -7.7 + i * 0.96
                box('Rail tie plate', (x, y, 0.013), (0.248, 0.181, 0.022), coal, 0.006)

    # Masonry, portal and layered steel that occludes the top of the raised door.
    for x in (-3.95, 3.95):
        box('Portal masonry return', (x, 0.12, 2.67), (2.70, 0.58, 5.34), concrete, 0.065)
    box('Portal masonry lintel', (0, 0.10, 4.44), (5.38, 0.62, 2.12), concrete, 0.050)
    box('Lintel structural span', (0, -0.27, 3.52), (5.66, 0.28, 0.26), blue, 0.018)
    box('Lintel lower trim', (0, -0.43, 3.34), (5.43, 0.23, 0.12), coal, 0.010)
    for sign in (-1, 1):
        x = sign * 2.68
        box('Shutter back guide', (x, 0.17, 1.75), (0.198, 0.166, 3.50), iron, 0.011)
        box('Shutter front jamb', (x, -0.39, 1.78), (0.23, 0.26, 3.56), blue, 0.020)
        box('Jamb base shoe', (x, -0.37, 0.10), (0.45, 0.44, 0.20), iron, 0.017)
        box('Worn safety edge', (x, -0.545, 0.87), (0.13, 0.035, 1.45), ochre, 0.008)
        for i in range(9):
            z = 0.26 + i * 0.35
            tube('Jamb mounting bolt', (x, -0.555, z), (x, -0.583, z), 0.036, iron, sides=6)
        for z in (0.75, 1.45, 2.15, 2.85):
            box('Concrete seam', (sign * 4.04, -0.178, z), (2.39, 0.019, 0.012), coal)

    shutter = bpy.data.objects.new('Shutter | base at lower edge', None)
    collection.objects.link(shutter)
    shutter.empty_display_size = 0.28
    box('Sealed shutter panel', (0, 0.075, 1.676), (5.16, 0.132, 3.352), zinc, 0.014, shutter)
    for i in range(28):
        z = 0.088 + 0.117 * i
        box('Pressed horizontal shutter slat', (0, 0.015, z), (5.156, 0.065, 0.103), zinc, 0.014, shutter)
        box('Slat shadow seam', (0, -0.017, z - 0.047), (5.15, 0.008, 0.012), coal, 0.002, shutter)
        if i % 4 == 1:
            box('Oxidised surface streak', (rng.uniform(-1.6, 1.6), -0.018, z + 0.022),
                (rng.uniform(0.10, 0.46), 0.003, rng.uniform(0.007, 0.015)), rust, parent=shutter)
    box('Deep shutter safety rail', (0, 0.093, 0.105), (5.165, 0.185, 0.129), blue, 0.016, shutter)
    # The lip is lowest at the sight plane; the bevel clears rays on the back of the shutter.
    x, depth = 2.585, 0.188
    mesh_part(collection, 'Tapered shutter seal',
              [(-x, 0, 0), (x, 0, 0), (x, depth, 0.028), (-x, depth, 0.028),
               (-x, 0, 0.071), (x, 0, 0.071), (x, depth, 0.071), (-x, depth, 0.071)],
              [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)],
              rubber, parent=shutter)
    for x in (-2.47, 2.47):
        box('Shutter vertical end shoe', (x, 0.07, 1.67), (0.188, 0.18, 3.34), iron, 0.012, shutter)
    for x in (-1.94, -1.50):
        box('Handle backing plate', (x, -0.068, 0.225), (0.133, 0.077, 0.18), iron, 0.011, shutter)
        tube('Handle standoff', (x, -0.062, 0.224), (x, -0.175, 0.224), 0.035, iron, parent=shutter)
        for z in (0.174, 0.276):
            tube('Handle fastener', (x, -0.096, z), (x, -0.118, z), 0.017, coal, sides=6, parent=shutter)
    tube('Cold steel lift handle', (-1.962, -0.167, 0.224), (-1.478, -0.167, 0.224), 0.032, iron, parent=shutter)

    # Solid outer shell. Repeated ribs and the clerestory break up the sides and field of view.
    box('Main hall roof slab', (0, 9.0, 5.60), (11.0, 18.4, 0.24), concrete, 0.018)
    box('Foreground roof slab', (0, -4.08, 4.57), (11.0, 8.1, 0.25), concrete, 0.018)
    box('Far maintenance wall', (0, 18.1, 2.77), (11.0, 0.4, 5.55), concrete, 0.027)
    for sign in (-1, 1):
        wall = sign * 5.43
        box('Side masonry wall', (wall, 5.0, 2.79), (0.42, 26.2, 5.58), concrete, 0.025)
        box('Darker lower wall band', (sign * 5.20, 5.0, 0.68), (0.048, 26.0, 1.34), patch)
        box('Long cable tray', (sign * 5.11, 5.0, 2.70), (0.12, 25.8, 0.07), blue, 0.010)
        tube('Surface-mounted electrical conduit', (sign * 5.06, -7.6, 2.38),
             (sign * 5.06, 17.8, 2.38), 0.029, coal)
        for y in (-6.5, -3.50, -0.8, 2.8, 5.9, 9.0, 12.1, 15.2):
            x = sign * 4.93
            cap = 4.40 if y < 0 else 5.43
            box('Structural wall pilaster', (x, y, cap / 2), (0.35, 0.31, cap), blue, 0.023)
            box('Pilaster socket', (x, y, 0.16), (0.50, 0.53, 0.32), patch, 0.029)
            box('Cable box', (sign * 5.01, y + 0.51, 2.31), (0.235, 0.31, 0.20), coal, 0.026)
        for y in (1.3, 4.4, 7.5, 10.6, 13.7, 16.8):
            x = sign * 5.15
            box('Clerestory inset black gasket', (x, y, 4.20), (0.11, 2.45, 1.19), coal, 0.014)
            for pane in range(5):
                box('Translucent clerestory pane', (sign * 5.079, y + (pane - 2) * 0.448, 4.20),
                    (0.029, 0.415, 0.960), glass if rng.random() > 0.20 else dim_glass, 0.007)
            box('Window lower trim', (sign * 5.03, y, 3.64), (0.22, 2.53, 0.088), iron, 0.012)

    for y in (2.8, 5.9, 9.0, 12.1, 15.2):
        box('Long span roof girder', (0, y, 5.13), (10.0, 0.24, 0.30), blue, 0.025)
        box('Roof girder bottom flange', (0, y, 4.97), (10.0, 0.39, 0.062), iron, 0.011)
        for x in (-3.55, -1.3, 1.3, 3.55):
            tube('Rigid overhead rod', (x, y - 0.15, 5.12), (x + 0.72, y + 1.52, 5.43), 0.044, coal)
            box('Girder saddle', (x, y, 5.01), (0.23, 0.46, 0.14), blue, 0.011)
    for x in (-3.78, 3.78):
        tube('Overhead fire service pipe', (x, -7.8, 3.91), (x, 17.8, 3.91), 0.065, rust)
        for y in (-5.5, -1.4, 3.25, 7.4, 11.6, 15.8):
            tube('Fire pipe flange', (x, y - 0.041, 3.91), (x, y + 0.041, 3.91), 0.092, iron)

    for x in (-3.3, 0.0, 3.3):
        box('Far bay recessed service door', (x, 17.82, 1.38), (2.07, 0.25, 2.77), coal, 0.027)
        box('Far bay outer panel', (x, 17.67, 1.46), (1.84, 0.10, 2.65), blue, 0.020)
        for z in (0.55, 1.1, 1.65, 2.21):
            box('Far bay recessed seam', (x, 17.59, z), (1.8, 0.023, 0.024), iron, 0.004)
        box('Far bay frosted transom', (x, 17.839, 3.46), (1.92, 0.11, 0.62), dim_glass, 0.010)

    # A parked streetcar anchors the depth behind the figures on the left track.
    car = textured('Faded streetcar enamel', (0.022, 0.050, 0.046), (0.148, 0.224, 0.171),
                   metal=0.36, scale=5.1, relief=0.010)
    box('Streetcar running gear', (-1.24, 11.0, 0.44), (1.91, 7.57, 0.49), coal, 0.12)
    box('Streetcar roof', (-1.24, 11.03, 2.92), (2.31, 8.22, 0.32), coal, 0.15)
    box('Streetcar hull', (-1.24, 11.0, 1.69), (2.18, 8.0, 2.06), car, 0.18)
    box('Streetcar lower rub strip', (-1.24, 7.035, 0.78), (2.11, 0.15, 0.18), iron, 0.04)
    box('Streetcar cab window recess', (-1.24, 6.99, 2.10), (1.77, 0.067, 0.83), coal, 0.045)
    for x in (-1.65, -0.83):
        box('Streetcar dusty cab glazing', (x, 6.952, 2.10), (0.76, 0.035, 0.73), dim_glass, 0.035)
        tube('Streetcar lamp rim', (x, 7.06, 1.21), (x, 6.93, 1.21), 0.114, iron, sides=18)
        tube('Streetcar unlit lens', (x, 6.934, 1.21), (x, 6.916, 1.21), 0.095, dim_glass, sides=18)
    for side in (-1, 1):
        x = -1.24 + side * 1.102
        box('Streetcar side window band', (x, 11.0, 2.04), (0.044, 7.43, 0.92), coal, 0.024)
        box('Streetcar rusted belt rail', (x, 11.0, 1.51), (0.066, 7.44, 0.066), rust, 0.015)
        for panel in range(7):
            y = 7.80 + panel * 1.06
            box('Streetcar side glazing', (x + side * 0.026, y, 2.05), (0.036, 0.92, 0.74), dim_glass, 0.034)
        for y in (8.02, 8.91, 13.14, 14.06):
            tube('Streetcar cast wheel', (-1.24 + side * 0.71, y, 0.295),
                 (-1.24 + side * 0.89, y, 0.295), 0.281, coal, sides=20)

    # Diegetic fixtures. Separate lights in the shot setup represent their lighting output.
    for y in (2.8, 8.9, 15.1):
        for x in (-2.75, 2.75):
            box('Pendant work light housing', (x, y, 4.53), (0.43, 1.92, 0.16), coal, 0.045)
            box('Work light diffuser', (x, y, 4.44), (0.29, 1.72, 0.043), white, 0.013)
            for delta in (-0.66, 0.66):
                tube('Pendant light support', (x, y + delta, 4.57), (x, y + delta, 5.05), 0.021, iron)
    for x, y, z in ((-4.0, -0.57, 2.85), (3.99, -0.57, 2.67), (-4.94, -4.8, 2.83)):
        box('Sodium lamp steel housing', (x, y, z), (0.52, 0.20, 0.25), coal, 0.034)
        box('Amber practical glazing', (x, y - 0.114, z - 0.020), (0.44, 0.041, 0.14), sodium, 0.024)
        for pin in (-0.146, 0, 0.146):
            box('Amber lamp guard', (x + pin, y - 0.139, z), (0.021, 0.017, 0.219), iron, 0.006)

    # Edge dressing leaves the aperture and the three line-of-sight paths unobstructed.
    for x, y in ((-4.33, -5.83), (4.11, -1.61), (4.40, 4.40), (-4.38, 9.2), (4.34, 15.9)):
        box('Electrical cabinet shell', (x, y, 0.71), (0.77, 0.58, 1.39), blue, 0.029)
        box('Electrical cabinet recessed door', (x, y - 0.296, 0.79), (0.65, 0.042, 1.12), coal, 0.018)
        box('Cabinet metal grip', (x + 0.22, y - 0.328, 0.87), (0.096, 0.040, 0.030), iron, 0.012)
        for i in range(7):
            box('Cabinet vent', (x - 0.02, y - 0.328, 1.21 - 0.042 * i), (0.42, 0.023, 0.013), iron, 0.003)
    for side in (-1, 1):
        x = side * 4.1
        tube('Protective forecourt bollard', (x, -0.98, 0.04), (x, -0.98, 0.82), 0.074, ochre, sides=16)
        tube('Bollard iron foot', (x, -0.98, 0.004), (x, -0.98, 0.075), 0.133, coal, sides=16)
        tube('Bollard upper collar', (x, -0.98, 0.67), (x, -0.98, 0.72), 0.075, iron, sides=16)
    return shutter
