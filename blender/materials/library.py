"""Semantic Principled BSDF material library for the modular house kit."""

from __future__ import annotations

import bpy

from config.dimensions import (
    MAT_ACCENT,
    MAT_FACADE,
    MAT_FRAME,
    MAT_GLASS,
    MAT_INTERIOR,
    MAT_PRIMARY,
    MAT_ROOF,
)


def _set_input(bsdf: bpy.types.ShaderNode, name: str, value: object) -> None:
    """Safely assign a Principled BSDF input across Blender 4.x and 5.x."""
    if name in bsdf.inputs:
        bsdf.inputs[name].default_value = value


def _create_principled_material(
    name: str,
    base_color: tuple[float, float, float, float],
    roughness: float = 0.65,
    metallic: float = 0.0,
    transmission: float = 0.0,
    ior: float = 1.45,
    alpha: float = 1.0,
    emission_color: tuple[float, float, float, float] | None = None,
    emission_strength: float = 0.0,
) -> bpy.types.Material:
    existing = bpy.data.materials.get(name)
    if existing is not None:
        return existing

    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = nt.nodes.new(type="ShaderNodeBsdfPrincipled")

    _set_input(bsdf, "Base Color", base_color)
    _set_input(bsdf, "Roughness", roughness)
    _set_input(bsdf, "Metallic", metallic)
    _set_input(bsdf, "IOR", ior)
    _set_input(bsdf, "Alpha", alpha)

    if transmission > 0.0:
        _set_input(bsdf, "Transmission Weight", transmission)
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "OPAQUE"

    if emission_color is not None and emission_strength > 0.0:
        _set_input(bsdf, "Emission Color", emission_color)
        _set_input(bsdf, "Emission Strength", emission_strength)

    return mat


def create_material_library() -> dict[str, bpy.types.Material]:
    """Create and return the 7 semantic materials used by every GLB module."""
    return {
        # Warm CLT pine wood default
        MAT_PRIMARY: _create_principled_material(
            MAT_PRIMARY,
            base_color=(0.74, 0.56, 0.36, 1.0),
            roughness=0.68,
            metallic=0.0,
        ),
        # Soft warm architectural interior plaster
        MAT_INTERIOR: _create_principled_material(
            MAT_INTERIOR,
            base_color=(0.90, 0.88, 0.84, 1.0),
            roughness=0.82,
            metallic=0.0,
        ),
        # Anodized charcoal aluminum / steel connectors
        MAT_FRAME: _create_principled_material(
            MAT_FRAME,
            base_color=(0.14, 0.15, 0.17, 1.0),
            roughness=0.38,
            metallic=0.72,
        ),
        # Tropical teak / ulin cladding default
        MAT_FACADE: _create_principled_material(
            MAT_FACADE,
            base_color=(0.48, 0.28, 0.14, 1.0),
            roughness=0.62,
            metallic=0.0,
        ),
        # Standing seam charcoal roof
        MAT_ROOF: _create_principled_material(
            MAT_ROOF,
            base_color=(0.18, 0.20, 0.23, 1.0),
            roughness=0.44,
            metallic=0.62,
        ),
        # Architectural low-iron glazing
        MAT_GLASS: _create_principled_material(
            MAT_GLASS,
            base_color=(0.68, 0.84, 0.90, 1.0),
            roughness=0.06,
            metallic=0.05,
            transmission=0.82,
            ior=1.52,
            alpha=0.36,
        ),
        # Brushed brass / warm bronze hardware & LED accent
        MAT_ACCENT: _create_principled_material(
            MAT_ACCENT,
            base_color=(0.78, 0.64, 0.42, 1.0),
            roughness=0.28,
            metallic=0.85,
        ),
    }
