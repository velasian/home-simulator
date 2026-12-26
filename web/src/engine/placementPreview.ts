import * as THREE from 'three';
import { slotToWorldTransform } from '../domain/gridMath';
import { createGhostMaterial } from './materialApplier';
import type { ModelCache } from './modelLoader';
import type { GridSlot, ModuleId } from '../domain/types';

export class PlacementPreview {
  private readonly group = new THREE.Group();
  private readonly ghostMat = createGhostMaterial('#e5a14e', 0.5);
  private readonly hoverBox: THREE.LineSegments;
  private currentModuleId: ModuleId | null = null;
  private ghostObject: THREE.Object3D | null = null;

  constructor(private readonly scene: THREE.Scene) {
    this.group.name = 'placement_preview';
    this.scene.add(this.group);

    // Wireframe highlight box used for Delete / Paint hover feedback
    const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    const mat = new THREE.LineBasicMaterial({ color: '#e25f5f', linewidth: 2 });
    this.hoverBox = new THREE.LineSegments(geo, mat);
    this.hoverBox.visible = false;
    this.scene.add(this.hoverBox);
  }

  updateGhost(models: ModelCache, moduleId: ModuleId, slot: GridSlot | null): void {
    this.hoverBox.visible = false;
    if (!slot) {
      this.group.visible = false;
      return;
    }

    if (this.currentModuleId !== moduleId || !this.ghostObject) {
      if (this.ghostObject) {
        this.group.remove(this.ghostObject);
      }
      const clone = models[moduleId].clone(true);
      clone.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.material = this.ghostMat;
          child.castShadow = false;
          child.receiveShadow = false;
        }
      });
      this.ghostObject = clone;
      this.currentModuleId = moduleId;
      this.group.add(clone);
    }

    const tf = slotToWorldTransform(slot);
    this.group.position.set(tf.x, tf.y, tf.z);
    this.group.rotation.set(0, tf.rotY, 0);
    this.group.visible = true;
  }

  showHoverHighlight(targetObject: THREE.Object3D | null, colorHex: string): void {
    this.group.visible = false;
    if (!targetObject) {
      this.hoverBox.visible = false;
      return;
    }
    const box = new THREE.Box3().setFromObject(targetObject);
    if (box.isEmpty()) {
      this.hoverBox.visible = false;
      return;
    }
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    this.hoverBox.position.copy(center);
    this.hoverBox.scale.set(size.x + 0.04, size.y + 0.04, size.z + 0.04);
    (this.hoverBox.material as THREE.LineBasicMaterial).color.set(colorHex);
    this.hoverBox.visible = true;
  }

  hideAll(): void {
    this.group.visible = false;
    this.hoverBox.visible = false;
  }

  dispose(): void {
    this.scene.remove(this.group);
    this.scene.remove(this.hoverBox);
    this.ghostMat.dispose();
    this.hoverBox.geometry.dispose();
    (this.hoverBox.material as THREE.Material).dispose();
  }
}
