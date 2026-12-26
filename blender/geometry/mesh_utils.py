"""Reusable bmesh geometry helpers with world-meter box-projected UVs."""

from __future__ import annotations

import math
from typing import Iterable

import bmesh
import bpy
from mathutils import Matrix, Vector


def _apply_box_uvs(bm: bmesh.types.BMesh, uv_scale: float = 1.0) -> None:
    """Assign clean meter-scaled triplanar box UVs so textures tile across panels."""
    uv_layer = bm.loops.layers.uv.verify()
    for face in bm.faces:
        n = face.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in face.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x * uv_scale, co.y * uv_scale
            elif ax >= ay:
                u, v = co.y * uv_scale, co.z * uv_scale
            else:
                u, v = co.x * uv_scale, co.z * uv_scale
            loop[uv_layer].uv = (u, v)


def _create_object_from_bmesh(
    bm: bmesh.types.BMesh,
    name: str,
    material: bpy.types.Material,
    uv_scale: float = 1.0,
    collection: bpy.types.Collection | None = None,
) -> bpy.types.Object:
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    _apply_box_uvs(bm, uv_scale=uv_scale)

    mesh = bpy.data.meshes.new(name=f"{name}_mesh")
    bm.to_mesh(mesh)
    bm.free()

    mesh.materials.append(material)
    for poly in mesh.polygons:
        poly.material_index = 0
        poly.use_smooth = False

    obj = bpy.data.objects.new(name, mesh)
    target_coll = collection or bpy.context.scene.collection
    target_coll.objects.link(obj)
    return obj


def make_box(
    name: str,
    size: tuple[float, float, float],
    center: tuple[float, float, float],
    material: bpy.types.Material,
    bevel: float = 0.003,
    uv_scale: float = 1.0,
    rot_euler: tuple[float, float, float] | None = None,
    collection: bpy.types.Collection | None = None,
) -> bpy.types.Object:
    """Create a beveled box mesh centered at `center` with meter-scale UVs."""
    sx, sy, sz = size
    cx, cy, cz = center

    bm = bmesh.new()
    scale_mat = Matrix.Diagonal((sx, sy, sz, 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=scale_mat)

    if bevel > 0.0:
        safe_bevel = min(bevel, min(sx, sy, sz) * 0.22)
        if safe_bevel > 1e-4:
            bmesh.ops.bevel(
                bm,
                geom=list(bm.edges),
                offset=safe_bevel,
                segments=1,
                affect="EDGES",
                clamp_overlap=True,
            )

    if rot_euler is not None:
        rx, ry, rz = rot_euler
        rot_mat = (
            Matrix.Rotation(rz, 4, "Z")
            @ Matrix.Rotation(ry, 4, "Y")
            @ Matrix.Rotation(rx, 4, "X")
        )
        bmesh.ops.transform(bm, matrix=rot_mat, verts=bm.verts)

    bmesh.ops.translate(bm, vec=Vector((cx, cy, cz)), verts=bm.verts)
    return _create_object_from_bmesh(
        bm, name=name, material=material, uv_scale=uv_scale, collection=collection
    )


def make_box_bounds(
    name: str,
    x_range: tuple[float, float],
    y_range: tuple[float, float],
    z_range: tuple[float, float],
    material: bpy.types.Material,
    bevel: float = 0.003,
    uv_scale: float = 1.0,
) -> bpy.types.Object:
    """Create a box directly from explicit min/max bounds on X, Y, Z."""
    x0, x1 = x_range
    y0, y1 = y_range
    z0, z1 = z_range
    return make_box(
        name=name,
        size=(x1 - x0, y1 - y0, z1 - z0),
        center=((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5),
        material=material,
        bevel=bevel,
        uv_scale=uv_scale,
    )


def make_prism_xz(
    name: str,
    verts_2d_xz: list[tuple[float, float]],
    y_min: float,
    y_max: float,
    material: bpy.types.Material,
    uv_scale: float = 1.0,
) -> bpy.types.Object:
    """Extrude a 2D polygon defined in (X, Z) from `y_min` to `y_max`."""
    bm = bmesh.new()
    front = [bm.verts.new((x, y_min, z)) for (x, z) in verts_2d_xz]
    back = [bm.verts.new((x, y_max, z)) for (x, z) in verts_2d_xz]

    n = len(verts_2d_xz)
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([front[i], back[i], back[j], front[j]])

    return _create_object_from_bmesh(bm, name=name, material=material, uv_scale=uv_scale)


def make_prism_yz(
    name: str,
    verts_2d_yz: list[tuple[float, float]],
    x_min: float,
    x_max: float,
    material: bpy.types.Material,
    uv_scale: float = 1.0,
) -> bpy.types.Object:
    """Extrude a 2D polygon defined in (Y, Z) from `x_min` to `x_max`."""
    bm = bmesh.new()
    left = [bm.verts.new((x_min, y, z)) for (y, z) in verts_2d_yz]
    right = [bm.verts.new((x_max, y, z)) for (y, z) in verts_2d_yz]

    n = len(verts_2d_yz)
    bm.faces.new(left)
    bm.faces.new(list(reversed(right)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([left[i], left[j], right[j], right[i]])

    return _create_object_from_bmesh(bm, name=name, material=material, uv_scale=uv_scale)


def make_cylinder_z(
    name: str,
    radius: float,
    height: float,
    center: tuple[float, float, float],
    material: bpy.types.Material,
    segments: int = 14,
) -> bpy.types.Object:
    """Create a vertical cylinder centered at `center`."""
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segments,
        radius1=radius,
        radius2=radius,
        depth=height,
    )
    bmesh.ops.translate(bm, vec=Vector(center), verts=bm.verts)
    return _create_object_from_bmesh(bm, name=name, material=material, uv_scale=2.0)


def join_objects(
    objs: Iterable[bpy.types.Object],
    name: str,
    collection: bpy.types.Collection | None = None,
) -> bpy.types.Object:
    """Join component objects into one clean multi-material mesh at origin (0,0,0)."""
    obj_list = [o for o in objs if o is not None]
    if not obj_list:
        raise ValueError(f"Cannot join empty object list for module '{name}'")

    bpy.ops.object.select_all(action="DESELECT")
    for obj in obj_list:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = obj_list[0]
    if len(obj_list) > 1:
        bpy.ops.object.join()

    merged = bpy.context.view_layer.objects.active
    merged.name = name
    merged.data.name = f"{name}_mesh"

    # Reset object origin strictly to world (0, 0, 0) while preserving geometry
    scene = bpy.context.scene
    prev_cursor = scene.cursor.location.copy()
    scene.cursor.location = (0.0, 0.0, 0.0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    scene.cursor.location = prev_cursor

    if collection is not None:
        for coll in list(merged.users_collection):
            coll.objects.unlink(merged)
        collection.objects.link(merged)

    return merged


def make_slope_rotation_x(rise: float, run: float) -> float:
    """Return X-axis angle (radians) matching slope rise along +Y."""
    return math.atan2(rise, run)
