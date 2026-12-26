import * as THREE from 'three';
import { rayHitToSlot, slotToWorldTransform, STORY_HEIGHT } from '../domain/gridMath';
import { MODULE_MAP } from '../domain/moduleCatalog';
import { applyMaterialPalette } from './materialApplier';
import { loadAllModuleModels, type ModelCache } from './modelLoader';
import { PlacementPreview } from './placementPreview';
import { createStudioScene, setGridLevel, type StudioSceneContext } from './sceneSetup';
import type {
  GridSlot,
  LevelIndex,
  MaterialPalette,
  ModuleId,
  PlacedModule,
  RotationStep,
  ToolMode,
} from '../domain/types';

export interface ViewportSnapshot {
  modules: PlacedModule[];
  materials: MaterialPalette;
  tool: ToolMode;
  activeModuleId: ModuleId;
  activeLevel: LevelIndex;
  rotation: RotationStep;
  sliceUpperLevels: boolean;
}

export interface ViewportCallbacks {
  onPlace: (slot: GridSlot) => void;
  onDelete: (key: string) => void;
  onPaint: (key: string) => void;
  onLoadProgress: (loaded: number, total: number) => void;
  onReady: () => void;
  onError: (message: string) => void;
}

interface MountedEntry {
  data: PlacedModule;
  object: THREE.Group;
  materialSig: string;
}

export class BuilderViewport {
  private readonly studio: StudioSceneContext;
  private readonly modulesRoot = new THREE.Group();
  private readonly preview: PlacementPreview;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly mounted = new Map<string, MountedEntry>();

  private models: ModelCache | null = null;
  private snapshot: ViewportSnapshot;
  private rafId = 0;
  private disposed = false;

  private pointerDownPos: { x: number; y: number } | null = null;
  private readonly activePointers = new Set<number>();
  private multiTouchGesture = false;
  private hoveredSlot: GridSlot | null = null;
  private hoveredKey: string | null = null;

  constructor(
    private readonly container: HTMLElement,
    initialSnapshot: ViewportSnapshot,
    private readonly callbacks: ViewportCallbacks
  ) {
    this.snapshot = initialSnapshot;
    this.studio = createStudioScene(container);
    this.modulesRoot.name = 'placed_modules';
    this.studio.scene.add(this.modulesRoot);
    this.preview = new PlacementPreview(this.studio.scene);

    this.bindEvents();
    this.initModels();
    this.animate();
  }

  private async initModels(): Promise<void> {
    try {
      const loaded = await loadAllModuleModels((done, total) => {
        if (!this.disposed) this.callbacks.onLoadProgress(done, total);
      });
      if (this.disposed) return;
      this.models = loaded;
      this.syncScene();
      this.callbacks.onReady();
    } catch (err) {
      if (!this.disposed) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat aset 3D Blender.';
        this.callbacks.onError(msg);
      }
    }
  }

  updateSnapshot(next: ViewportSnapshot): void {
    this.snapshot = next;
    setGridLevel(this.studio.gridHelper, next.activeLevel);
    this.plane.constant = -(next.activeLevel * STORY_HEIGHT);
    this.syncScene();
    this.updateHoverVisual();
  }

  private getMaterialSig(data: PlacedModule): string {
    const g = this.snapshot.materials;
    const o = data.materialOverride;
    return [
      o?.primary ?? g.primary,
      o?.facade ?? g.facade,
      o?.roof ?? g.roof,
      o?.frame ?? g.frame,
    ].join('|');
  }

  private syncScene(): void {
    if (!this.models) return;

    const incomingKeys = new Set(this.snapshot.modules.map((m) => m.key));

    // Remove deleted modules
    for (const [key, entry] of this.mounted.entries()) {
      if (!incomingKeys.has(key)) {
        this.modulesRoot.remove(entry.object);
        this.mounted.delete(key);
      }
    }

    // Add or update modules
    for (const mod of this.snapshot.modules) {
      const matSig = this.getMaterialSig(mod);
      const existing = this.mounted.get(mod.key);
      const visible = !this.snapshot.sliceUpperLevels || mod.level <= this.snapshot.activeLevel;

      if (existing && existing.data.moduleId === mod.moduleId) {
        existing.object.visible = visible;
        if (existing.materialSig !== matSig) {
          applyMaterialPalette(existing.object, this.snapshot.materials, mod.materialOverride);
          existing.materialSig = matSig;
        }
        existing.data = mod;
        continue;
      }

      if (existing) {
        this.modulesRoot.remove(existing.object);
        this.mounted.delete(mod.key);
      }

      const clone = this.models[mod.moduleId].clone(true);
      clone.userData.moduleKey = mod.key;
      clone.traverse((child) => {
        child.userData.moduleKey = mod.key;
      });
      const tf = slotToWorldTransform(mod);
      clone.position.set(tf.x, tf.y, tf.z);
      clone.rotation.set(0, tf.rotY, 0);
      clone.visible = visible;

      applyMaterialPalette(clone, this.snapshot.materials, mod.materialOverride);
      this.modulesRoot.add(clone);
      this.mounted.set(mod.key, { data: mod, object: clone, materialSig: matSig });
    }
  }

  private bindEvents(): void {
    const dom = this.studio.renderer.domElement;
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointercancel', this.handlePointerCancel);
    dom.addEventListener('pointerleave', this.handlePointerLeave);
    window.addEventListener('resize', this.handleResize);
  }

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.studio.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private pickModuleKey(): string | null {
    this.raycaster.setFromCamera(this.pointerNdc, this.studio.camera);
    const visibleObjects: THREE.Object3D[] = [];
    for (const entry of this.mounted.values()) {
      if (entry.object.visible) visibleObjects.push(entry.object);
    }
    const hits = this.raycaster.intersectObjects(visibleObjects, true);
    for (const hit of hits) {
      const key = hit.object.userData.moduleKey as string | undefined;
      if (key) return key;
    }
    return null;
  }

  private pickGridSlot(): GridSlot | null {
    this.raycaster.setFromCamera(this.pointerNdc, this.studio.camera);
    const hitPoint = new THREE.Vector3();
    const ok = this.raycaster.ray.intersectPlane(this.plane, hitPoint);
    if (!ok) return null;
    const def = MODULE_MAP[this.snapshot.activeModuleId];
    return rayHitToSlot(
      hitPoint.x,
      hitPoint.z,
      def.slotKind,
      this.snapshot.activeLevel,
      this.snapshot.rotation
    );
  }

  private updateHoverVisual(): void {
    if (!this.models) return;
    if (this.snapshot.tool === 'place') {
      this.preview.updateGhost(this.models, this.snapshot.activeModuleId, this.hoveredSlot);
    } else if (this.hoveredKey) {
      const target = this.mounted.get(this.hoveredKey)?.object ?? null;
      const color = this.snapshot.tool === 'delete' ? '#e25f5f' : '#e5a14e';
      this.preview.showHoverHighlight(target, color);
    } else {
      this.preview.hideAll();
    }
  }

  private handlePointerMove = (e: PointerEvent): void => {
    // Skip hover ghost updates while user pinches with 2+ fingers
    if (this.activePointers.size > 1) return;
    this.updatePointerNdc(e);
    if (this.snapshot.tool === 'place') {
      this.hoveredSlot = this.pickGridSlot();
      this.hoveredKey = null;
    } else {
      this.hoveredSlot = null;
      this.hoveredKey = this.pickModuleKey();
    }
    this.updateHoverVisual();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.activePointers.add(e.pointerId);
    if (this.activePointers.size > 1) {
      // Mark pinch / 2-finger pan so releasing fingers never places a module
      this.multiTouchGesture = true;
      this.pointerDownPos = null;
      this.preview.hideAll();
      return;
    }
    if (e.button !== 0 && e.pointerType !== 'touch') return;
    this.multiTouchGesture = false;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.multiTouchGesture) {
      if (this.activePointers.size === 0) {
        this.multiTouchGesture = false;
      }
      this.pointerDownPos = null;
      return;
    }
    if ((e.button !== 0 && e.pointerType !== 'touch') || !this.pointerDownPos) return;
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    this.pointerDownPos = null;

    // Ignore drags because user was orbiting the camera; slightly looser tap tolerance on touch
    const threshold = e.pointerType === 'touch' ? 10 : 5;
    if (Math.hypot(dx, dy) > threshold) return;

    this.updatePointerNdc(e);
    if (this.snapshot.tool === 'place') {
      const slot = this.pickGridSlot();
      if (slot) this.callbacks.onPlace(slot);
    } else if (this.snapshot.tool === 'delete') {
      const key = this.pickModuleKey();
      if (key) this.callbacks.onDelete(key);
    } else if (this.snapshot.tool === 'paint') {
      const key = this.pickModuleKey();
      if (key) this.callbacks.onPaint(key);
    }
  };

  private handlePointerCancel = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size === 0) {
      this.multiTouchGesture = false;
    }
    this.pointerDownPos = null;
    this.preview.hideAll();
  };

  private handlePointerLeave = (): void => {
    this.hoveredSlot = null;
    this.hoveredKey = null;
    this.preview.hideAll();
  };

  private handleResize = (): void => {
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.studio.camera.aspect = w / h;
    this.studio.camera.updateProjectionMatrix();
    this.studio.renderer.setSize(w, h);
  };

  private animate = (): void => {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(this.animate);
    this.studio.controls.update();
    this.studio.renderer.render(this.studio.scene, this.studio.camera);
  };

  dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    const dom = this.studio.renderer.domElement;
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointercancel', this.handlePointerCancel);
    dom.removeEventListener('pointerleave', this.handlePointerLeave);
    window.removeEventListener('resize', this.handleResize);
    this.preview.dispose();
    this.studio.dispose();
  }
}
