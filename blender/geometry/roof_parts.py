"""Roof modules: flat parapet roof, gable standing-seam slope, triangular gable wall."""

from __future__ import annotations

import math

import bpy

from config.dimensions import (
    GRID_SIZE,
    HALF_GRID,
    MAT_FRAME,
    MAT_PRIMARY,
    MAT_ROOF,
    ROOF_FLAT_COPING_H,
    ROOF_FLAT_COPING_W,
    ROOF_FLAT_DECK_H,
    ROOF_RISE,
    ROOF_SLAB_T,
    WALL_HALF_T,
)
from geometry.mesh_utils import (
    join_objects,
    make_box,
    make_box_bounds,
    make_prism_xz,
    make_prism_yz,
    make_slope_rotation_x,
)


def build_roof_flat(mats: dict[str, bpy.types.Material]) -> bpy.types.Object:
    """1.20 x 1.20 m flat roof cassette with raised parapet coping lip."""
    parts: list[bpy.types.Object] = []

    deck_h = ROOF_FLAT_DECK_H  # 0.16
    cope_top = deck_h + ROOF_FLAT_COPING_H  # 0.24
    cw = ROOF_FLAT_COPING_W  # 0.07

    # Underside structural deck base
    parts.append(
        make_box_bounds(
            "roof_flat_soffit",
            (-HALF_GRID, HALF_GRID),
            (-HALF_GRID, HALF_GRID),
            (0.0, 0.05),
            mats[MAT_PRIMARY],
            bevel=0.002,
        )
    )

    # Insulated waterproof roof deck core & membrane top
    parts.append(
        make_box_bounds(
            "roof_flat_membrane",
            (-HALF_GRID + cw, HALF_GRID - cw),
            (-HALF_GRID + cw, HALF_GRID - cw),
            (0.05, deck_h),
            mats[MAT_ROOF],
            bevel=0.002,
        )
    )

    # Raised perimeter parapet coping lip
    copings = [
        ("cope_s", (-HALF_GRID, HALF_GRID), (-HALF_GRID, -HALF_GRID + cw)),
        ("cope_n", (-HALF_GRID, HALF_GRID), (HALF_GRID - cw, HALF_GRID)),
        ("cope_w", (-HALF_GRID, -HALF_GRID + cw), (-HALF_GRID + cw, HALF_GRID - cw)),
        ("cope_e", (HALF_GRID - cw, HALF_GRID), (-HALF_GRID + cw, HALF_GRID - cw)),
    ]
    for label, xr, yr in copings:
        parts.append(
            make_box_bounds(label, xr, yr, (0.05, cope_top), mats[MAT_FRAME], bevel=0.004)
        )

    # Subtle outer fascia cap lip protruding slightly
    parts.append(
        make_box_bounds(
            "cope_cap_s", (-HALF_GRID - 0.015, HALF_GRID + 0.015), (-HALF_GRID - 0.015, -HALF_GRID + cw + 0.01), (cope_top - 0.025, cope_top + 0.006), mats[MAT_FRAME], bevel=0.002
        )
    )
    parts.append(
        make_box_bounds(
            "cope_cap_n", (-HALF_GRID - 0.015, HALF_GRID + 0.015), (HALF_GRID - cw - 0.01, HALF_GRID + 0.015), (cope_top - 0.025, cope_top + 0.006), mats[MAT_FRAME], bevel=0.002
        )
    )
    parts.append(
        make_box_bounds(
            "cope_cap_w", (-HALF_GRID - 0.015, -HALF_GRID + cw + 0.01), (-HALF_GRID + cw, HALF_GRID - cw), (cope_top - 0.025, cope_top + 0.006), mats[MAT_FRAME], bevel=0.002
        )
    )
    parts.append(
        make_box_bounds(
            "cope_cap_e", (HALF_GRID - cw - 0.01, HALF_GRID + 0.015), (-HALF_GRID + cw, HALF_GRID - cw), (cope_top - 0.025, cope_top + 0.006), mats[MAT_FRAME], bevel=0.002
        )
    )

    return join_objects(parts, "roof_flat")


def build_roof_gable_slope(mats: dict[str, bpy.types.Material]) -> bpy.types.Object:
    """Sloped roof panel rising from Z=0.00 at Y=-0.60 (eave) to Z=0.60 at Y=+0.60 (ridge)."""
    parts: list[bpy.types.Object] = []

    t = ROOF_SLAB_T  # 0.14
    rise = ROOF_RISE  # 0.60
    run = GRID_SIZE  # 1.20
    slope_angle = make_slope_rotation_x(rise, run)
    slope_len = math.hypot(run, rise)

    # Structural roof slab profile in (Y, Z)
    slab_yz = [
        (-HALF_GRID, 0.0),
        (HALF_GRID, rise),
        (HALF_GRID, rise + t),
        (-HALF_GRID, t),
    ]
    parts.append(
        make_prism_yz("roof_slope_slab", slab_yz, -HALF_GRID, HALF_GRID, mats[MAT_ROOF])
    )

    # Underside timber soffit liner slightly recessed beneath slab
    soffit_yz = [
        (-HALF_GRID, 0.0),
        (HALF_GRID, rise),
        (HALF_GRID, rise + 0.025),
        (-HALF_GRID, 0.025),
    ]
    parts.append(
        make_prism_yz("roof_slope_soffit", soffit_yz, -HALF_GRID + 0.01, HALF_GRID - 0.01, mats[MAT_PRIMARY])
    )

    # Five crisp standing-seam ribs running up the slope
    rib_count = 5
    rib_h = 0.036
    rib_w = 0.024
    # Perpendicular normal to slope pointing up-and-forward (-Y, +Z)
    nx = 0.0
    ny = -rise / slope_len
    nz = run / slope_len
    mid_y = 0.0
    mid_z = rise * 0.5 + t
    off = rib_h * 0.45

    for i in range(rib_count):
        rx = -HALF_GRID + (i + 0.5) * (GRID_SIZE / rib_count)
        parts.append(
            make_box(
                f"roof_seam_{i}",
                (rib_w, slope_len, rib_h),
                (rx + nx * off, mid_y + ny * off, mid_z + nz * off),
                mats[MAT_ROOF],
                bevel=0.003,
                rot_euler=(slope_angle, 0.0, 0.0),
            )
        )

    # Front eave fascia gutter trim & rear ridge cap strip
    parts.append(
        make_box_bounds(
            "roof_eave_fascia",
            (-HALF_GRID, HALF_GRID),
            (-HALF_GRID - 0.025, -HALF_GRID + 0.02),
            (-0.01, t + 0.015),
            mats[MAT_FRAME],
            bevel=0.003,
        )
    )
    parts.append(
        make_box_bounds(
            "roof_ridge_cap",
            (-HALF_GRID, HALF_GRID),
            (HALF_GRID - 0.035, HALF_GRID + 0.015),
            (rise + t - 0.02, rise + t + 0.042),
            mats[MAT_FRAME],
            bevel=0.003,
        )
    )

    # Side gable trim strips
    for side, xr in (("w", (-HALF_GRID, -HALF_GRID + 0.025)), ("e", (HALF_GRID - 0.025, HALF_GRID))):
        trim_yz = [
            (-HALF_GRID, -0.005),
            (HALF_GRID, rise - 0.005),
            (HALF_GRID, rise + t + 0.015),
            (-HALF_GRID, t + 0.015),
        ]
        parts.append(make_prism_yz(f"roof_trim_{side}", trim_yz, xr[0], xr[1], mats[MAT_FRAME]))

    return join_objects(parts, "roof_gable_slope")


def build_roof_gable_wall(mats: dict[str, bpy.types.Material]) -> bpy.types.Object:
    """Triangular gable infill wall: Z=0.00 at X=-0.60 rising to Z=0.60 at X=+0.60.

    Rotating 180 deg mirrors the slope direction seamlessly.
    """
    parts: list[bpy.types.Object] = []

    rise = ROOF_RISE
    ht = WALL_HALF_T  # 0.06
    tri_xz = [
        (-HALF_GRID, 0.0),
        (HALF_GRID, 0.0),
        (HALF_GRID, rise),
    ]

    # Unified exterior triangular prism so 180 deg mirroring always matches primary material
    parts.append(make_prism_xz("gable_body", tri_xz, -ht, ht, mats[MAT_PRIMARY]))

    # Slim bottom sill flashing and high vertical edge cap
    parts.append(
        make_box_bounds(
            "gable_bot_trim",
            (-HALF_GRID, HALF_GRID),
            (-ht - 0.004, ht + 0.004),
            (0.0, 0.032),
            mats[MAT_FRAME],
            bevel=0.002,
        )
    )
    parts.append(
        make_box_bounds(
            "gable_high_trim",
            (HALF_GRID - 0.032, HALF_GRID),
            (-ht - 0.004, ht + 0.004),
            (0.0, rise),
            mats[MAT_FRAME],
            bevel=0.002,
        )
    )

    return join_objects(parts, "roof_gable_wall")
