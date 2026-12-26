import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Group } from 'three';
import { MODULE_CATALOG } from '../domain/moduleCatalog';
import type { ModuleId } from '../domain/types';

export type ModelCache = Record<ModuleId, Group>;

export async function loadAllModuleModels(
  onProgress?: (loaded: number, total: number) => void
): Promise<ModelCache> {
  const loader = new GLTFLoader();
  const total = MODULE_CATALOG.length;
  let loaded = 0;

  const entries = await Promise.all(
    MODULE_CATALOG.map(async (def) => {
      const gltf = await loader.loadAsync(def.modelUrl);
      const group = gltf.scene;
      group.name = `template_${def.id}`;
      group.traverse((obj) => {
        if ('isMesh' in obj && obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      loaded += 1;
      onProgress?.(loaded, total);
      return [def.id, group] as const;
    })
  );

  return Object.fromEntries(entries) as ModelCache;
}
