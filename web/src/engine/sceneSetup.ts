import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GRID_MAX, GRID_SIZE, STORY_HEIGHT } from '../domain/gridMath';
import type { LevelIndex } from '../domain/types';

export interface StudioSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  gridHelper: THREE.GridHelper;
  groundPlane: THREE.Mesh;
  dispose: () => void;
}

export function createStudioScene(container: HTMLElement): StudioSceneContext {
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#d8e4ee');
  scene.fog = new THREE.Fog('#d8e4ee', 26, 68);

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 160);
  camera.position.set(10.8, 8.0, 13.8);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0, 1.8, 0.3);
  controls.maxPolarAngle = Math.PI * 0.492;
  controls.minDistance = 3.2;
  controls.maxDistance = 36;
  controls.update();

  // Architectural hemisphere sky fill + warm ground bounce
  const hemi = new THREE.HemisphereLight('#f2f7ff', '#9f9686', 0.92);
  hemi.position.set(0, 20, 0);
  scene.add(hemi);

  // Primary directional sun light with crisp soft shadows
  const sun = new THREE.DirectionalLight('#fff5e4', 2.05);
  sun.position.set(11, 16, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 48;
  const shadowSpan = 12;
  sun.shadow.camera.left = -shadowSpan;
  sun.shadow.camera.right = shadowSpan;
  sun.shadow.camera.top = shadowSpan;
  sun.shadow.camera.bottom = -shadowSpan;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  // Cool rim fill light from opposite side for legible shadow side
  const fill = new THREE.DirectionalLight('#bdd6f0', 0.58);
  fill.position.set(-10, 8, -10);
  scene.add(fill);

  // Subtle architectural site ground plane receiving shadows
  const groundGeo = new THREE.PlaneGeometry(120, 120);
  const groundMat = new THREE.MeshStandardMaterial({
    color: '#c9cfd3',
    roughness: 0.94,
    metalness: 0.0,
  });
  const groundPlane = new THREE.Mesh(groundGeo, groundMat);
  groundPlane.rotation.x = -Math.PI * 0.5;
  groundPlane.position.y = -0.004;
  groundPlane.receiveShadow = true;
  groundPlane.name = 'studio_ground';
  scene.add(groundPlane);

  // Dynamic 1.20 m snap grid aligned strictly to grid lines
  const gridDivisions = GRID_MAX * 2; // 12 cells across = 14.4 m
  const gridSizeM = gridDivisions * GRID_SIZE;
  const gridHelper = new THREE.GridHelper(gridSizeM, gridDivisions, '#4f6478', '#8ea0b2');
  gridHelper.position.y = 0.008;
  if (Array.isArray(gridHelper.material)) {
    gridHelper.material.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.45;
    });
  } else {
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.45;
  }
  scene.add(gridHelper);

  // Subtle north compass tick at front/origin center so user sees grid orientation
  const originDot = new THREE.Mesh(
    new THREE.RingGeometry(0.11, 0.16, 24),
    new THREE.MeshBasicMaterial({ color: '#e5a14e', side: THREE.DoubleSide })
  );
  originDot.rotation.x = -Math.PI * 0.5;
  originDot.position.y = 0.012;
  scene.add(originDot);

  const dispose = () => {
    controls.dispose();
    groundGeo.dispose();
    groundMat.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return { scene, camera, renderer, controls, gridHelper, groundPlane, dispose };
}

export function setGridLevel(gridHelper: THREE.GridHelper, level: LevelIndex): void {
  gridHelper.position.y = level * STORY_HEIGHT + 0.012;
}
