import { FLOOR_AREA_M2, GRID_SIZE, STORY_HEIGHT, WALL_AREA_M2 } from './gridMath';
import { MODULE_CATALOG, MODULE_MAP } from './moduleCatalog';
import type { ModuleId, PlacedModule } from './types';

export interface BomLineItem {
  moduleId: ModuleId;
  name: string;
  count: number;
  dimensionLabel: string;
}

export interface BomSummary {
  totalModules: number;
  floorCount: number;
  wallCount: number;
  facadeCount: number;
  roofCount: number;
  postCount: number;
  floorAreaM2: number;
  wallAreaM2: number;
  footprintWidthM: number;
  footprintDepthM: number;
  totalHeightM: number;
  items: BomLineItem[];
}

export function calculateBom(modules: PlacedModule[]): BomSummary {
  const counts = new Map<ModuleId, number>();
  let floorCount = 0;
  let wallCount = 0;
  let facadeCount = 0;
  let roofCount = 0;
  let postCount = 0;

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let maxTopY = 0;

  for (const m of modules) {
    counts.set(m.moduleId, (counts.get(m.moduleId) ?? 0) + 1);
    const def = MODULE_MAP[m.moduleId];
    if (def.isFloor) floorCount++;
    if (def.isWall) wallCount++;
    if (def.isFacade) facadeCount++;
    if (def.isRoof) roofCount++;
    if (m.moduleId === 'post') postCount++;

    // Real footprint bounds in meters derived strictly from placed module geometry
    if (m.slotKind === 'cell') {
      minX = Math.min(minX, m.gx * GRID_SIZE);
      maxX = Math.max(maxX, (m.gx + 1) * GRID_SIZE);
      minZ = Math.min(minZ, m.gz * GRID_SIZE);
      maxZ = Math.max(maxZ, (m.gz + 1) * GRID_SIZE);
    } else if (m.slotKind === 'corner') {
      minX = Math.min(minX, m.gx * GRID_SIZE - 0.07);
      maxX = Math.max(maxX, m.gx * GRID_SIZE + 0.07);
      minZ = Math.min(minZ, m.gz * GRID_SIZE - 0.07);
      maxZ = Math.max(maxZ, m.gz * GRID_SIZE + 0.07);
    } else {
      const axis = m.axis ?? 'h';
      if (axis === 'h') {
        minX = Math.min(minX, m.gx * GRID_SIZE);
        maxX = Math.max(maxX, (m.gx + 1) * GRID_SIZE);
        minZ = Math.min(minZ, m.gz * GRID_SIZE - 0.06);
        maxZ = Math.max(maxZ, m.gz * GRID_SIZE + 0.06);
      } else {
        minX = Math.min(minX, m.gx * GRID_SIZE - 0.06);
        maxX = Math.max(maxX, m.gx * GRID_SIZE + 0.06);
        minZ = Math.min(minZ, m.gz * GRID_SIZE);
        maxZ = Math.max(maxZ, (m.gz + 1) * GRID_SIZE);
      }
    }

    const baseY = m.level * STORY_HEIGHT;
    const height =
      m.moduleId === 'floor'
        ? 0.18
        : m.moduleId === 'roof_flat'
          ? 0.24
          : m.moduleId === 'roof_gable_slope'
            ? 0.74
            : m.moduleId === 'roof_gable_wall'
              ? 0.6
              : STORY_HEIGHT;
    maxTopY = Math.max(maxTopY, baseY + height);
  }

  const items: BomLineItem[] = [];
  for (const def of MODULE_CATALOG) {
    const count = counts.get(def.id) ?? 0;
    if (count > 0) {
      items.push({
        moduleId: def.id,
        name: def.name,
        count,
        dimensionLabel: def.dimensionLabel,
      });
    }
  }

  const hasBounds = Number.isFinite(minX);

  return {
    totalModules: modules.length,
    floorCount,
    wallCount,
    facadeCount,
    roofCount,
    postCount,
    floorAreaM2: floorCount * FLOOR_AREA_M2,
    wallAreaM2: wallCount * WALL_AREA_M2,
    footprintWidthM: hasBounds ? Math.max(0, maxX - minX) : 0,
    footprintDepthM: hasBounds ? Math.max(0, maxZ - minZ) : 0,
    totalHeightM: hasBounds ? maxTopY : 0,
    items,
  };
}
