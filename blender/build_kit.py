"""Master build script for the ModuHome modular house Blender kit.

Builds all 14 modular architectural assets at origin (0, 0, 0), exports each
individually to `../web/public/models/<module_id>.glb` (Blender 5.0+ safe),
and then arranges them into a clean catalog showroom inside the `.blend` file.
"""

from __future__ import annotations

import math
import os
import sys
from pathlib import Path
from typing import Callable

import bpy
from mathutils import Vector

# Ensure sibling packages (`config`, `materials`, `geometry`) are importable
SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from config.dimensions import MODULE_IDS  # noqa: E402
from geometry.facade_parts import (  # noqa: E402
    build_facade_board_batten,
    build_facade_breeze,
    build_facade_ribbed,
    build_facade_slats,
)
from geometry.roof_parts import (  # noqa: E402
    build_roof_flat,
    build_roof_gable_slope,
    build_roof_gable_wall,
)
from geometry.structure_parts import build_ceiling, build_floor, build_post  # noqa: E402
from geometry.wall_parts import (  # noqa: E402
    build_wall_door,
    build_wall_solid,
    build_wall_window,
    build_wall_window_full,
)
from materials.library import create_material_library  # noqa: E402

EXPORT_DIR = SCRIPT_DIR.parent / "web" / "public" / "models"


def _reset_scene() -> None:
    """Remove default Blender objects without calling read_factory_settings."""
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in list(bpy.data.meshes):
        bpy.data.meshes.remove(mesh, do_unlink=True)
    for light in list(bpy.data.lights):
        bpy.data.lights.remove(light, do_unlink=True)
    for cam in list(bpy.data.cameras):
        bpy.data.cameras.remove(cam, do_unlink=True)


def _export_glb(obj: bpy.types.Object, output_path: Path) -> None:
    """Export a single module selected at origin (0,0,0) as a Y-up GLB."""
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    # CRITICAL Blender 5.0+: use export_image_format='AUTO' (never export_textures)
    bpy.ops.export_scene.gltf(
        filepath=str(output_path),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
        export_texcoords=True,
        export_normals=True,
    )


def _setup_studio_environment(catalog_center: Vector) -> None:
    """Create a bright neutral architectural showroom floor, lights, and camera."""
    scene = bpy.context.scene

    # World background: clean soft architectural daylight gradient
    world = scene.world
    if world is None:
        world = bpy.data.worlds.new("StudioWorld")
        scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (0.86, 0.90, 0.95, 1.0)
        bg.inputs["Strength"].default_value = 0.75

    # Ground plane sitting strictly at Z = 0
    bpy.ops.mesh.primitive_plane_add(size=42.0, location=(catalog_center.x, catalog_center.y, -0.002))
    floor = bpy.context.active_object
    floor.name = "catalog_floor"
    floor_mat = bpy.data.materials.new("mat_studio_floor")
    floor_mat.use_nodes = True
    bsdf = floor_mat.node_tree.nodes.get("Principled BSDF")
    if bsdf is not None:
        bsdf.inputs["Base Color"].default_value = (0.78, 0.79, 0.80, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.88
    floor.data.materials.append(floor_mat)

    # Key sunlight
    sun_data = bpy.data.lights.new("key_sun", type="SUN")
    sun_data.energy = 3.2
    sun_data.angle = math.radians(2.5)
    sun_data.color = (1.0, 0.96, 0.90)
    sun_obj = bpy.data.objects.new("key_sun", sun_data)
    sun_obj.rotation_euler = (math.radians(52.0), math.radians(12.0), math.radians(-38.0))
    scene.collection.objects.link(sun_obj)

    # Soft cool fill area light from opposite front angle
    fill_data = bpy.data.lights.new("fill_area", type="AREA")
    fill_data.energy = 600.0
    fill_data.size = 10.0
    fill_data.color = (0.86, 0.92, 1.0)
    fill_obj = bpy.data.objects.new("fill_area", fill_data)
    fill_obj.location = (catalog_center.x - 10.0, catalog_center.y - 11.0, 7.5)
    direction = catalog_center - fill_obj.location
    fill_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(fill_obj)

    # Framed catalog overview camera looking at exterior faces (-Y side)
    cam_data = bpy.data.cameras.new("catalog_camera")
    cam_data.lens = 36.0
    cam_obj = bpy.data.objects.new("catalog_camera", cam_data)
    cam_obj.location = (catalog_center.x + 2.2, catalog_center.y - 14.5, 6.2)
    target = Vector((catalog_center.x, catalog_center.y, 1.45))
    cam_obj.rotation_euler = (target - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj


def main() -> None:
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    _reset_scene()

    mats = create_material_library()

    catalog_coll = bpy.data.collections.new("mod_catalog")
    bpy.context.scene.collection.children.link(catalog_coll)

    builders: dict[str, Callable[[dict[str, bpy.types.Material]], bpy.types.Object]] = {
        "post": build_post,
        "floor": build_floor,
        "ceiling": build_ceiling,
        "wall_solid": build_wall_solid,
        "wall_window": build_wall_window,
        "wall_window_full": build_wall_window_full,
        "wall_door": build_wall_door,
        "roof_flat": build_roof_flat,
        "roof_gable_slope": build_roof_gable_slope,
        "roof_gable_wall": build_roof_gable_wall,
        "facade_slats": build_facade_slats,
        "facade_breeze": build_facade_breeze,
        "facade_ribbed": build_facade_ribbed,
        "facade_board_batten": build_facade_board_batten,
    }

    built_objects: list[bpy.types.Object] = []
    for mod_id in MODULE_IDS:
        obj = builders[mod_id](mats)
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        catalog_coll.objects.link(obj)

        out_path = EXPORT_DIR / f"{mod_id}.glb"
        _export_glb(obj, out_path)
        size_kb = os.path.getsize(out_path) / 1024.0
        print(f"[ModuHome] Exported {mod_id}.glb ({size_kb:.1f} KB)")
        built_objects.append(obj)

    # Arrange the 14 modules neatly into 2 rows x 7 columns inside the .blend showroom
    spacing_x = 2.05
    spacing_y = 3.20
    cols = 7
    for idx, obj in enumerate(built_objects):
        row = idx // cols
        col = idx % cols
        x = (col - (cols - 1) * 0.5) * spacing_x
        y = (row - 0.5) * spacing_y
        obj.location = (x, y, 0.0)

    _setup_studio_environment(Vector((0.0, 0.0, 1.4)))

    scene = bpy.context.scene
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 800
    print(f"[ModuHome] Catalog ready: {len(built_objects)} modules in {EXPORT_DIR}")


main()
