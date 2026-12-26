"""Decorative exterior facade cladding modules (mount on wall face Y = -0.06)."""

from __future__ import annotations

import math

import bpy

from config.dimensions import (
    FACADE_DEPTH,
    FACADE_W,
    FACADE_Y_BACK,
    MAT_FACADE,
    MAT_FRAME,
    WALL_Z_MAX,
    WALL_Z_MIN,
)
from geometry.mesh_utils import join_objects, make_box, make_box_bounds


def _add_top_bottom_flashings(
    parts: list[bpy.types.Object],
    mats: dict[str, bpy.types.Material],
    depth: float = FACADE_DEPTH,
) -> None:
    hw = FACADE_W * 0.5
    y0 = FACADE_Y_BACK - depth
    y1 = FACADE_Y_BACK
    parts.append(
        make_box_bounds("fac_flash_bot", (-hw, hw), (y0, y1), (WALL_Z_MIN, WALL_Z_MIN + 0.03), mats[MAT_FRAME], bevel=0.002)
    )
    parts.append(
        make_box_bounds("fac_flash_top", (-hw, hw), (y0, y1), (WALL_Z_MAX - 0.03, WALL_Z_MAX), mats[MAT_FRAME], bevel=0.002)
    )


def build_facade_slats(mats: dict[str, bpy.types.Material]) -> bpy.types.Object:
    """11 vertical timber/WPC louver battens on 3 recessed horizontal backing rails."""
    parts: list[bpy.types.Object] = []
    hw = FACADE_W * 0.5  # 0.53
    z0 = WALL_Z_MIN + 0.03
    z1 = WALL_Z_MAX - 0.03
    _add_top_bottom_flashings(parts, mats)

    # 3 dark horizontal mounting cleats directly against wall face
    for i, rz in enumerate((WALL_Z_MIN + 0.34, (WALL_Z_MIN + WALL_Z_MAX) * 0.5, WALL_Z_MAX - 0.34)):
        parts.append(
            make_box(
                f"slat_rail_{i}",
                (FACADE_W - 0.01, 0.018, 0.032),
                (0.0, FACADE_Y_BACK - 0.009, rz),
                mats[MAT_FRAME],
                bevel=0.002,
            )
        )

    # 11 crisp vertical louvers protruding out to Y = -0.115
    slat_count = 11
    usable_w = FACADE_W - 0.04
    step = usable_w / (slat_count - 1)
    for i in range(slat_count):
        x = -usable_w * 0.5 + i * step
        parts.append(
            make_box_bounds(
                f"slat_{i}",
                (x - 0.018, x + 0.018),
                (FACADE_Y_BACK - FACADE_DEPTH, FACADE_Y_BACK - 0.018),
                (z0, z1),
                mats[MAT_FACADE],
                bevel=0.003,
            )
        )

    return join_objects(parts, "facade_slats")


def build_facade_breeze(mats: dict[str, bpy.types.Material]) -> bpy.types.Object:
    """Tropical architectural roster / breeze-block screen (4 x 9 beveled modules)."""
    parts: list[bpy.types.Object] = []
    hw = FACADE_W * 0.5  # 0.53
    z0 = WALL_Z_MIN + 0.03
    z1 = WALL_Z_MAX - 0.03
    y0 = FACADE_Y_BACK - FACADE_DEPTH
    y1 = FACADE_Y_BACK
    _add_top_bottom_flashings(parts, mats)

    # Side perimeter carrier frame
    fw = 0.025
    parts.append(make_box_bounds("breeze_side_w", (-hw, -hw + fw), (y0, y1), (z0, z1), mats[MAT_FRAME], bevel=0.002))
    parts.append(make_box_bounds("breeze_side_e", (hw - fw, hw), (y0, y1), (z0, z1), mats[MAT_FRAME], bevel=0.002))

    # 4 x 9 grid of hollow breeze-block cells with centered diamond shadow motif
    cols = 4
    rows = 9
    inner_x0 = -hw + fw
    inner_w = FACADE_W - fw * 2.0
    inner_h = z1 - z0
    cell_w = inner_w / cols
    cell_h = inner_h / rows
    bar_t = 0.022
    ym = (y0 + y1) * 0.5
    depth = FACADE_DEPTH - 0.006

    # Horizontal & vertical outer cell grid ribs
    for r in range(rows + 1):
        zc = z0 + r * cell_h
        parts.append(
            make_box(
                f"breeze_h_{r}",
                (inner_w, depth, bar_t),
                (0.0, ym, zc),
                mats[MAT_FACADE],
                bevel=0.002,
            )
        )
    for c in range(cols + 1):
        xc = inner_x0 + c * cell_w
        parts.append(
            make_box(
                f"breeze_v_{c}",
                (bar_t, depth, inner_h),
                (xc, ym, (z0 + z1) * 0.5),
                mats[MAT_FACADE],
                bevel=0.002,
            )
        )

    # Diagonal geometric cross-louver bars spanning corner-to-corner solidly
    diag_len = math.hypot(cell_w, cell_h) * 0.96
    diag_angle = math.atan2(cell_h, cell_w)
    for r in range(rows):
        zc = z0 + (r + 0.5) * cell_h
        for c in range(cols):
            xc = inner_x0 + (c + 0.5) * cell_w
            angle = diag_angle if (r + c) % 2 == 0 else -diag_angle
            parts.append(
                make_box(
                    f"breeze_diag_{r}_{c}",
                    (diag_len, depth * 0.80, 0.022),
                    (xc, ym - 0.002, zc),
                    mats[MAT_FACADE],
                    bevel=0.002,
                    rot_euler=(0.0, angle, 0.0),
                )
            )

    return join_objects(parts, "facade_breeze")


def build_facade_ribbed(mats: dict[str, bpy.types.Material]) -> bpy.types.Object:
    """Modern standing-seam / ribbed cladding panel with 7 vertical raised ribs."""
    parts: list[bpy.types.Object] = []
    hw = FACADE_W * 0.5  # 0.53
    z0 = WALL_Z_MIN + 0.03
    z1 = WALL_Z_MAX - 0.03
    _add_top_bottom_flashings(parts, mats, depth=0.048)

    # Flat base pan sheet sitting tight against exterior wall
    parts.append(
        make_box_bounds(
            "rib_base_sheet",
            (-hw, hw),
            (FACADE_Y_BACK - 0.012, FACADE_Y_BACK),
            (z0, z1),
            mats[MAT_FACADE],
            bevel=0.001,
        )
    )

    # 7 crisp vertical standing-seam ribs
    rib_count = 7
    step = FACADE_W / rib_count
    for i in range(rib_count):
        xc = -hw + (i + 0.5) * step
        # Broad backing channel + narrow proud standing seam crest
        parts.append(
            make_box_bounds(
                f"rib_crest_{i}",
                (xc - 0.016, xc + 0.016),
                (FACADE_Y_BACK - 0.046, FACADE_Y_BACK - 0.012),
                (z0, z1),
                mats[MAT_FACADE],
                bevel=0.003,
            )
        )
        parts.append(
            make_box_bounds(
                f"rib_cap_{i}",
                (xc - 0.007, xc + 0.007),
                (FACADE_Y_BACK - 0.052, FACADE_Y_BACK - 0.044),
                (z0, z1),
                mats[MAT_FRAME],
                bevel=0.001,
            )
        )

    return join_objects(parts, "facade_ribbed")


def build_facade_board_batten(mats: dict[str, bpy.types.Material]) -> bpy.types.Object:
    """Nordic / classic wide vertical boards with 5 raised batten strips & trim rails."""
    parts: list[bpy.types.Object] = []
    hw = FACADE_W * 0.5  # 0.53
    z0 = WALL_Z_MIN + 0.03
    z1 = WALL_Z_MAX - 0.03
    _add_top_bottom_flashings(parts, mats, depth=0.046)

    # 5 wide vertical base boards with subtle vertical shadow joints
    board_count = 5
    gap = 0.006
    board_w = (FACADE_W - gap * (board_count - 1)) / board_count
    for i in range(board_count):
        bx0 = -hw + i * (board_w + gap)
        bx1 = bx0 + board_w
        parts.append(
            make_box_bounds(
                f"bb_board_{i}",
                (bx0, bx1),
                (FACADE_Y_BACK - 0.020, FACADE_Y_BACK),
                (z0, z1),
                mats[MAT_FACADE],
                bevel=0.002,
            )
        )

    # 5 proud vertical batten strips centered over joints / edges
    for i in range(board_count):
        xc = -hw + (i + 0.5) * (FACADE_W / board_count)
        parts.append(
            make_box_bounds(
                f"bb_batten_{i}",
                (xc - 0.022, xc + 0.022),
                (FACADE_Y_BACK - 0.044, FACADE_Y_BACK - 0.020),
                (z0, z1),
                mats[MAT_FACADE],
                bevel=0.003,
            )
        )

    # Mid-height horizontal trim rail tying the Nordic facade together
    parts.append(
        make_box_bounds(
            "bb_mid_rail",
            (-hw, hw),
            (FACADE_Y_BACK - 0.048, FACADE_Y_BACK - 0.018),
            (WALL_Z_MIN + 1.02, WALL_Z_MIN + 1.07),
            mats[MAT_FRAME],
            bevel=0.002,
        )
    )

    return join_objects(parts, "facade_board_batten")
