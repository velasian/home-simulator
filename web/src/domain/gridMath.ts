import type {
  EdgeAxis,
  GridSlot,
  LevelIndex,
  PlacedModule,
  RotationStep,
  SlotKind,
} from './types';

export const GRID_SIZE = 1.2;
export const STORY_HEIGHT = 3.0;
export const FLOOR_AREA_M2 = GRID_SIZE * GRID_SIZE; // 1.44 m² per cell
export const WALL_AREA_M2 = GRID_SIZE * 2.64; // 3.168 m² per wall panel
export const GRID_MIN = -6;
export const GRID_MAX = 6;

export interface WorldTransform {
  x: number;
  y: number;
  z: number;
  rotY: number;
}

/** Deterministic unique key for a grid slot. Two roofs can sit on the same edge/cell. */
export function getSlotKey(slot: Pick<GridSlot, 'slotKind' | 'level' | 'gx' | 'gz' | 'axis' | 'rotation'>): string {
  switch (slot.slotKind) {
    case 'cell':
      return `cell:${slot.level}:${slot.gx}:${slot.gz}`;
    case 'corner':
      return `corner:${slot.level}:${slot.gx}:${slot.gz}`;
    case 'edge':
      return `edge:${slot.level}:${slot.axis ?? 'h'}:${slot.gx}:${slot.gz}`;
    case 'facade':
      return `facade:${slot.level}:${slot.axis ?? 'h'}:${slot.gx}:${slot.gz}:${slot.rotation}`;
  }
}

/** Allow floor and ceiling to coexist on the same cell/level by namespacing slot key. */
export function getModuleSlotKey(
  moduleId: string,
  slot: Pick<GridSlot, 'slotKind' | 'level' | 'gx' | 'gz' | 'axis' | 'rotation'>
): string {
  if (moduleId === 'ceiling') {
    return `ceiling:${slot.level}:${slot.gx}:${slot.gz}`;
  }
  if (moduleId === 'roof_flat' || moduleId === 'roof_gable_slope') {
    return `roofcell:${slot.level}:${slot.gx}:${slot.gz}`;
  }
  if (moduleId === 'roof_gable_wall') {
    return `gable:${slot.level}:${slot.axis ?? 'h'}:${slot.gx}:${slot.gz}`;
  }
  return getSlotKey(slot);
}

/** Compute exact Three.js world transform matching the Blender Z-up -> glTF Y-up contract. */
export function slotToWorldTransform(slot: GridSlot): WorldTransform {
  const y = slot.level * STORY_HEIGHT;
  const rotY = slot.rotation * (Math.PI * 0.5);

  if (slot.slotKind === 'cell') {
    return {
      x: (slot.gx + 0.5) * GRID_SIZE,
      y,
      z: (slot.gz + 0.5) * GRID_SIZE,
      rotY,
    };
  }

  if (slot.slotKind === 'corner') {
    return {
      x: slot.gx * GRID_SIZE,
      y,
      z: slot.gz * GRID_SIZE,
      rotY: 0,
    };
  }

  const axis: EdgeAxis = slot.axis ?? 'h';
  if (axis === 'h') {
    return {
      x: (slot.gx + 0.5) * GRID_SIZE,
      y,
      z: slot.gz * GRID_SIZE,
      rotY,
    };
  }

  return {
    x: slot.gx * GRID_SIZE,
    y,
    z: (slot.gz + 0.5) * GRID_SIZE,
    rotY,
  };
}

/** Snap a 3D hit point on the active floor plane to the closest valid grid slot. */
export function rayHitToSlot(
  worldX: number,
  worldZ: number,
  slotKind: SlotKind,
  level: LevelIndex,
  rotation: RotationStep
): GridSlot {
  if (slotKind === 'corner') {
    const gx = clamp(Math.round(worldX / GRID_SIZE), GRID_MIN, GRID_MAX);
    const gz = clamp(Math.round(worldZ / GRID_SIZE), GRID_MIN, GRID_MAX);
    return { slotKind, level, gx, gz, rotation: 0 };
  }

  if (slotKind === 'cell') {
    const gx = clamp(Math.floor(worldX / GRID_SIZE), GRID_MIN, GRID_MAX - 1);
    const gz = clamp(Math.floor(worldZ / GRID_SIZE), GRID_MIN, GRID_MAX - 1);
    return { slotKind, level, gx, gz, rotation };
  }

  // Edge or Facade: pick whichever grid line (horizontal Z-const or vertical X-const) is closest
  const fx = worldX / GRID_SIZE;
  const fz = worldZ / GRID_SIZE;
  const distToH = Math.abs(fz - Math.round(fz));
  const distToV = Math.abs(fx - Math.round(fx));

  if (distToH <= distToV) {
    const gx = clamp(Math.floor(fx), GRID_MIN, GRID_MAX - 1);
    const gz = clamp(Math.round(fz), GRID_MIN, GRID_MAX);
    // Horizontal walls run along X; exterior faces either South (+Z, rot=0) or North (-Z, rot=2)
    const snappedRot: RotationStep = rotation === 2 || rotation === 3 ? 2 : 0;
    return { slotKind, level, gx, gz, axis: 'h', rotation: snappedRot };
  }

  const gx = clamp(Math.round(fx), GRID_MIN, GRID_MAX);
  const gz = clamp(Math.floor(fz), GRID_MIN, GRID_MAX - 1);
  // Vertical walls run along Z; exterior faces either East (+X, rot=1) or West (-X, rot=3)
  const snappedRot: RotationStep = rotation === 2 || rotation === 3 ? 3 : 1;
  return { slotKind, level, gx, gz, axis: 'v', rotation: snappedRot };
}

/** Return the two corner post coordinates at both ends of an edge slot. */
export function getEdgeEndpointCorners(slot: Pick<GridSlot, 'level' | 'gx' | 'gz' | 'axis'>): Array<{ gx: number; gz: number }> {
  if ((slot.axis ?? 'h') === 'h') {
    return [
      { gx: slot.gx, gz: slot.gz },
      { gx: slot.gx + 1, gz: slot.gz },
    ];
  }
  return [
    { gx: slot.gx, gz: slot.gz },
    { gx: slot.gx, gz: slot.gz + 1 },
  ];
}

/**
 * Find exterior solid wall edges so users can apply a facade style across the
 * entire building exterior in one click.
 */
export function findExteriorSolidWalls(modules: PlacedModule[]): Array<{
  level: LevelIndex;
  gx: number;
  gz: number;
  axis: EdgeAxis;
  rotation: RotationStep;
}> {
  const floorCells = new Set<string>();
  for (const m of modules) {
    if (m.moduleId === 'floor') {
      floorCells.add(`${m.level}:${m.gx}:${m.gz}`);
    }
  }

  const targets: Array<{
    level: LevelIndex;
    gx: number;
    gz: number;
    axis: EdgeAxis;
    rotation: RotationStep;
  }> = [];

  for (const m of modules) {
    if (m.moduleId !== 'wall_solid') continue;
    const axis: EdgeAxis = m.axis ?? 'h';

    if (axis === 'h') {
      const hasNorth = floorCells.has(`${m.level}:${m.gx}:${m.gz - 1}`);
      const hasSouth = floorCells.has(`${m.level}:${m.gx}:${m.gz}`);
      if (hasNorth && !hasSouth) {
        targets.push({ level: m.level, gx: m.gx, gz: m.gz, axis, rotation: 0 });
      } else if (hasSouth && !hasNorth) {
        targets.push({ level: m.level, gx: m.gx, gz: m.gz, axis, rotation: 2 });
      } else {
        targets.push({ level: m.level, gx: m.gx, gz: m.gz, axis, rotation: m.rotation });
      }
    } else {
      const hasWest = floorCells.has(`${m.level}:${m.gx - 1}:${m.gz}`);
      const hasEast = floorCells.has(`${m.level}:${m.gx}:${m.gz}`);
      if (hasWest && !hasEast) {
        targets.push({ level: m.level, gx: m.gx, gz: m.gz, axis, rotation: 1 });
      } else if (hasEast && !hasWest) {
        targets.push({ level: m.level, gx: m.gx, gz: m.gz, axis, rotation: 3 });
      } else {
        targets.push({ level: m.level, gx: m.gx, gz: m.gz, axis, rotation: m.rotation });
      }
    }
  }

  return targets;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
