"""Modular wall panels: solid, standard window, panoramic curtain wall, door.

Every wall spans X = -0.60 -> +0.60 (main body -0.53 -> +0.53 with interlocking
tongues tucked neatly inside adjacent structural posts), Z = 0.18 -> 2.82.
Exterior face points toward -Y; interior face points toward +Y.
"""

from __future__ import annotations

import bpy

from config.dimensions import (
    HALF_GRID,
    MAT_ACCENT,
    MAT_FRAME,
    MAT_GLASS,
    MAT_INTERIOR,
    MAT_PRIMARY,
    WALL_BODY_W,
    WALL_HALF_T,
    WALL_TONGUE_T,
    WALL_Z_MAX,
    WALL_Z_MIN,
)
from geometry.mesh_utils import join_objects, make_box, make_box_bounds, make_cylinder_z


def _add_end_tongues(parts: list[bpy.types.Object], mats: dict[str, bpy.types.Material]) -> None:
    """Add interlocking side tongues reaching X = +-0.60 without Z-fighting posts."""
    bx = WALL_BODY_W * 0.5  # 0.53
    ht = WALL_TONGUE_T * 0.5  # 0.03
    z0 = WALL_Z_MIN + 0.02
    z1 = WALL_Z_MAX - 0.02
    parts.append(
        make_box_bounds("tongue_w", (-HALF_GRID, -bx), (-ht, ht), (z0, z1), mats[MAT_FRAME], bevel=0.002)
    )
    parts.append(
        make_box_bounds("tongue_e", (bx, HALF_GRID), (-ht, ht), (z0, z1), mats[MAT_FRAME], bevel=0.002)
    )


def _add_wall_frame(parts: list[bpy.types.Object], mats: dict[str, bpy.types.Material]) -> None:
    """Add crisp top/bottom/side perimeter structural frame rails."""
    bx = WALL_BODY_W * 0.5
    ht = WALL_HALF_T
    rail_h = 0.045
    stile_w = 0.035

    parts.append(
        make_box_bounds(
            "rail_bot", (-bx, bx), (-ht, ht), (WALL_Z_MIN, WALL_Z_MIN + rail_h), mats[MAT_FRAME], bevel=0.002
        )
    )
    parts.append(
        make_box_bounds(
            "rail_top", (-bx, bx), (-ht, ht), (WALL_Z_MAX - rail_h, WALL_Z_MAX), mats[MAT_FRAME], bevel=0.002
        )
    )
    parts.append(
        make_box_bounds(
            "stile_w",
            (-bx, -bx + stile_w),
            (-ht, ht),
            (WALL_Z_MIN + rail_h, WALL_Z_MAX - rail_h),
            mats[MAT_FRAME],
            bevel=0.002,
        )
    )
    parts.append(
        make_box_bounds(
            "stile_e",
            (bx - stile_w, bx),
            (-ht, ht),
            (WALL_Z_MIN + rail_h, WALL_Z_MAX - rail_h),
            mats[MAT_FRAME],
            bevel=0.002,
        )
    )
    _add_end_tongues(parts, mats)


def build_wall_solid(mats: dict[str, bpy.types.Material]) -> bpy.types.Object:
    """Solid insulated modular wall panel with horizontal shadow-gap reveals."""
    parts: list[bpy.types.Object] = []
    _add_wall_frame(parts, mats)

    ix = WALL_BODY_W * 0.5 - 0.035  # 0.495
    z0 = WALL_Z_MIN + 0.045
    z1 = WALL_Z_MAX - 0.045

    # Core structural backing (dark recess visible in horizontal shadow gaps)
    parts.append(
        make_box_bounds("wall_core", (-ix, ix), (-0.042, 0.030), (z0, z1), mats[MAT_FRAME], bevel=0.001)
    )

    # Interior clean plaster panel (+Y side)
    parts.append(
        make_box_bounds("wall_int", (-ix, ix), (0.030, WALL_HALF_T), (z0, z1), mats[MAT_INTERIOR], bevel=0.002)
    )

    # Exterior architectural panel split into 3 courses with crisp shadow gaps
    course_count = 3
    gap = 0.010
    course_h = (z1 - z0 - gap * (course_count - 1)) / course_count
    for i in range(course_count):
        cz0 = z0 + i * (course_h + gap)
        cz1 = cz0 + course_h
        parts.append(
            make_box_bounds(
                f"wall_ext_{i}",
                (-ix, ix),
                (-WALL_HALF_T, -0.042),
                (cz0, cz1),
                mats[MAT_PRIMARY],
                bevel=0.003,
            )
        )

    return join_objects(parts, "wall_solid")


def build_wall_window(mats: dict[str, bpy.types.Material]) -> bpy.types.Object:
    """Wall panel with centered 0.80 x 1.30 m recessed window, frame & exterior sill."""
    parts: list[bpy.types.Object] = []
    _add_wall_frame(parts, mats)

    ix = WALL_BODY_W * 0.5 - 0.035  # 0.495
    z0 = WALL_Z_MIN + 0.045  # 0.225
    z1 = WALL_Z_MAX - 0.045  # 2.775

    win_hw = 0.40  # total 0.80 m opening
    win_z0 = 1.05
    win_z1 = 2.35  # total 1.30 m opening

    # Solid spandrel below window
    for name, yr, mat in (
        ("spandrel_ext", (-WALL_HALF_T, 0.020), mats[MAT_PRIMARY]),
        ("spandrel_int", (0.020, WALL_HALF_T), mats[MAT_INTERIOR]),
    ):
        parts.append(make_box_bounds(name, (-ix, ix), yr, (z0, win_z0), mat, bevel=0.002))

    # Solid header above window
    for name, yr, mat in (
        ("header_ext", (-WALL_HALF_T, 0.020), mats[MAT_PRIMARY]),
        ("header_int", (0.020, WALL_HALF_T), mats[MAT_INTERIOR]),
    ):
        parts.append(make_box_bounds(name, (-ix, ix), yr, (win_z1, z1), mat, bevel=0.002))

    # Side piers flanking the window
    for side, xr in (("w", (-ix, -win_hw)), ("e", (win_hw, ix))):
        parts.append(
            make_box_bounds(f"pier_ext_{side}", xr, (-WALL_HALF_T, 0.020), (win_z0, win_z1), mats[MAT_PRIMARY], bevel=0.002)
        )
        parts.append(
            make_box_bounds(f"pier_int_{side}", xr, (0.020, WALL_HALF_T), (win_z0, win_z1), mats[MAT_INTERIOR], bevel=0.002)
        )

    # Aluminum recessed window box frame
    ft = 0.042
    fy0, fy1 = -WALL_HALF_T - 0.008, WALL_HALF_T + 0.005
    parts.append(make_box_bounds("win_bot", (-win_hw, win_hw), (fy0, fy1), (win_z0, win_z0 + ft), mats[MAT_FRAME], bevel=0.002))
    parts.append(make_box_bounds("win_top", (-win_hw, win_hw), (fy0, fy1), (win_z1 - ft, win_z1), mats[MAT_FRAME], bevel=0.002))
    parts.append(make_box_bounds("win_l", (-win_hw, -win_hw + ft), (fy0, fy1), (win_z0 + ft, win_z1 - ft), mats[MAT_FRAME], bevel=0.002))
    parts.append(make_box_bounds("win_r", (win_hw - ft, win_hw), (fy0, fy1), (win_z0 + ft, win_z1 - ft), mats[MAT_FRAME], bevel=0.002))

    # Slim central vertical mullion
    parts.append(
        make_box_bounds("win_mullion", (-0.016, 0.016), (-0.028, 0.028), (win_z0 + ft, win_z1 - ft), mats[MAT_FRAME], bevel=0.002)
    )

    # Projecting exterior drip sill (-Y)
    parts.append(
        make_box_bounds(
            "win_sill_ext",
            (-win_hw - 0.025, win_hw + 0.025),
            (-WALL_HALF_T - 0.048, -WALL_HALF_T + 0.01),
            (win_z0 - 0.026, win_z0 + 0.004),
            mats[MAT_FRAME],
            bevel=0.002,
        )
    )

    # Architectural double-glazing pane
    parts.append(
        make_box_bounds(
            "win_glass",
            (-win_hw + ft * 0.85, win_hw - ft * 0.85),
            (-0.009, 0.009),
            (win_z0 + ft * 0.85, win_z1 - ft * 0.85),
            mats[MAT_GLASS],
            bevel=0.0,
        )
    )

    return join_objects(parts, "wall_window")


def build_wall_window_full(mats: dict[str, bpy.types.Material]) -> bpy.types.Object:
    """Panoramic full-height curtain wall module with upper transom bar."""
    parts: list[bpy.types.Object] = []
    _add_wall_frame(parts, mats)

    ix = WALL_BODY_W * 0.5 - 0.035  # 0.495
    z0 = WALL_Z_MIN + 0.045
    z1 = WALL_Z_MAX - 0.045
    transom_z = 2.25
    ft = 0.038

    # Inner glazing frame
    fy0, fy1 = -0.048, 0.048
    parts.append(make_box_bounds("cw_bot", (-ix, ix), (fy0, fy1), (z0, z0 + ft), mats[MAT_FRAME], bevel=0.002))
    parts.append(make_box_bounds("cw_top", (-ix, ix), (fy0, fy1), (z1 - ft, z1), mats[MAT_FRAME], bevel=0.002))
    parts.append(make_box_bounds("cw_transom", (-ix, ix), (-0.042, 0.042), (transom_z - 0.02, transom_z + 0.02), mats[MAT_FRAME], bevel=0.002))
    parts.append(make_box_bounds("cw_l", (-ix, -ix + ft), (fy0, fy1), (z0 + ft, z1 - ft), mats[MAT_FRAME], bevel=0.002))
    parts.append(make_box_bounds("cw_r", (ix - ft, ix), (fy0, fy1), (z0 + ft, z1 - ft), mats[MAT_FRAME], bevel=0.002))

    # Main lower glass & upper transom glass
    parts.append(
        make_box_bounds("cw_glass_low", (-ix + ft * 0.85, ix - ft * 0.85), (-0.010, 0.010), (z0 + ft * 0.85, transom_z - 0.018), mats[MAT_GLASS], bevel=0.0)
    )
    parts.append(
        make_box_bounds("cw_glass_top", (-ix + ft * 0.85, ix - ft * 0.85), (-0.010, 0.010), (transom_z + 0.018, z1 - ft * 0.85), mats[MAT_GLASS], bevel=0.0)
    )

    return join_objects(parts, "wall_window_full")


def build_wall_door(mats: dict[str, bpy.types.Material]) -> bpy.types.Object:
    """Entry door module: 0.84 x 2.15 m door leaf, tubular handles, top transom."""
    parts: list[bpy.types.Object] = []
    _add_wall_frame(parts, mats)

    ix = WALL_BODY_W * 0.5 - 0.035  # 0.495
    z1 = WALL_Z_MAX - 0.045  # 2.775
    door_hw = 0.42  # 0.84 m wide clear door
    door_z0 = WALL_Z_MIN + 0.020
    door_z1 = WALL_Z_MIN + 2.170  # 2.15 m tall door leaf

    # Side wall strips flanking the door jamb
    for side, xr in (("w", (-ix, -door_hw)), ("e", (door_hw, ix))):
        parts.append(
            make_box_bounds(f"door_side_ext_{side}", xr, (-WALL_HALF_T, 0.020), (WALL_Z_MIN + 0.045, z1), mats[MAT_PRIMARY], bevel=0.002)
        )
        parts.append(
            make_box_bounds(f"door_side_int_{side}", xr, (0.020, WALL_HALF_T), (WALL_Z_MIN + 0.045, z1), mats[MAT_INTERIOR], bevel=0.002)
        )

    # Door jamb frame + threshold plate
    jt = 0.042
    fy0, fy1 = -WALL_HALF_T - 0.008, WALL_HALF_T + 0.008
    parts.append(make_box_bounds("door_threshold", (-door_hw - 0.01, door_hw + 0.01), (fy0, fy1), (WALL_Z_MIN, door_z0), mats[MAT_FRAME], bevel=0.002))
    parts.append(make_box_bounds("door_jamb_l", (-door_hw, -door_hw + jt), (fy0, fy1), (door_z0, z1), mats[MAT_FRAME], bevel=0.002))
    parts.append(make_box_bounds("door_jamb_r", (door_hw - jt, door_hw), (fy0, fy1), (door_z0, z1), mats[MAT_FRAME], bevel=0.002))
    parts.append(make_box_bounds("door_head", (-door_hw, door_hw), (fy0, fy1), (door_z1, door_z1 + 0.045), mats[MAT_FRAME], bevel=0.002))
    parts.append(make_box_bounds("door_top_bar", (-door_hw, door_hw), (fy0, fy1), (z1 - 0.04, z1), mats[MAT_FRAME], bevel=0.002))

    # Recessed solid architectural door leaf with subtle vertical groove strip
    lx0 = -door_hw + jt + 0.004
    lx1 = door_hw - jt - 0.004
    lz0 = door_z0 + 0.006
    lz1 = door_z1 - 0.004
    parts.append(
        make_box_bounds("door_leaf", (lx0, lx1), (-0.028, 0.028), (lz0, lz1), mats[MAT_PRIMARY], bevel=0.004)
    )
    # Minimal vertical accent inlay stripe near latch edge
    parts.append(
        make_box_bounds("door_inlay_ext", (0.14, 0.165), (-0.032, -0.026), (lz0 + 0.12, lz1 - 0.12), mats[MAT_FRAME], bevel=0.001)
    )

    # Vertical tubular architectural pull handles on both sides
    handle_x = 0.25
    handle_z_mid = WALL_Z_MIN + 1.08
    handle_h = 0.62
    for side, y_off, dir_sign in (("ext", -0.068, -1.0), ("int", 0.068, 1.0)):
        parts.append(
            make_cylinder_z(
                f"handle_bar_{side}",
                radius=0.012,
                height=handle_h,
                center=(handle_x, y_off, handle_z_mid),
                material=mats[MAT_ACCENT],
                segments=12,
            )
        )
        for sz in (-0.23, 0.23):
            parts.append(
                make_box(
                    f"handle_standoff_{side}_{sz:+.2f}",
                    (0.020, 0.044, 0.020),
                    (handle_x, y_off - dir_sign * 0.022, handle_z_mid + sz),
                    mats[MAT_ACCENT],
                    bevel=0.003,
                )
            )

    # Glazed transom above door
    parts.append(
        make_box_bounds(
            "door_transom_glass",
            (-door_hw + jt, door_hw - jt),
            (-0.009, 0.009),
            (door_z1 + 0.045, z1 - 0.04),
            mats[MAT_GLASS],
            bevel=0.0,
        )
    )

    return join_objects(parts, "wall_door")
