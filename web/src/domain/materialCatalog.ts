import type {
  FacadeMaterialId,
  FrameMaterialId,
  MaterialOption,
  MaterialPalette,
  PrimaryMaterialId,
  RoofMaterialId,
} from './types';

export const PRIMARY_MATERIALS: MaterialOption<PrimaryMaterialId>[] = [
  {
    id: 'clt_pine',
    label: 'CLT',
    subtitle: 'Pinus',
    color: '#c9a374',
    roughness: 0.68,
    metalness: 0.02,
    pattern: 'wood',
    bumpScale: 0.014,
    textureRepeat: 1.4,
  },
  {
    id: 'teak_tropical',
    label: 'Jati',
    subtitle: 'Tropis',
    color: '#956137',
    roughness: 0.62,
    metalness: 0.02,
    pattern: 'wood',
    bumpScale: 0.018,
    textureRepeat: 1.5,
  },
  {
    id: 'precast_concrete',
    label: 'Beton',
    subtitle: 'Precast',
    color: '#9ea3a8',
    roughness: 0.86,
    metalness: 0.04,
    pattern: 'concrete',
    bumpScale: 0.016,
    textureRepeat: 1.2,
  },
  {
    id: 'stucco_white',
    label: 'Putih',
    subtitle: 'Plester',
    color: '#ebe8e1',
    roughness: 0.88,
    metalness: 0.0,
    pattern: 'plaster',
    bumpScale: 0.008,
    textureRepeat: 1.8,
  },
  {
    id: 'wpc_walnut',
    label: 'WPC',
    subtitle: 'Walnut',
    color: '#5f4331',
    roughness: 0.58,
    metalness: 0.05,
    pattern: 'wood',
    bumpScale: 0.015,
    textureRepeat: 1.6,
  },
  {
    id: 'dark_steel',
    label: 'Baja',
    subtitle: 'Matte',
    color: '#313740',
    roughness: 0.42,
    metalness: 0.68,
    pattern: 'metal',
    bumpScale: 0.005,
    textureRepeat: 1.0,
  },
];

export const FACADE_MATERIALS: MaterialOption<FacadeMaterialId>[] = [
  {
    id: 'facade_teak',
    label: 'Ulin',
    subtitle: 'Natural',
    color: '#8e552c',
    roughness: 0.6,
    metalness: 0.02,
    pattern: 'wood',
    bumpScale: 0.018,
    textureRepeat: 1.5,
  },
  {
    id: 'facade_cedar',
    label: 'Cedar',
    subtitle: 'WPC',
    color: '#b66e3c',
    roughness: 0.56,
    metalness: 0.04,
    pattern: 'wood',
    bumpScale: 0.012,
    textureRepeat: 1.8,
  },
  {
    id: 'facade_terracotta',
    label: 'Terakota',
    subtitle: 'Roster',
    color: '#b85c3e',
    roughness: 0.84,
    metalness: 0.0,
    pattern: 'terracotta',
    bumpScale: 0.02,
    textureRepeat: 1.4,
  },
  {
    id: 'facade_concrete_white',
    label: 'Putih',
    subtitle: 'Beton',
    color: '#e0ddd6',
    roughness: 0.85,
    metalness: 0.02,
    pattern: 'concrete',
    bumpScale: 0.012,
    textureRepeat: 1.2,
  },
  {
    id: 'facade_zinc',
    label: 'Zinc',
    subtitle: 'Gelap',
    color: '#394048',
    roughness: 0.36,
    metalness: 0.78,
    pattern: 'metal',
    bumpScale: 0.005,
    textureRepeat: 1.1,
  },
];

export const ROOF_MATERIALS: MaterialOption<RoofMaterialId>[] = [
  {
    id: 'roof_charcoal',
    label: 'Charcoal',
    subtitle: 'Seam',
    color: '#2c3138',
    roughness: 0.42,
    metalness: 0.68,
    pattern: 'metal',
    bumpScale: 0.006,
    textureRepeat: 1.2,
  },
  {
    id: 'roof_terracotta',
    label: 'Terakota',
    subtitle: 'Tropis',
    color: '#a34e35',
    roughness: 0.78,
    metalness: 0.02,
    pattern: 'terracotta',
    bumpScale: 0.018,
    textureRepeat: 1.5,
  },
  {
    id: 'roof_zinc',
    label: 'Silver',
    subtitle: 'Zinc',
    color: '#8f98a3',
    roughness: 0.34,
    metalness: 0.82,
    pattern: 'metal',
    bumpScale: 0.004,
    textureRepeat: 1.2,
  },
  {
    id: 'roof_timber',
    label: 'Sirap',
    subtitle: 'Ulin',
    color: '#4a3a2f',
    roughness: 0.78,
    metalness: 0.0,
    pattern: 'wood',
    bumpScale: 0.02,
    textureRepeat: 2.0,
  },
];

export const FRAME_MATERIALS: MaterialOption<FrameMaterialId>[] = [
  {
    id: 'frame_charcoal',
    label: 'Charcoal',
    subtitle: 'Alu',
    color: '#22262d',
    roughness: 0.36,
    metalness: 0.74,
    pattern: 'metal',
    bumpScale: 0.003,
    textureRepeat: 1.0,
  },
  {
    id: 'frame_black',
    label: 'Hitam',
    subtitle: 'Matte',
    color: '#17191d',
    roughness: 0.52,
    metalness: 0.55,
    pattern: 'metal',
    bumpScale: 0.004,
    textureRepeat: 1.0,
  },
  {
    id: 'frame_silver',
    label: 'Silver',
    subtitle: 'Anodized',
    color: '#adb3bb',
    roughness: 0.28,
    metalness: 0.88,
    pattern: 'metal',
    bumpScale: 0.002,
    textureRepeat: 1.0,
  },
  {
    id: 'frame_wood',
    label: 'Kayu',
    subtitle: 'Glulam',
    color: '#6b472b',
    roughness: 0.65,
    metalness: 0.02,
    pattern: 'wood',
    bumpScale: 0.012,
    textureRepeat: 1.4,
  },
];

export const DEFAULT_MATERIALS: MaterialPalette = {
  primary: 'clt_pine',
  facade: 'facade_teak',
  roof: 'roof_charcoal',
  frame: 'frame_charcoal',
};

export function findPrimaryMaterial(id: PrimaryMaterialId): MaterialOption<PrimaryMaterialId> {
  return PRIMARY_MATERIALS.find((m) => m.id === id) ?? PRIMARY_MATERIALS[0];
}

export function findFacadeMaterial(id: FacadeMaterialId): MaterialOption<FacadeMaterialId> {
  return FACADE_MATERIALS.find((m) => m.id === id) ?? FACADE_MATERIALS[0];
}

export function findRoofMaterial(id: RoofMaterialId): MaterialOption<RoofMaterialId> {
  return ROOF_MATERIALS.find((m) => m.id === id) ?? ROOF_MATERIALS[0];
}

export function findFrameMaterial(id: FrameMaterialId): MaterialOption<FrameMaterialId> {
  return FRAME_MATERIALS.find((m) => m.id === id) ?? FRAME_MATERIALS[0];
}
