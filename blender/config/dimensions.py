"""Shared metric dimension contract and module catalog identifiers.

Single source of truth for the Blender modular house asset generator.
All measurements are in meters (Blender Z-up, exterior wall faces -Y).
Exported to glTF with export_yup=True so:
  Blender +X -> Three.js +X
  Blender +Z -> Three.js +Y (Up)
  Blender -Y -> Three.js +Z (Exterior front face)
"""

from __future__ import annotations

# Primary architectural grid
GRID_SIZE: float = 1.20
HALF_GRID: float = GRID_SIZE * 0.50

# Vertical story breakdown
STORY_HEIGHT: float = 3.00
FLOOR_H: float = 0.18
CEILING_H: float = 0.18
WALL_Z_MIN: float = FLOOR_H
WALL_Z_MAX: float = STORY_HEIGHT - CEILING_H
WALL_H: float = WALL_Z_MAX - WALL_Z_MIN  # 2.64 m clear interior height

# Structural columns & wall geometry
POST_SIZE: float = 0.14
POST_HALF: float = POST_SIZE * 0.50
WALL_T: float = 0.12
WALL_HALF_T: float = WALL_T * 0.50  # 0.06 m (proud 0.01 m inside post face)
WALL_BODY_W: float = GRID_SIZE - POST_SIZE  # 1.06 m clear between posts
WALL_TONGUE_T: float = 0.06  # interlocking end-flange tucked inside post

# Facade cladding zone (mounts flush on exterior face of wall at Y = -0.06)
FACADE_W: float = WALL_BODY_W  # 1.06 m
FACADE_Y_BACK: float = -WALL_HALF_T  # -0.06 m
FACADE_DEPTH: float = 0.055  # protrudes to Y = -0.115 m

# Roof dimensions
ROOF_FLAT_DECK_H: float = 0.16
ROOF_FLAT_COPING_H: float = 0.08
ROOF_FLAT_COPING_W: float = 0.07
ROOF_RISE: float = 0.60
ROOF_SLAB_T: float = 0.14

# Semantic material names shared across all exported GLBs
MAT_PRIMARY = "mat_primary"
MAT_INTERIOR = "mat_interior"
MAT_FRAME = "mat_frame"
MAT_FACADE = "mat_facade"
MAT_ROOF = "mat_roof"
MAT_GLASS = "mat_glass"
MAT_ACCENT = "mat_accent"

ALL_MATERIAL_NAMES: tuple[str, ...] = (
    MAT_PRIMARY,
    MAT_INTERIOR,
    MAT_FRAME,
    MAT_FACADE,
    MAT_ROOF,
    MAT_GLASS,
    MAT_ACCENT,
)

# Ordered module IDs matching the web catalog
MODULE_IDS: tuple[str, ...] = (
    "post",
    "floor",
    "ceiling",
    "wall_solid",
    "wall_window",
    "wall_window_full",
    "wall_door",
    "roof_flat",
    "roof_gable_slope",
    "roof_gable_wall",
    "facade_slats",
    "facade_breeze",
    "facade_ribbed",
    "facade_board_batten",
)
