import type { BuilderBlueprint, MaterialPalette, PlacedModule } from '../domain/types';

const STORAGE_KEY = 'moduhome_3d_blueprint_v1';

export function saveBlueprintToStorage(name: string, materials: MaterialPalette, modules: PlacedModule[]): void {
  try {
    const payload: BuilderBlueprint = {
      version: 1,
      name,
      materials,
      modules,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors in restricted browser contexts
  }
}

export function loadBlueprintFromStorage(): BuilderBlueprint | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BuilderBlueprint>;
    if (
      parsed.version !== 1 ||
      !Array.isArray(parsed.modules) ||
      !parsed.materials
    ) {
      return null;
    }
    return parsed as BuilderBlueprint;
  } catch {
    return null;
  }
}

export function downloadBlueprintJson(name: string, materials: MaterialPalette, modules: PlacedModule[]): void {
  const payload: BuilderBlueprint = {
    version: 1,
    name,
    materials,
    modules,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `moduhome-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function readBlueprintFile(file: File): Promise<BuilderBlueprint> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<BuilderBlueprint>;
  if (parsed.version !== 1 || !Array.isArray(parsed.modules) || !parsed.materials) {
    throw new Error('Format file JSON blueprint tidak valid.');
  }
  return parsed as BuilderBlueprint;
}
