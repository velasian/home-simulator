"""Structural modules: column post, modular floor cassette, ceiling cassette."""

from __future__ import annotations

import bpy

from config.dimensions import (
    CEILING_H,
    FLOOR_H,
    GRID_SIZE,
    HALF_GRID,
    MAT_ACCENT,
    MAT_FRAME,
    MAT_INTERIOR,
    MAT_PRIMARY,
    POST_HALF,
    POST_SIZE,
    STORY_HEIGHT,
)
from geometry.mesh_utils import join_objects, make_box, make_box_bounds, make_cylinder_z


def build_post(mats: dict[str, bpy.types.Material]) -> bpy.types.Object:
    """0.14 x 0.14 x 3.00 m structural column with steel anchor shoe & top cap."""
    parts: list[bpy.types.Object] = []

    base_h = 0.022
    cap_h = 0.06
    shaft_z0 = base_h
    shaft_z1 = STORY_HEIGHT - cap_h

    # Main structural timber/steel shaft (with subtle bevel & vertical reveals)
    parts.append(
        make_box_bounds(
            "post_shaft",
            (-POST_HALF, POST_HALF),
            (-POST_HALF, POST_HALF),
            (shaft_z0, shaft_z1),
            mats[MAT_PRIMARY],
            bevel=0.008,
        )
    )

    # Four subtle recessed slot collar bands for modular panel alignment look
    for z in (0.18, 2.82):
        parts.append(
            make_box(
                f"post_collar_{z:.2f}",
                (POST_SIZE + 0.012, POST_SIZE + 0.012, 0.024),
                (0.0, 0.0, z),
                mats[MAT_FRAME],
                bevel=0.002,
            )
        )

    # Base anchor steel plate & corner bolts
    parts.append(
        make_box_bounds(
            "post_baseplate",
            (-0.092, 0.092),
            (-0.092, 0.092),
            (0.0, base_h),
            mats[MAT_FRAME],
            bevel=0.003,
        )
    )
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            parts.append(
                make_cylinder_z(
                    f"post_bolt_{sx:+.0f}_{sy:+.0f}",
                    radius=0.007,
                    height=0.012,
                    center=(sx * 0.070, sy * 0.070, base_h + 0.006),
                    material=mats[MAT_ACCENT],
                    segments=8,
                )
            )

    # Lower steel shoe fins wrapping shaft
    parts.append(
        make_box_bounds(
            "post_shoe_wrap",
            (-POST_HALF - 0.006, POST_HALF + 0.006),
            (-POST_HALF - 0.006, POST_HALF + 0.006),
            (base_h, base_h + 0.08),
            mats[MAT_FRAME],
            bevel=0.002,
        )
    )

    # Top steel connector cap bracket
    parts.append(
        make_box_bounds(
            "post_top_cap",
            (-POST_HALF - 0.007, POST_HALF + 0.007),
            (-POST_HALF - 0.007, POST_HALF + 0.007),
            (shaft_z1, STORY_HEIGHT),
            mats[MAT_FRAME],
            bevel=0.003,
        )
    )

    return join_objects(parts, "post")


def build_floor(mats: dict[str, bpy.types.Material]) -> bpy.types.Object:
    """1.20 x 1.20 x 0.18 m floor cassette with rim frame, planks & under-ribs."""
    parts: list[bpy.types.Object] = []

    rim_w = 0.05
    plank_t = 0.036
    core_z0 = 0.028
    core_z1 = FLOOR_H - plank_t

    # Structural perimeter rim frame (top flush below plank surface lip)
    rim_bars = [
        ("rim_s", (-HALF_GRID, HALF_GRID), (-HALF_GRID, -HALF_GRID + rim_w)),
        ("rim_n", (-HALF_GRID, HALF_GRID), (HALF_GRID - rim_w, HALF_GRID)),
        ("rim_w", (-HALF_GRID, -HALF_GRID + rim_w), (-HALF_GRID + rim_w, HALF_GRID - rim_w)),
        ("rim_e", (HALF_GRID - rim_w, HALF_GRID), (-HALF_GRID + rim_w, HALF_GRID - rim_w)),
    ]
    for label, xr, yr in rim_bars:
        parts.append(
            make_box_bounds(label, xr, yr, (0.0, FLOOR_H), mats[MAT_FRAME], bevel=0.003)
        )

    # Structural sub-deck core
    inner = HALF_GRID - rim_w
    parts.append(
        make_box_bounds(
            "floor_core",
            (-inner, inner),
            (-inner, inner),
            (core_z0, core_z1),
            mats[MAT_FRAME],
            bevel=0.001,
        )
    )

    # Underside joist ribs (gives realistic depth when viewed from below / upper floor)
    for idx, x in enumerate((-0.36, 0.0, 0.36)):
        parts.append(
            make_box_bounds(
                f"floor_rib_{idx}",
                (x - 0.028, x + 0.028),
                (-inner, inner),
                (0.0, core_z0 + 0.002),
                mats[MAT_FRAME],
                bevel=0.002,
            )
        )

    # Six beveled timber floor planks across Y
    plank_count = 6
    span = inner * 2.0
    gap = 0.004
    plank_w = (span - gap * (plank_count - 1)) / plank_count
    for i in range(plank_count):
        y0 = -inner + i * (plank_w + gap)
        y1 = y0 + plank_w
        parts.append(
            make_box_bounds(
                f"floor_plank_{i}",
                (-inner, inner),
                (y0, y1),
                (core_z1, FLOOR_H),
                mats[MAT_PRIMARY],
                bevel=0.0025,
            )
        )

    return join_objects(parts, "floor")


def build_ceiling(mats: dict[str, bpy.types.Material]) -> bpy.types.Object:
    """1.20 x 1.20 x 0.18 m ceiling cassette (Z = 2.82 -> 3.00) with slats & LED."""
    parts: list[bpy.types.Object] = []

    z0 = STORY_HEIGHT - CEILING_H  # 2.82
    z1 = STORY_HEIGHT  # 3.00
    rim_w = 0.06
    inner = HALF_GRID - rim_w

    # Perimeter structural frame
    rim_bars = [
        ("ceil_rim_s", (-HALF_GRID, HALF_GRID), (-HALF_GRID, -inner)),
        ("ceil_rim_n", (-HALF_GRID, HALF_GRID), (inner, HALF_GRID)),
        ("ceil_rim_w", (-HALF_GRID, -inner), (-inner, inner)),
        ("ceil_rim_e", (inner, HALF_GRID), (-inner, inner)),
    ]
    for label, xr, yr in rim_bars:
        parts.append(make_box_bounds(label, xr, yr, (z0, z1), mats[MAT_FRAME], bevel=0.003))

    # Upper insulated deck lid
    parts.append(
        make_box_bounds(
            "ceil_top_deck",
            (-inner, inner),
            (-inner, inner),
            (z0 + 0.07, z1),
            mats[MAT_INTERIOR],
            bevel=0.002,
        )
    )

    # Recessed acoustic soffit slats on the underside
    slat_count = 8
    span = inner * 2.0
    step = span / slat_count
    slat_w = step * 0.62
    for i in range(slat_count):
        yc = -inner + step * (i + 0.5)
        parts.append(
            make_box(
                f"ceil_slat_{i}",
                (span, slat_w, 0.035),
                (0.0, yc, z0 + 0.042),
                mats[MAT_PRIMARY],
                bevel=0.003,
            )
        )

    # Central recessed slim LED light diffuser strip
    parts.append(
        make_box(
            "ceil_led_housing",
            (0.76, 0.085, 0.025),
            (0.0, 0.0, z0 + 0.018),
            mats[MAT_FRAME],
            bevel=0.002,
        )
    )
    parts.append(
        make_box(
            "ceil_led_strip",
            (0.72, 0.052, 0.012),
            (0.0, 0.0, z0 + 0.008),
            mats[MAT_ACCENT],
            bevel=0.001,
        )
    )

    return join_objects(parts, "ceiling")
