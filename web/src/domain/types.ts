export type ModuleCategory = 'structure' | 'wall' | 'roof' | 'facade';

export type SlotKind = 'cell' | 'corner' | 'edge' | 'facade';

export type EdgeAxis = 'h' | 'v';

export type RotationStep = 0 | 1 | 2 | 3;

export type LevelIndex = 0 | 1 | 2;

export type ToolMode = 'place' | 'delete' | 'paint';

export type ModuleId =
  | 'post'
  | 'floor'
  | 'ceiling'
  | 'wall_solid'
  | 'wall_window'
  | 'wall_window_full'
  | 'wall_door'
  | 'roof_flat'
  | 'roof_gable_slope'
  | 'roof_gable_wall'
  | 'facade_slats'
  | 'facade_breeze'
  | 'facade_ribbed'
  | 'facade_board_batten';

export type MaterialSlotName =
  | 'mat_primary'
  | 'mat_interior'
  | 'mat_frame'
  | 'mat_facade'
  | 'mat_roof'
  | 'mat_glass'
  | 'mat_accent';

export type PrimaryMaterialId =
  | 'clt_pine'
  | 'teak_tropical'
  | 'precast_concrete'
  | 'stucco_white'
  | 'wpc_walnut'
  | 'dark_steel';

export type FacadeMaterialId =
  | 'facade_teak'
  | 'facade_cedar'
  | 'facade_terracotta'
  | 'facade_concrete_white'
  | 'facade_zinc';

export type RoofMaterialId =
  | 'roof_charcoal'
  | 'roof_terracotta'
  | 'roof_zinc'
  | 'roof_timber';

export type FrameMaterialId =
  | 'frame_charcoal'
  | 'frame_black'
  | 'frame_silver'
  | 'frame_wood';

export interface MaterialPalette {
  primary: PrimaryMaterialId;
  facade: FacadeMaterialId;
  roof: RoofMaterialId;
  frame: FrameMaterialId;
}

export type MaterialChannel = keyof MaterialPalette;

export type TexturePattern = 'wood' | 'concrete' | 'plaster' | 'metal' | 'terracotta';

export interface MaterialOption<TId extends string = string> {
  id: TId;
  label: string;
  subtitle: string;
  color: string;
  roughness: number;
  metalness: number;
  pattern: TexturePattern;
  bumpScale: number;
  textureRepeat: number;
}

export interface ModuleDefinition {
  id: ModuleId;
  name: string;
  shortName: string;
  category: ModuleCategory;
  slotKind: SlotKind;
  dimensionLabel: string;
  description: string;
  modelUrl: string;
  thumbUrl: string;
  areaM2?: number;
  isWall?: boolean;
  isFloor?: boolean;
  isFacade?: boolean;
  isRoof?: boolean;
  autoPosts?: boolean;
}

export interface GridSlot {
  slotKind: SlotKind;
  level: LevelIndex;
  gx: number;
  gz: number;
  axis?: EdgeAxis;
  rotation: RotationStep;
}

export interface PlacedModule extends GridSlot {
  key: string;
  moduleId: ModuleId;
  materialOverride?: Partial<MaterialPalette>;
}

export interface BuilderBlueprint {
  version: 1;
  name: string;
  materials: MaterialPalette;
  modules: PlacedModule[];
}

export type PresetId = 'studio_tropis' | 'paviliun_l' | 'rumah_2_lantai' | 'kosong';
