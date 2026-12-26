import { getModuleSlotKey } from './gridMath';
import { MODULE_MAP } from './moduleCatalog';
import type {
  EdgeAxis,
  LevelIndex,
  MaterialPalette,
  ModuleId,
  PlacedModule,
  PresetId,
  RotationStep,
} from './types';

export interface HousePreset {
  id: PresetId;
  label: string;
  description: string;
  materials: MaterialPalette;
  modules: PlacedModule[];
}

class BlueprintBuilder {
  private readonly map = new Map<string, PlacedModule>();

  add(
    moduleId: ModuleId,
    level: LevelIndex,
    gx: number,
    gz: number,
    rotation: RotationStep = 0,
    axis?: EdgeAxis
  ): this {
    const def = MODULE_MAP[moduleId];
    const slot = {
      slotKind: def.slotKind,
      level,
      gx,
      gz,
      axis,
      rotation,
    };
    const key = getModuleSlotKey(moduleId, slot);
    this.map.set(key, { ...slot, key, moduleId });
    return this;
  }

  addWallWithPosts(
    moduleId: ModuleId,
    level: LevelIndex,
    gx: number,
    gz: number,
    axis: EdgeAxis,
    rotation: RotationStep
  ): this {
    this.add(moduleId, level, gx, gz, rotation, axis);
    this.add('post', level, gx, gz, 0);
    if (axis === 'h') {
      this.add('post', level, gx + 1, gz, 0);
    } else {
      this.add('post', level, gx, gz + 1, 0);
    }
    return this;
  }

  addRectFloor(level: LevelIndex, x0: number, z0: number, x1: number, z1: number, withCeiling = true): this {
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        this.add('floor', level, x, z, 0);
        if (withCeiling) {
          this.add('ceiling', level, x, z, 0);
        }
      }
    }
    return this;
  }

  build(): PlacedModule[] {
    return Array.from(this.map.values());
  }
}

/**
 * Starter 1: Studio Tropis (4 x 2 enclosed + 4 x 1 veranda deck, symmetric gable roof)
 * Real footprint: 4.8 m x 3.6 m, 17.28 m² deck/floor area.
 */
function buildStudioTropis(): PlacedModule[] {
  const b = new BlueprintBuilder();
  const ox = -2;
  const oz = -1;

  // Enclosed cabin floor + ceiling (4x2 cells)
  b.addRectFloor(0, ox, oz, ox + 3, oz + 1, true);
  // Front covered veranda deck (4x1 cells)
  for (let x = ox; x <= ox + 3; x++) {
    b.add('floor', 0, x, oz + 2, 0);
    b.add('roof_flat', 1, x, oz + 2, 0);
  }
  // Veranda front posts
  for (let x = ox; x <= ox + 4; x += 2) {
    b.add('post', 0, x, oz + 3, 0);
  }
  b.add('post', 0, ox + 4, oz + 3, 0);

  // North back wall (gz = oz, facing -Z / rot=2)
  b.addWallWithPosts('wall_solid', 0, ox, oz, 'h', 2);
  b.addWallWithPosts('wall_window', 0, ox + 1, oz, 'h', 2);
  b.addWallWithPosts('wall_window', 0, ox + 2, oz, 'h', 2);
  b.addWallWithPosts('wall_solid', 0, ox + 3, oz, 'h', 2);

  // South front wall facing veranda (+Z / rot=0)
  b.addWallWithPosts('wall_solid', 0, ox, oz + 2, 'h', 0);
  b.addWallWithPosts('wall_door', 0, ox + 1, oz + 2, 'h', 0);
  b.addWallWithPosts('wall_window_full', 0, ox + 2, oz + 2, 'h', 0);
  b.addWallWithPosts('wall_solid', 0, ox + 3, oz + 2, 'h', 0);

  // West wall (-X / rot=3)
  b.addWallWithPosts('wall_solid', 0, ox, oz, 'v', 3);
  b.addWallWithPosts('wall_window', 0, ox, oz + 1, 'v', 3);

  // East wall (+X / rot=1)
  b.addWallWithPosts('wall_solid', 0, ox + 4, oz, 'v', 1);
  b.addWallWithPosts('wall_solid', 0, ox + 4, oz + 1, 'v', 1);

  // Facade slats on front & side solid panels
  b.add('facade_slats', 0, ox, oz + 2, 0, 'h');
  b.add('facade_slats', 0, ox + 3, oz + 2, 0, 'h');
  b.add('facade_board_batten', 0, ox + 4, oz, 1, 'v');
  b.add('facade_board_batten', 0, ox + 4, oz + 1, 1, 'v');
  b.add('facade_slats', 0, ox, oz, 3, 'v');

  // Watertight symmetric gable roof at level 1
  for (let x = ox; x <= ox + 3; x++) {
    b.add('roof_gable_slope', 1, x, oz, 2); // North slope rises toward South ridge
    b.add('roof_gable_slope', 1, x, oz + 1, 0); // South slope rises toward North ridge
  }
  // Gable triangular walls closing West & East roof peaks
  b.add('roof_gable_wall', 1, ox, oz, 3, 'v');
  b.add('roof_gable_wall', 1, ox, oz + 1, 1, 'v');
  b.add('roof_gable_wall', 1, ox + 4, oz, 3, 'v');
  b.add('roof_gable_wall', 1, ox + 4, oz + 1, 1, 'v');

  return b.build();
}

/**
 * Starter 2: Paviliun L Modern (L-shape concrete + tropical roster breeze blocks + flat parapet roof)
 */
function buildPaviliunL(): PlacedModule[] {
  const b = new BlueprintBuilder();
  const cells: Array<[number, number]> = [
    // Main living wing (4 x 2)
    [-2, -2], [-1, -2], [0, -2], [1, -2],
    [-2, -1], [-1, -1], [0, -1], [1, -1],
    // Side bedroom wing extending South (2 x 2)
    [-2, 0], [-1, 0],
    [-2, 1], [-1, 1],
  ];

  const cellSet = new Set(cells.map(([x, z]) => `${x}:${z}`));

  for (const [x, z] of cells) {
    b.add('floor', 0, x, z, 0);
    b.add('ceiling', 0, x, z, 0);
    b.add('roof_flat', 1, x, z, 0);

    // North perimeter
    if (!cellSet.has(`${x}:${z - 1}`)) {
      const wall: ModuleId = x === 0 ? 'wall_window' : 'wall_solid';
      b.addWallWithPosts(wall, 0, x, z, 'h', 2);
      if (wall === 'wall_solid' && x === -2) {
        b.add('facade_ribbed', 0, x, z, 2, 'h');
      }
    }
    // South perimeter
    if (!cellSet.has(`${x}:${z + 1}`)) {
      let wall: ModuleId = 'wall_solid';
      if (x === 0 && z === -1) wall = 'wall_door';
      else if (x === 1 && z === -1) wall = 'wall_window_full';
      else if (x === -1 && z === 1) wall = 'wall_window';
      b.addWallWithPosts(wall, 0, x, z + 1, 'h', 0);
      if (wall === 'wall_solid') {
        b.add('facade_breeze', 0, x, z + 1, 0, 'h');
      }
    }
    // West perimeter
    if (!cellSet.has(`${x - 1}:${z}`)) {
      const wall: ModuleId = z === 0 ? 'wall_window' : 'wall_solid';
      b.addWallWithPosts(wall, 0, x, z, 'v', 3);
      if (wall === 'wall_solid') {
        b.add('facade_breeze', 0, x, z, 3, 'v');
      }
    }
    // East perimeter
    if (!cellSet.has(`${x + 1}:${z}`)) {
      let wall: ModuleId = 'wall_solid';
      if (x === -1 && z === 0) wall = 'wall_window_full';
      if (x === 1 && z === -1) wall = 'wall_window_full';
      b.addWallWithPosts(wall, 0, x + 1, z, 'v', 1);
      if (wall === 'wall_solid' && z === 1) {
        b.add('facade_slats', 0, x + 1, z, 1, 'v');
      }
    }
  }

  // Open patio corner deck nestled in the L cutout
  for (const [x, z] of [[0, 0], [1, 0], [0, 1], [1, 1]] as Array<[number, number]>) {
    b.add('floor', 0, x, z, 0);
  }

  return b.build();
}

/**
 * Starter 3: Rumah 2 Lantai (modern cantilevered modular 2-story home)
 */
function buildRumah2Lantai(): PlacedModule[] {
  const b = new BlueprintBuilder();

  // Level 0: 4 x 2 core (x=-2..1, z=-1..0)
  b.addRectFloor(0, -2, -1, 1, 0, true);
  // Front entry terrace
  for (let x = -2; x <= 1; x++) {
    b.add('floor', 0, x, 1, 0);
  }

  // Ground floor walls
  b.addWallWithPosts('wall_solid', 0, -2, -1, 'h', 2);
  b.addWallWithPosts('wall_window', 0, -1, -1, 'h', 2);
  b.addWallWithPosts('wall_window', 0, 0, -1, 'h', 2);
  b.addWallWithPosts('wall_solid', 0, 1, -1, 'h', 2);

  b.addWallWithPosts('wall_solid', 0, -2, 1, 'h', 0);
  b.addWallWithPosts('wall_door', 0, -1, 1, 'h', 0);
  b.addWallWithPosts('wall_window_full', 0, 0, 1, 'h', 0);
  b.addWallWithPosts('wall_window_full', 0, 1, 1, 'h', 0);

  b.addWallWithPosts('wall_solid', 0, -2, -1, 'v', 3);
  b.addWallWithPosts('wall_window', 0, -2, 0, 'v', 3);
  b.addWallWithPosts('wall_solid', 0, 2, -1, 'v', 1);
  b.addWallWithPosts('wall_solid', 0, 2, 0, 'v', 1);

  b.add('facade_breeze', 0, -2, 1, 0, 'h');
  b.add('facade_ribbed', 0, 2, -1, 1, 'v');
  b.add('facade_ribbed', 0, 2, 0, 1, 'v');

  // Level 1: 4 x 2 upper volume (shifted forward z=0..1 to form carport/veranda canopy!)
  // Rear bay gets flat roof terrace
  b.addRectFloor(1, -2, -1, 1, 0, true);
  for (let x = -2; x <= 1; x++) {
    b.add('floor', 1, x, 1, 0);
    b.add('ceiling', 1, x, 1, 0);
    b.add('roof_flat', 2, x, -1, 0);
    b.add('roof_flat', 2, x, 0, 0);
    b.add('roof_flat', 2, x, 1, 0);
  }
  // Support posts under upper cantilever at front corners
  b.add('post', 0, -2, 2, 0);
  b.add('post', 0, 2, 2, 0);

  // Upper floor North wall
  b.addWallWithPosts('wall_solid', 1, -2, -1, 'h', 2);
  b.addWallWithPosts('wall_window', 1, -1, -1, 'h', 2);
  b.addWallWithPosts('wall_solid', 1, 0, -1, 'h', 2);
  b.addWallWithPosts('wall_window', 1, 1, -1, 'h', 2);

  // Upper floor South wall (mix of panoramic glass + timber slats)
  b.addWallWithPosts('wall_solid', 1, -2, 2, 'h', 0);
  b.addWallWithPosts('wall_window', 1, -1, 2, 'h', 0);
  b.addWallWithPosts('wall_window_full', 1, 0, 2, 'h', 0);
  b.addWallWithPosts('wall_solid', 1, 1, 2, 'h', 0);

  // Upper West & East walls
  b.addWallWithPosts('wall_solid', 1, -2, -1, 'v', 3);
  b.addWallWithPosts('wall_solid', 1, -2, 0, 'v', 3);
  b.addWallWithPosts('wall_window', 1, -2, 1, 'v', 3);
  b.addWallWithPosts('wall_solid', 1, 2, -1, 'v', 1);
  b.addWallWithPosts('wall_solid', 1, 2, 0, 'v', 1);
  b.addWallWithPosts('wall_solid', 1, 2, 1, 'v', 1);

  // Upper floor signature vertical wood slats
  b.add('facade_slats', 1, -2, 2, 0, 'h');
  b.add('facade_slats', 1, 1, 2, 0, 'h');
  b.add('facade_slats', 1, 2, 0, 1, 'v');
  b.add('facade_slats', 1, 2, 1, 1, 'v');
  b.add('facade_board_batten', 1, -2, -1, 3, 'v');
  b.add('facade_board_batten', 1, -2, 0, 3, 'v');

  return b.build();
}

export const HOUSE_PRESETS: HousePreset[] = [
  {
    id: 'studio_tropis',
    label: 'Studio Tropis',
    description: 'Rumah kayu modular 1 lantai dengan atap pelana & teras depan.',
    materials: {
      primary: 'clt_pine',
      facade: 'facade_teak',
      roof: 'roof_charcoal',
      frame: 'frame_charcoal',
    },
    modules: buildStudioTropis(),
  },
  {
    id: 'paviliun_l',
    label: 'Paviliun L Modern',
    description: 'Denah huruf L beton ekspos dengan roster terakota & atap datar.',
    materials: {
      primary: 'precast_concrete',
      facade: 'facade_terracotta',
      roof: 'roof_charcoal',
      frame: 'frame_black',
    },
    modules: buildPaviliunL(),
  },
  {
    id: 'rumah_2_lantai',
    label: 'Rumah 2 Lantai',
    description: 'Konsep tumpuk vertikal dengan kantilever depan & kombinasi fasad.',
    materials: {
      primary: 'stucco_white',
      facade: 'facade_cedar',
      roof: 'roof_zinc',
      frame: 'frame_charcoal',
    },
    modules: buildRumah2Lantai(),
  },
  {
    id: 'kosong',
    label: 'Mulai Kosong',
    description: 'Lahan grid kosong untuk merakit dari nol.',
    materials: {
      primary: 'clt_pine',
      facade: 'facade_teak',
      roof: 'roof_charcoal',
      frame: 'frame_charcoal',
    },
    modules: [],
  },
];

export function getPresetById(id: PresetId): HousePreset {
  return HOUSE_PRESETS.find((p) => p.id === id) ?? HOUSE_PRESETS[0];
}
