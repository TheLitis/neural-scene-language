"""Procedural depot figures. Each head faces local -Y at zero yaw."""

from math import cos, sin, tau

import bpy
from mathutils import Vector


def worn_material(name, color, roughness, weave):
    material = bpy.data.materials.new(name)
    material.diffuse_color = (*color, 1)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    shader = next(node for node in nodes if node.type == 'BSDF_PRINCIPLED')
    shader.inputs['Roughness'].default_value = roughness

    xyz = nodes.new('ShaderNodeTexCoord')
    stains = nodes.new('ShaderNodeTexNoise')
    stains.inputs['Scale'].default_value = 7.5
    stains.inputs['Detail'].default_value = 3.2
    links.new(xyz.outputs['Object'], stains.inputs['Vector'])
    tone = nodes.new('ShaderNodeValToRGB')
    tone.color_ramp.elements[0].position = 0.19
    tone.color_ramp.elements[0].color = (*(value * 0.46 for value in color), 1)
    tone.color_ramp.elements[1].position = 0.82
    tone.color_ramp.elements[1].color = (*(value * 1.30 for value in color), 1)
    links.new(stains.outputs['Fac'], tone.inputs[0])
    links.new(tone.outputs[0], shader.inputs['Base Color'])

    grain = nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value = weave
    grain.inputs['Detail'].default_value = 2.0
    links.new(xyz.outputs['Object'], grain.inputs['Vector'])
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.32
    bump.inputs['Distance'].default_value = 0.006
    links.new(grain.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs[0], shader.inputs['Normal'])
    return material


def mesh(name, vertices, faces, material, parent=None, smooth=True):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.data.materials.append(material)
    for polygon in data.polygons:
        polygon.use_smooth = smooth
    return obj


def ring_faces(count, sides, cap_first=True, cap_last=True):
    faces = []
    for row in range(count - 1):
        for side in range(sides):
            a = row * sides + side
            b = row * sides + (side + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    if cap_first:
        faces.append(tuple(reversed(range(sides))))
    if cap_last:
        faces.append(tuple(range((count - 1) * sides, count * sides)))
    return faces


def garment(name, profile, material, parent, fold=0.07):
    """Horizontal cross-sections with small angular and longitudinal cloth folds."""
    sides = 22
    vertices = []
    for row, (z, x, y, width, depth) in enumerate(profile):
        for side in range(sides):
            angle = side * tau / sides
            wave = 1 + fold * (sin(7 * angle + 1.4 * row) + 0.5 * cos(4 * angle - row))
            hem = (0.014 if row == 0 else 0.003) * sin(5 * angle + 0.8 * row)
            vertices.append((x + width * cos(angle) * wave, y + depth * sin(angle) * wave, z + hem))
    return mesh(name, vertices, ring_faces(len(profile), sides), material, parent)


def limb(name, profile, material, parent, fold=0.08):
    """Place elliptical cloth rings orthogonal to the posed limb."""
    sides = 16
    vertices = []
    for i, (x, y, z, width, depth) in enumerate(profile):
        point = Vector((x, y, z))
        tangent = (Vector(profile[min(i + 1, len(profile) - 1)][:3]) -
                   Vector(profile[max(i - 1, 0)][:3])).normalized()
        axis = tangent.cross(Vector((0, 1, 0)))
        if axis.length < 0.1:
            axis = tangent.cross(Vector((1, 0, 0)))
        axis.normalize()
        other = tangent.cross(axis)
        for side in range(sides):
            angle = side * tau / sides
            wave = 1 + fold * (sin(angle * 5 + i) + 0.42 * cos(angle * 3 - i))
            vertices.append(tuple(point + wave * (axis * (width * cos(angle)) +
                                                   other * (depth * sin(angle)))))
    return mesh(name, vertices, ring_faces(len(profile), sides), material, parent)


def sphere(name, position, size, material, parent):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10)
    obj = bpy.context.object
    obj.name = name
    obj.parent = parent
    obj.location = position
    obj.scale = size
    obj.data.materials.append(material)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return obj


def trim(name, points, radius, material, parent):
    data = bpy.data.curves.new(name, 'CURVE')
    data.dimensions = '3D'
    data.bevel_depth = radius
    data.bevel_resolution = 2
    line = data.splines.new('POLY')
    line.points.add(len(points) - 1)
    for point, position in zip(line.points, points):
        point.co = (*position, 1)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.data.materials.append(material)
    return obj


def pivot(name, location):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    return obj


def hood(name, root, coat, binding):
    sides = 32
    rings = []
    for row, (y, rx, rz, zc) in enumerate([
        (-0.142, 0.100, 0.130, 0.006),
        (-0.088, 0.127, 0.150, 0.019),
        (-0.003, 0.122, 0.154, 0.026),
        (0.073, 0.100, 0.129, 0.019),
        (0.110, 0.069, 0.093, 0.001),
        (0.120, 0.027, 0.037, -0.027),
    ]):
        ring = []
        for side in range(sides):
            a = side * tau / sides
            wave = 1 + 0.035 * sin(5 * a + row)
            # The opening forms a brim over the brow and sweeps back below the jaw.
            shift = 0.023 * (1 - sin(a)) - 0.029 if row == 0 else 0
            ring.append((rx * cos(a) * wave, y + shift, zc + rz * sin(a) * wave))
        rings.append(ring)
    faces = [tuple(reversed(face)) for face in ring_faces(len(rings), sides, cap_first=False)]
    mesh(name + ' weatherproof hood', [point for ring in rings for point in ring], faces, coat, root)
    trim(name + ' hood piping', rings[0] + rings[0][:1], 0.006, binding, root)
    trim(name + ' hood stitching', [ring[sides // 4] for ring in rings], 0.0026, binding, root)


def head(name, location, kind, skin, coat, binding, dark):
    root = pivot(name + ' head pivot', location)
    garment(name + ' face and jaw', [
        (-0.128, 0.003, -0.032, 0.043, 0.061),
        (-0.103, 0.003, -0.027, 0.067, 0.074),
        (-0.052, 0.002, -0.010, 0.086, 0.089),
        (-0.004, 0, -0.002, 0.093, 0.102),
        (0.045, -0.002, 0.004, 0.095, 0.095),
        (0.092, -0.002, 0.008, 0.083, 0.084),
        (0.124, 0, 0.011, 0.047, 0.055),
    ], skin, root, 0.024)
    sphere(name + ' nose bridge', (0.003, -0.102, -0.024), (0.022, 0.038, 0.034), skin, root)
    sphere(name + ' nose tip', (0.003, -0.130, -0.043), (0.025, 0.023, 0.013), skin, root)
    for side in (-1, 1):
        sphere(name + ' recessed eye', (side * 0.042, -0.091, 0.002), (0.021, 0.010, 0.008), dark, root)
        sphere(name + ' brow', (side * 0.046, -0.090, 0.020), (0.027, 0.018, 0.013), skin, root)
    trim(name + ' mouth line', [(-0.027, -0.098, -0.077), (0.001, -0.106, -0.080),
                              (0.025, -0.098, -0.077)], 0.003, dark, root)
    garment(name + ' turning scarf', [
        (-0.222, 0, 0.019, 0.092, 0.090), (-0.187, 0.008, 0.022, 0.085, 0.078),
        (-0.124, 0, 0.021, 0.067, 0.066),
    ], binding, root, 0.085)
    for side in (-1, 1):
        limb(name + ' turned collar edge', [
            (side * 0.067, -0.035, -0.155, 0.017, 0.023),
            (side * 0.094, -0.066, -0.207, 0.020, 0.033),
            (side * 0.127, -0.061, -0.241, 0.010, 0.019),
        ], coat, root, 0.03)
    if kind == 'hood':
        hood(name, root, coat, binding)
    else:
        rise = 0.028 if kind == 'cap' else 0.0
        garment(name + ' crown', [
            (0.037, 0, 0.020, 0.098, 0.101), (0.062, 0, 0.031, 0.106, 0.100),
            (0.117 + rise, 0, 0.043, 0.095, 0.088),
            (0.133 + rise, 0.006, 0.039, 0.049, 0.056),
        ], dark if kind == 'hair' else coat, root, 0.037)
        if kind == 'cap':
            brim = sphere(name + ' crushed cap brim', (0.006, -0.104, 0.047),
                          (0.092, 0.103, 0.015), binding, root)
            brim.rotation_euler.x = 0.22
    return root


def boot(name, x, y, material, body, yaw=0.0, z=0.071):
    shoe = sphere(name, (x, y - 0.059, z), (0.088, 0.167, 0.062), material, body)
    shoe.rotation_euler.z = yaw
    sole = sphere(name + ' sole', (x, y - 0.066, z - 0.039), (0.093, 0.173, 0.028), material, body)
    sole.rotation_euler.z = yaw


def standing(name, eyes, coat, trousers, binding, boot_leather, skin):
    x, y, z = eyes
    body = pivot(name + ' body', (x, y, 0))
    pelvis, shoulders = z - 0.75, z - 0.22
    garment(name + ' long coat', [
        (pelvis - 0.28, 0.015, 0.087, 0.275, 0.155),
        (pelvis - 0.13, 0.01, 0.086, 0.235, 0.144),
        (pelvis, 0.013, 0.083, 0.207, 0.128),
        (pelvis + 0.19, 0.006, 0.075, 0.211, 0.139),
        (shoulders - 0.095, -0.009, 0.049, 0.253, 0.150),
        (shoulders, -0.024, 0.038, 0.267, 0.119),
        (shoulders + 0.055, -0.018, 0.036, 0.117, 0.092),
    ], coat, body)
    trim(name + ' offset storm flap', [(0.01, -0.126, shoulders), (0.024, -0.099, shoulders - 0.19),
                                       (0.045, -0.072, pelvis), (0.047, -0.073, pelvis - 0.24)],
         0.011, binding, body)
    for side in (-1, 1):
        ax = side * 0.255
        hand = (side * 0.257, -0.067 if side == -1 else 0.142, shoulders - (0.63 if side == -1 else 0.61))
        limb(name + ' coat sleeve', [
            (ax * 0.84, 0.045, shoulders, 0.120, 0.106),
            (ax, 0.05, shoulders - 0.12, 0.102, 0.086),
            (ax * 1.20, 0.093, shoulders - 0.31, 0.080, 0.079),
            (ax * 1.15, 0.074, shoulders - 0.42, 0.078, 0.068),
            (*hand, 0.057, 0.051),
        ], coat, body)
        sphere(name + ' relaxed hand', (hand[0], hand[1], hand[2] - 0.036), (0.040, 0.036, 0.069), skin, body)
        foot_x, foot_y = side * 0.145, 0.156 if side == 1 else 0.025
        limb(name + ' trousers', [
            (side * 0.109, 0.088, pelvis, 0.135, 0.124),
            (side * 0.125, 0.077, 0.65, 0.109, 0.106),
            (side * 0.137, 0.024 if side == -1 else 0.203, 0.43, 0.086, 0.088),
            (foot_x, foot_y + 0.013, 0.24, 0.077, 0.078),
            (foot_x, foot_y, 0.113, 0.073, 0.075),
        ], trousers, body)
        boot(name + ' work boot', foot_x, foot_y, boot_leather, body, side * 0.10)


def crouching(name, eyes, coat, trousers, binding, boot_leather, skin):
    x, y, _ = eyes
    body = pivot(name + ' body', (x, y, 0))
    garment(name + ' rain shell', [
        (0.265, 0.055, 0.490, 0.244, 0.235), (0.330, 0.049, 0.414, 0.222, 0.221),
        (0.404, 0.028, 0.307, 0.236, 0.239), (0.479, 0.005, 0.221, 0.249, 0.181),
        (0.531, -0.018, 0.169, 0.222, 0.143), (0.558, -0.021, 0.135, 0.109, 0.078),
    ], coat, body, 0.082)
    trim(name + ' rain shell back seam', [(-0.004, 0.635, 0.363), (-0.018, 0.543, 0.441),
                                       (-0.019, 0.364, 0.526), (-0.016, 0.188, 0.552)],
         0.006, binding, body)
    for side, ground_y in [(-1, -0.369), (1, -0.104)]:
        hand = (side * 0.265, ground_y, 0.047)
        limb(name + ' braced sleeve', [
            (side * 0.204, 0.182, 0.458, 0.103, 0.093),
            (side * 0.262, 0.093, 0.368, 0.091, 0.074),
            (side * 0.298, ground_y + 0.108, 0.219, 0.071, 0.064),
            (hand[0], ground_y + 0.05, 0.075, 0.055, 0.050),
        ], coat, body)
        sphere(name + ' planted hand', hand, (0.053, 0.095, 0.033), skin, body)
    limb(name + ' left folded trouser', [
        (-0.111, 0.496, 0.382, 0.129, 0.119), (-0.183, 0.434, 0.233, 0.116, 0.105),
        (-0.217, 0.295, 0.115, 0.099, 0.088), (-0.211, 0.469, 0.105, 0.081, 0.080),
        (-0.167, 0.684, 0.067, 0.059, 0.065),
    ], trousers, body)
    limb(name + ' right folded trouser', [
        (0.135, 0.486, 0.368, 0.130, 0.112), (0.228, 0.370, 0.280, 0.111, 0.103),
        (0.289, 0.252, 0.193, 0.094, 0.095), (0.286, 0.384, 0.136, 0.075, 0.075),
        (0.276, 0.563, 0.083, 0.064, 0.061),
    ], trousers, body)
    boot(name + ' left scuffed boot', -0.164, 0.714, boot_leather, body, -0.36)
    boot(name + ' right scuffed boot', 0.285, 0.595, boot_leather, body, 0.40)


def stooping(name, eyes, coat, trousers, binding, boot_leather, skin):
    x, y, z = eyes
    body = pivot(name + ' body', (x, y, 0))
    garment(name + ' belted work jacket', [
        (z - 0.47, 0.038, 0.529, 0.218, 0.169), (z - 0.34, 0.029, 0.462, 0.227, 0.158),
        (z - 0.23, 0.019, 0.368, 0.245, 0.170), (z - 0.13, -0.010, 0.235, 0.256, 0.187),
        (z - 0.041, -0.016, 0.177, 0.251, 0.154), (z + 0.029, -0.008, 0.110, 0.109, 0.085),
    ], coat, body, 0.086)
    garment(name + ' jacket lower band', [
        (z - 0.465, 0.036, 0.525, 0.228, 0.175), (z - 0.426, 0.036, 0.503, 0.226, 0.173),
    ], binding, body, 0.05)
    for side in (-1, 1):
        hx = side * (0.254 if side == 1 else 0.318)
        limb(name + ' lowered coat sleeve', [
            (side * 0.207, 0.186, z - 0.069, 0.108, 0.093),
            (side * 0.275, 0.198, z - 0.185, 0.088, 0.079),
            (side * 0.294, 0.104, z - 0.351, 0.073, 0.069),
            (hx, 0.014 if side == 1 else 0.104, z - 0.577, 0.047, 0.051),
        ], coat, body)
        sphere(name + ' hanging hand', (hx, 0.01 if side == 1 else 0.103, z - 0.621),
               (0.039, 0.036, 0.069), skin, body)
        foot_x, foot_y = side * 0.170, 0.450 if side == -1 else 0.631
        limb(name + ' bent trouser', [
            (side * 0.109, 0.503, z - 0.36, 0.136, 0.124),
            (side * 0.136, 0.414, 0.537, 0.108, 0.110),
            (side * 0.152, 0.305 if side == -1 else 0.459, 0.338, 0.094, 0.095),
            (foot_x, foot_y, 0.112, 0.069, 0.070),
        ], trousers, body)
        boot(name + ' worn work shoe', foot_x, foot_y, boot_leather, body, side * 0.18)


def build_figures(eyes):
    """Build three concealed figures ordered by their NSL observer IDs."""
    dark = worn_material('Figure detail · deep charcoal', (0.031, 0.036, 0.037), 0.88, 125)
    leather = worn_material('Figure detail · battered leather', (0.034, 0.025, 0.019), 0.68, 92)
    profiles = [
        ('Observer 1', crouching, 'hood', (0.055, 0.093, 0.100), (0.041, 0.050, 0.057),
         (0.133, 0.111, 0.086), (0.214, 0.154, 0.107)),
        ('Observer 2', standing, 'hair', (0.100, 0.118, 0.070), (0.053, 0.060, 0.039),
         (0.082, 0.089, 0.057), (0.185, 0.135, 0.095)),
        ('Observer 3', stooping, 'cap', (0.112, 0.074, 0.071), (0.050, 0.041, 0.049),
         (0.091, 0.068, 0.056), (0.214, 0.161, 0.111)),
    ]
    result = []
    for eye, (name, make_body, headwear, outer, inner, edging, complexion) in zip(eyes, profiles, strict=True):
        coat = worn_material(name + ' · coat', outer, 0.88, 182)
        trousers = worn_material(name + ' · trousers', inner, 0.85, 165)
        binding = worn_material(name + ' · woven binding', edging, 0.95, 155)
        skin = worn_material(name + ' · skin', complexion, 0.72, 113)
        make_body(name, eye, coat, trousers, binding, leather, skin)
        result.append(head(name, eye, headwear, skin, coat, binding, dark))
    return result
