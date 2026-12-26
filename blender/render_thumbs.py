"""Render transparent 3D isometric thumbnails for all 14 modular house panels.

Reads `mod_catalog` directly from `modular_house_kit.blend` and writes
`224x224` RGBA PNGs to `../web/public/thumbs/<module_id>.png`.
"""

from __future__ import annotations

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from config.dimensions import MODULE_IDS  # noqa: E402

THUMBS_DIR = SCRIPT_DIR.parent / "web" / "public" / "thumbs"


def _world_bbox(obj: bpy.types.Object) -> tuple[Vector, Vector]:
    corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    xs = [c.x for c in corners]
    ys = [c.y for c in corners]
    zs = [c.z for c in corners]
    return Vector((min(xs), min(ys), min(zs))), Vector((max(xs), max(ys), max(zs)))


def _setup_render(scene: bpy.types.Scene) -> None:
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.04
    scene.cycles.max_bounces = 4
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 224
    scene.render.resolution_y = 224
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "AgX"

    # Bright soft ambient sky fill so recessed frames and timber read crisply
    if scene.world is None:
        scene.world = bpy.data.worlds.new("ThumbWorld")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
        bg.inputs["Strength"].default_value = 1.05


def _ensure_lights(scene: bpy.types.Scene) -> None:
    for obj in list(bpy.data.objects):
        if obj.type == "LIGHT":
            bpy.data.objects.remove(obj, do_unlink=True)

    key_data = bpy.data.lights.new("thumb_key", type="SUN")
    key_data.energy = 3.2
    key_data.angle = math.radians(6.0)
    key_data.color = (1.0, 0.97, 0.92)
    key_obj = bpy.data.objects.new("thumb_key", key_data)
    key_obj.rotation_euler = (math.radians(52.0), math.radians(10.0), math.radians(-38.0))
    scene.collection.objects.link(key_obj)

    fill_data = bpy.data.lights.new("thumb_fill", type="AREA")
    fill_data.energy = 120.0
    fill_data.size = 5.0
    fill_data.color = (0.86, 0.92, 1.0)
    fill_obj = bpy.data.objects.new("thumb_fill", fill_data)
    fill_obj.location = (-3.8, -4.5, 2.8)
    fill_obj.rotation_euler = (Vector((0, 0, 1)) - fill_obj.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(fill_obj)


def _frame_camera(cam_obj: bpy.types.Object, center: Vector, size: Vector, mod_id: str) -> None:
    cam_data = cam_obj.data
    cam_data.lens = 50.0
    fov = 2.0 * math.atan(cam_data.sensor_width / (2.0 * cam_data.lens))
    radius = max(size.x, size.y, size.z) * 0.56

    # Slightly different hero angle for flat slabs vs tall panels
    if mod_id in ("floor", "ceiling", "roof_flat"):
        az_deg, el_deg = 32.0, 38.0
        dist_scale = 1.56
    elif mod_id == "roof_gable_slope":
        az_deg, el_deg = 38.0, 30.0
        dist_scale = 1.58
    elif mod_id == "post":
        az_deg, el_deg = 30.0, 14.0
        radius = max(size.x, size.y, size.z) * 0.58
        dist_scale = 1.18
    else:
        az_deg, el_deg = 28.0, 16.0
        dist_scale = 1.24

    az = math.radians(az_deg)
    el = math.radians(el_deg)
    dist = (radius / math.sin(fov * 0.5)) * dist_scale

    # Exterior front face is -Y in Blender
    dir_vec = Vector((
        math.sin(az) * math.cos(el),
        -math.cos(az) * math.cos(el),
        math.sin(el),
    ))
    cam_obj.location = center + dir_vec * dist
    cam_obj.rotation_euler = (center - cam_obj.location).to_track_quat("-Z", "Y").to_euler()


def main() -> None:
    THUMBS_DIR.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    _setup_render(scene)
    _ensure_lights(scene)

    # Hide showroom floor
    floor_obj = bpy.data.objects.get("catalog_floor")
    if floor_obj is not None:
        floor_obj.hide_render = True
        floor_obj.hide_viewport = True

    cam_obj = scene.camera
    if cam_obj is None or cam_obj.type != "CAMERA":
        cam_data = bpy.data.cameras.new("thumb_cam")
        cam_obj = bpy.data.objects.new("thumb_cam", cam_data)
        scene.collection.objects.link(cam_obj)
        scene.camera = cam_obj

    # Collect target modules and hide all first
    mod_objs: dict[str, bpy.types.Object] = {}
    for mod_id in MODULE_IDS:
        obj = bpy.data.objects.get(mod_id)
        if obj is not None:
            mod_objs[mod_id] = obj
            obj.hide_render = True

    for mod_id in MODULE_IDS:
        obj = mod_objs.get(mod_id)
        if obj is None:
            print(f"[Thumbs] Missing object: {mod_id}")
            continue

        orig_loc = obj.location.copy()
        obj.location = (0.0, 0.0, 0.0)
        obj.hide_render = False
        bpy.context.view_layer.update()

        bmin, bmax = _world_bbox(obj)
        center = (bmin + bmax) * 0.5
        size = bmax - bmin
        _frame_camera(cam_obj, center, size, mod_id)

        out_path = THUMBS_DIR / f"{mod_id}.png"
        scene.render.filepath = str(out_path)
        bpy.ops.render.render(write_still=True)
        print(f"[Thumbs] Rendered {out_path.name}")

        obj.hide_render = True
        obj.location = orig_loc

    # Restore visibility so blend remains clean
    for obj in mod_objs.values():
        obj.hide_render = False
    if floor_obj is not None:
        floor_obj.hide_render = False
        floor_obj.hide_viewport = False


main()
