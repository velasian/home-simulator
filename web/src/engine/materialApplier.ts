import * as THREE from 'three';
import {
  findFacadeMaterial,
  findFrameMaterial,
  findPrimaryMaterial,
  findRoofMaterial,
} from '../domain/materialCatalog';
import { getPatternTextures } from './textureGenerator';
import type { MaterialOption, MaterialPalette, MaterialSlotName } from '../domain/types';

const materialCache = new Map<string, THREE.Material>();

function buildStandardMaterial(opt: MaterialOption): THREE.MeshStandardMaterial {
  const key = `std:${opt.id}`;
  const cached = materialCache.get(key);
  if (cached) return cached as THREE.MeshStandardMaterial;

  const textures = getPatternTextures(opt.pattern, opt.color, opt.textureRepeat);
  const mat = new THREE.MeshStandardMaterial({
    name: opt.id,
    map: textures.map,
    bumpMap: textures.bumpMap,
    bumpScale: opt.bumpScale,
    roughness: opt.roughness,
    metalness: opt.metalness,
    side: THREE.DoubleSide,
  });
  materialCache.set(key, mat);
  return mat;
}

function getFixedMaterial(slot: 'mat_interior' | 'mat_glass' | 'mat_accent'): THREE.Material {
  const cached = materialCache.get(slot);
  if (cached) return cached;

  let mat: THREE.Material;
  if (slot === 'mat_interior') {
    const tex = getPatternTextures('plaster', '#efece5', 1.6);
    mat = new THREE.MeshStandardMaterial({
      name: slot,
      map: tex.map,
      bumpMap: tex.bumpMap,
      bumpScale: 0.005,
      roughness: 0.86,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
  } else if (slot === 'mat_glass') {
    mat = new THREE.MeshPhysicalMaterial({
      name: slot,
      color: new THREE.Color('#a6d0e0'),
      roughness: 0.06,
      metalness: 0.05,
      transparent: true,
      opacity: 0.36,
      reflectivity: 0.9,
      envMapIntensity: 1.2,
      depthWrite: false,
    });
  } else {
    mat = new THREE.MeshStandardMaterial({
      name: slot,
      color: new THREE.Color('#cfb07c'),
      roughness: 0.28,
      metalness: 0.82,
    });
  }

  materialCache.set(slot, mat);
  return mat;
}

function resolveMaterialForSlot(
  slotName: string,
  palette: MaterialPalette
): THREE.Material | null {
  const normalized = slotName.toLowerCase().split('.')[0] as MaterialSlotName;
  switch (normalized) {
    case 'mat_primary':
      return buildStandardMaterial(findPrimaryMaterial(palette.primary));
    case 'mat_facade':
      return buildStandardMaterial(findFacadeMaterial(palette.facade));
    case 'mat_roof':
      return buildStandardMaterial(findRoofMaterial(palette.roof));
    case 'mat_frame':
      return buildStandardMaterial(findFrameMaterial(palette.frame));
    case 'mat_interior':
      return getFixedMaterial('mat_interior');
    case 'mat_glass':
      return getFixedMaterial('mat_glass');
    case 'mat_accent':
      return getFixedMaterial('mat_accent');
    default:
      return null;
  }
}

/**
 * Bind semantic PBR materials to all meshes inside a cloned Blender GLB module.
 * Stores original semantic slot names on `userData.semanticMaterials` so repeat
 * palette swaps always resolve back to `mat_primary`, `mat_facade`, etc.
 */
export function applyMaterialPalette(
  root: THREE.Object3D,
  globalPalette: MaterialPalette,
  override?: Partial<MaterialPalette>
): void {
  const palette: MaterialPalette = override
    ? { ...globalPalette, ...override }
    : globalPalette;

  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const srcMat = child.material;

    if (Array.isArray(srcMat)) {
      let slotNames = child.userData.semanticMaterials as string[] | undefined;
      if (!slotNames) {
        slotNames = srcMat.map((m) => m.name);
        child.userData.semanticMaterials = slotNames;
      }
      child.material = srcMat.map((m, idx) => resolveMaterialForSlot(slotNames![idx] ?? m.name, palette) ?? m);
    } else if (srcMat) {
      let slotName = child.userData.semanticMaterial as string | undefined;
      if (!slotName) {
        slotName = srcMat.name;
        child.userData.semanticMaterial = slotName;
      }
      const resolvedName = slotName ?? '';
      const next = resolveMaterialForSlot(resolvedName, palette);
      if (next) {
        child.material = next;
      }
      // Disable shadow casting on transparent glass panes so sunlight fills rooms naturally
      const isGlass = resolvedName.toLowerCase().startsWith('mat_glass');
      child.castShadow = !isGlass;
      child.receiveShadow = !isGlass;
    }
  });
}

export function createGhostMaterial(colorHex: string, opacity = 0.48): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity,
    roughness: 0.4,
    metalness: 0.1,
    depthWrite: false,
  });
}
