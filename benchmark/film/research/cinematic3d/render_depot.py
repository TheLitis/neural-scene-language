"""Render the same authored NSL motion with a deterministic 3D depot scene."""

import argparse
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from depot import build_depot
from figures import boot, build_figures, garment, hood, mesh, ring_faces, trim


def textured(name, color, roughness, scale, relief):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    surface = next(node for node in nodes if node.type == 'BSDF_PRINCIPLED')
    surface.inputs['Base Color'].default_value = (*color, 1)
    surface.inputs['Roughness'].default_value = roughness
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 3
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.30
    bump.inputs['Distance'].default_value = relief
    links.new(noise.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], surface.inputs['Normal'])
    return material


def ellipsoid(name, location, size, material, parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12)
    item = bpy.context.object
    item.name = name
    item.parent = parent
    item.location = location
    item.scale = size
    item.data.materials.append(material)
    for face in item.data.polygons:
        face.use_smooth = True
    return item


def fit(limb, start, end, width, depth):
    vector = end - start
    limb.location = (start + end) / 2
    limb.rotation_mode = 'QUATERNION'
    limb.rotation_quaternion = vector.to_track_quat('Z', 'Y')
    limb.scale = (width, depth, vector.length * 0.57)


def bend(shoulder, wrist):
    first, second = 0.48, 0.46
    ray = wrist - shoulder
    distance = ray.length
    if not abs(first - second) < distance < first + second:
        raise ValueError(f'Grip out of arm reach: {distance:.4f} m')
    axis = ray / distance
    pole = Vector((-0.65, -0.70, -0.60))
    tangent = (pole - axis * pole.dot(axis)).normalized()
    offset = (first ** 2 + distance ** 2 - second ** 2) / (2 * distance)
    elbow = shoulder + axis * offset + tangent * math.sqrt(first ** 2 - offset ** 2)
    if max(shoulder.y, elbow.y, wrist.y) > -0.10:
        raise ValueError('Arm crosses the shutter plane')
    if abs((elbow - shoulder).length - first) > 1e-6 or abs((wrist - elbow).length - second) > 1e-6:
        raise ValueError('Arm length drift')
    return elbow


def cloth_tube(name, material, count):
    sides = 18
    part = mesh(name, [(0, 0, 0)] * (count * sides), ring_faces(count, sides), material)

    def pose(sections):
        coords = []
        for i, (point, width, depth) in enumerate(sections):
            direction = (sections[min(i + 1, count - 1)][0] - sections[max(i - 1, 0)][0]).normalized()
            reference = Vector((0, 1, 0)) if abs(direction.y) < 0.95 else Vector((1, 0, 0))
            axis = direction.cross(reference).normalized()
            other = direction.cross(axis)
            for j in range(sides):
                angle = math.tau * j / sides
                fold = 1 + 0.076 * math.sin(angle * 5 + i * 1.7)
                coords.extend(point + fold * (axis * (width * math.cos(angle)) +
                    other * (depth * math.sin(angle))))
        part.data.vertices.foreach_set('co', coords)
        part.data.update()

    return pose


def build_courier(shutter):
    coat = textured('Waxed field jacket', (0.022, 0.031, 0.023), 0.79, 160, 0.018)
    glove = textured('Worn glove leather', (0.032, 0.024, 0.017), 0.62, 98, 0.011)
    scarf = textured('Rust orange woven scarf', (0.31, 0.064, 0.016), 0.90, 145, 0.017)
    pack = textured('Faded olive canvas', (0.039, 0.039, 0.020), 0.92, 178, 0.023)
    clip = textured('Strap hardware', (0.12, 0.093, 0.054), 0.41, 79, 0.010)

    body = bpy.data.objects.new('Courier posture', None)
    bpy.context.collection.objects.link(body)
    garment('Long field jacket', [(-0.45, 0, 0.013, 0.277, 0.174),
        (-0.28, 0, 0, 0.259, 0.157), (-0.11, 0, 0, 0.237, 0.173),
        (0.10, 0.028, 0, 0.247, 0.167), (0.25, 0.045, 0.029, 0.291, 0.151),
        (0.343, 0.037, 0.051, 0.128, 0.106)], coat, body)
    hood_root = bpy.data.objects.new('Courier hood pivot', None)
    bpy.context.collection.objects.link(hood_root)
    hood_root.parent = body
    hood_root.location = (0.11, 0.071, 0.489)
    hood_root.rotation_euler.z = 2.55
    hood('Courier', hood_root, coat, pack)
    ellipsoid('Head in the hood', (0, -0.011, -0.004), (0.105, 0.108, 0.125), glove, hood_root)
    ellipsoid('Scarf wrap', (0.04, 0.08, 0.316), (0.191, 0.181, 0.068), scarf, body)
    ellipsoid('Scarf loose fold', (-0.16, -0.10, 0.269), (0.194, 0.041, 0.044), scarf, body).rotation_euler.z = 0.39
    garment('Canvas rucksack', [(-0.22, -0.068, -0.236, 0.182, 0.097),
        (-0.16, -0.068, -0.243, 0.201, 0.123), (0.01, -0.068, -0.254, 0.212, 0.131),
        (0.196, -0.068, -0.237, 0.202, 0.112), (0.245, -0.068, -0.207, 0.172, 0.087)], pack, body)
    trim('Stitched rucksack flap', [(-0.259, -0.277, 0.183), (-0.171, -0.336, 0.141),
        (0.013, -0.347, 0.140), (0.127, -0.270, 0.181)], 0.0065, clip, body)
    for x in (-0.202, 0.073):
        ellipsoid('Rucksack webbing', (x, -0.348, 0.028), (0.027, 0.023, 0.238), coat, body)
        ellipsoid('Webbing buckle', (x, -0.368, 0.015), (0.032, 0.020, 0.037), clip, body)
    arm = cloth_tube('Jointed field jacket sleeve', coat, 7)
    seam = ellipsoid('Cuff band', (0, 0, 0), (1, 1, 1), pack)
    anchor = bpy.data.objects.new('Handle grip anchor', None)
    bpy.context.collection.objects.link(anchor)
    anchor.parent = shutter
    handle = bpy.data.objects['Cold steel lift handle']
    anchor.location = handle.location
    hand = bpy.data.objects.new('Attached gloved hand', None)
    bpy.context.collection.objects.link(hand)
    hand.parent = anchor
    ellipsoid('Glove palm', (-0.024, -0.061, -0.016), (0.083, 0.049, 0.062), glove, hand)
    for i in range(4):
        x = -0.075 + i * 0.038
        finger = ellipsoid('Leather finger', (x, -0.035, 0.027), (0.017, 0.038, 0.029), glove, hand)
        finger.rotation_euler.x = 0.46
    ellipsoid('Curled thumb', (0.054, -0.077, -0.022), (0.036, 0.024, 0.031), glove, hand)

    leg = [cloth_tube('Left trouser leg', coat, 5), cloth_tube('Right trouser leg', coat, 5)]
    left_foot = Vector((-2.58, -0.89, 0.13))
    right_foot = Vector((-2.15, -0.70, 0.13))
    for foot in (left_foot, right_foot):
        boot('Grounded courier boot', foot.x, foot.y, glove, None, yaw=math.pi)

    def pose(door_z):
        lift = door_z - 0.12
        shoulder = Vector((-2.01, -0.60, 0.93 + 0.30 * lift))
        # Hand and handle share a Blender parent transform. The solve shapes only the sleeve.
        hand_position = Vector((anchor.location.x, anchor.location.y, anchor.location.z + door_z))
        wrist = hand_position + Vector((-0.064, -0.088, -0.017))
        elbow = bend(shoulder, wrist)
        arm([(shoulder, 0.133, 0.148), (shoulder.lerp(elbow, 0.30), 0.109, 0.11),
            (shoulder.lerp(elbow, 0.82), 0.098, 0.091), (elbow, 0.10, 0.089),
            (elbow.lerp(wrist, 0.29), 0.085, 0.084), (elbow.lerp(wrist, 0.72), 0.074, 0.066),
            (wrist, 0.064, 0.058)])
        fit(seam, wrist + (elbow - wrist).normalized() * 0.095, wrist, 0.087, 0.085)
        body.location = (-2.32, -0.655, 0.68 + 0.29 * lift)
        hip = body.location + Vector((0, -0.025, -0.261))
        for side, foot in enumerate((left_foot, right_foot)):
            side_hip = hip + Vector((-0.125 + 0.25 * side, 0, 0))
            knee = (side_hip + foot) / 2 + Vector((0, 0.29 - 0.095 * lift, 0.055))
            leg[side]([(side_hip, 0.133, 0.120), (side_hip.lerp(knee, 0.60), 0.114, 0.104),
                (knee, 0.107, 0.091), (knee.lerp(foot, 0.55), 0.085, 0.082), (foot, 0.077, 0.071)])

    return pose, hand, handle


def luminaire(name, kind, position, target, power, color, size):
    lamp = bpy.data.lights.new(name, kind)
    lamp.energy = power
    lamp.color = color
    if kind == 'AREA':
        lamp.shape = 'DISK'
        lamp.size = size
    else:
        lamp.spot_size = math.radians(size)
        lamp.spot_blend = 0.68
        lamp.shadow_soft_size = 0.24
    item = bpy.data.objects.new(name, lamp)
    bpy.context.collection.objects.link(item)
    item.location = position
    item.rotation_euler = (Vector(target) - item.location).to_track_quat('-Z', 'Y').to_euler()


def compose():
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Low ambient sky')
    scene.world.use_nodes = True
    background = next(node for node in scene.world.node_tree.nodes if node.type == 'BACKGROUND')
    background.inputs['Color'].default_value = (0.104, 0.159, 0.206, 1)
    background.inputs['Strength'].default_value = 0.11
    luminaire('Sodium light in the entry bay', 'AREA', (-3.15, -3.1, 3.65), (-0.5, 0.3, 0.8),
        720, (1.0, 0.47, 0.21), 2.7)
    luminaire('Neutral entrance bounce', 'AREA', (1.5, -4.5, 3.0), (-1.1, 0, 1.1),
        195, (0.56, 0.69, 0.82), 3.8)
    luminaire('Warm edge on the gripping hand', 'AREA', (-2.28, -1.65, 2.67), (-1.72, -0.22, 1.34),
        74, (1.0, 0.65, 0.40), 0.68)
    luminaire('Blue service skylight', 'AREA', (3.4, 2.45, 4.4), (-1.7, 3.8, 0.45),
        920, (0.31, 0.65, 1.0), 3.6)
    luminaire('Rear overcast rack', 'AREA', (-2.1, 6.4, 4.6), (0.8, 4.6, 0.12),
        670, (0.31, 0.65, 1.0), 3.0)
    luminaire('Tungsten strut rim', 'AREA', (-3.3, 1.5, 2.9), (-1.4, 3.4, 0.5),
        410, (1.0, 0.56, 0.25), 1.4)
    luminaire('Low maintenance bounce', 'AREA', (-1.1, 1.62, 1.09), (-1.35, 2.73, 0.47),
        53, (0.68, 0.78, 0.86), 0.85)
    luminaire('Far shaft from the broken roof', 'SPOT', (1.6, 10.1, 5.85), (0.6, 3.4, 0.0),
        2300, (0.34, 0.73, 1.0), 38)
    luminaire('Far maintenance pool', 'AREA', (0.5, 13.5, 3.7), (0.2, 15, 0.3),
        550, (0.35, 0.72, 0.80), 2.0)

    fog = bpy.data.materials.new('Localized atmospheric dust')
    fog.use_nodes = True
    nodes = fog.node_tree.nodes
    nodes.clear()
    out = nodes.new('ShaderNodeOutputMaterial')
    volume = nodes.new('ShaderNodeVolumeScatter')
    volume.inputs['Color'].default_value = (0.55, 0.66, 0.73, 1)
    volume.inputs['Density'].default_value = 0.016
    volume.inputs['Anisotropy'].default_value = 0.18
    fog.node_tree.links.new(volume.outputs['Volume'], out.inputs['Volume'])
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 8.15, 2.85))
    haze = bpy.context.object
    haze.name = 'Bounded atmosphere in the back hall'
    haze.scale = (10.3, 16.3, 5.7)
    haze.data.materials.append(fog)

    lens = bpy.data.cameras.new('Depot camera lens')
    lens.lens = 35.5
    camera = bpy.data.objects.new('Depot camera', lens)
    bpy.context.collection.objects.link(camera)
    scene.camera = camera
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = -0.72
    return scene, camera


def setup_render(scene, args):
    scene.render.engine = 'CYCLES' if args.engine == 'cycles' else 'BLENDER_EEVEE'
    if args.engine == 'cycles':
        devices = bpy.context.preferences.addons['cycles'].preferences
        devices.compute_device_type = 'OPTIX'
        devices.refresh_devices()
        for device in devices.devices:
            device.use = device.type == 'OPTIX'
        if not any(device.use for device in devices.devices):
            raise RuntimeError('Cycles requested but no OptiX device is available')
        scene.cycles.device = 'GPU'
        scene.cycles.samples = args.samples
        scene.cycles.use_denoising = True
        scene.cycles.seed = 713
        scene.cycles.use_animated_seed = False
        scene.cycles.max_bounces = 6
        scene.render.use_persistent_data = True
    else:
        scene.eevee.taa_render_samples = args.samples
        scene.eevee.volumetric_tile_size = '8'
        scene.eevee.volumetric_samples = 32
        scene.eevee.use_volumetric_shadows = True
        scene.eevee.use_raytracing = args.reflections
        scene.eevee.use_volume_custom_range = True
        scene.eevee.volumetric_start = 0.25
        scene.eevee.volumetric_end = 24
    scene.render.resolution_x = args.width
    scene.render.resolution_y = round(args.width * 9 / 16)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.compression = 12


def shutter_blocks(scene, graph, eye, cue, shutter):
    eye = Vector(eye)
    ray = Vector(cue) - eye
    origin = eye + ray * ((0.30 - eye.y) / ray.y)
    end = eye + ray * ((-0.30 - eye.y) / ray.y)
    direction = (end - origin).normalized()
    # Check only geometry attached to the shutter in a strip around the declared sight plane.
    for _ in range(16):
        distance = (end - origin).dot(direction)
        if distance <= 0:
            return False
        hit, location, _, _, obj, _ = scene.ray_cast(graph, origin, direction, distance=distance)
        if not hit:
            return False
        if obj.original.parent == shutter:
            return True
        origin = location + direction * 0.0001
    raise ValueError('Too many surfaces intersect the shutter sight strip')


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument('--motion', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--variant', choices=['original', 'edited', 'both'], default='both')
    parser.add_argument('--engine', choices=['eevee', 'cycles'], default='eevee')
    parser.add_argument('--width', type=int, default=960)
    parser.add_argument('--samples', type=int, default=24)
    parser.add_argument('--first', type=int, default=0)
    parser.add_argument('--last', type=int, default=191)
    parser.add_argument('--step', type=int, default=1)
    parser.add_argument('--reflections', action='store_true')
    parser.add_argument('--validate-only', action='store_true')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    if min(args.width, args.samples, args.step) < 1:
        parser.error('Width, samples and frame step must be positive')
    motion = json.loads(args.motion.read_text(encoding='utf-8'))
    frame_count = motion['duration'] * motion['fps']
    if not 0 <= args.first <= args.last < frame_count:
        parser.error('Frame bounds are outside the exported motion')
    if args.validate_only and (args.first != 0 or args.last != frame_count - 1 or args.step != 1):
        parser.error('Validation uses every frame in the motion export')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    shutter = build_depot()
    eyes = motion['anchors']['eyes']
    cue = motion['anchors']['cue']
    heads = build_figures(eyes)
    courier, hand, grip = build_courier(shutter)
    scene, camera = compose()
    setup_render(scene, args)
    scene.render.fps = motion['fps']
    args.output.mkdir(parents=True, exist_ok=True)
    variants = motion['clips'].keys() if args.variant == 'both' else [args.variant]
    max_grip_error = 0.0
    visibility = {}
    for variant in variants:
        poses = motion['clips'][variant]['frames']
        first_clear = [None] * len(eyes)
        for i in range(args.first, args.last + 1, args.step):
            pose = poses[i]
            shutter.location.z = pose['doorZ']
            courier(shutter.location.z)
            for head, eye, turn in zip(heads, eyes, pose['turns'], strict=True):
                aim = math.atan2(cue[0] - eye[0], eye[1] - cue[1])
                head.rotation_euler.z = 0.88 * (1 - turn) + aim * turn
            t = pose['time'] / motion['duration']
            camera.location = (-0.96 + 0.29 * t, -5.80 + 0.59 * t, 1.58 + 0.07 * t)
            camera.rotation_euler = (Vector((0.24, 3.6, 1.36)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
            bpy.context.view_layer.update()
            error = (hand.matrix_world.translation - grip.matrix_world.translation).length
            max_grip_error = max(error, max_grip_error)
            if error > 1e-6:
                raise ValueError(f'Grip separates from the handle at frame {i}')
            if args.validate_only:
                graph = bpy.context.evaluated_depsgraph_get()
                for j, eye in enumerate(eyes):
                    blocked = shutter_blocks(scene, graph, eye, cue, shutter)
                    if not blocked and first_clear[j] is None:
                        first_clear[j] = i
                    if blocked and first_clear[j] is not None:
                        raise ValueError(f'Shutter reblocks observer {j + 1} after reveal')
            else:
                scene.render.filepath = str((args.output / f'{variant}-{i:04d}.png').resolve())
                bpy.ops.render.render(write_still=True)
        if args.validate_only:
            declared = [math.ceil(event['time'] * motion['fps'] - 1e-10) for event in motion['clips'][variant]['events']]
            if first_clear != declared:
                raise ValueError(f'{variant}: visible geometry {first_clear} differs from declared sightline frames {declared}')
            visibility[variant] = {'shutterMeshClearFrames': first_clear, 'declaredClearFrames': declared}
    print(f'Maximum 3D grip separation: {max_grip_error:.8f} m', flush=True)
    if args.validate_only:
        print(json.dumps(visibility))


if __name__ == '__main__':
    run()
