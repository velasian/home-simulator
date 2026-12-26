import * as THREE from 'three';
import type { TexturePattern } from '../domain/types';

interface PatternTextures {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const cache = new Map<string, PatternTextures>();

/** Deterministic pseudo-random generator for clean, flicker-free textures. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize 2D canvas context');
  return [canvas, ctx];
}

function drawWood(ctx: CanvasRenderingContext2D, bump: CanvasRenderingContext2D, size: number, hexColor: string): void {
  const rand = mulberry32(101);
  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, size, size);

  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, size, size);

  // Subtle vertical wood grain streaks
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const width = 1 + rand() * 3.5;
    const alpha = 0.04 + rand() * 0.09;
    const dark = rand() > 0.42;
    ctx.fillStyle = dark ? `rgba(25, 14, 6, ${alpha})` : `rgba(255, 240, 215, ${alpha * 0.7})`;
    ctx.fillRect(x, 0, width, size);

    const bv = dark ? 105 : 152;
    bump.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.28)`;
    bump.fillRect(x, 0, width, size);
  }

  // Plank seam lines
  ctx.fillStyle = 'rgba(20, 10, 4, 0.16)';
  bump.fillStyle = 'rgba(40, 40, 40, 0.65)';
  for (let x = 0; x < size; x += size / 4) {
    ctx.fillRect(x, 0, 1.5, size);
    bump.fillRect(x, 0, 2, size);
  }
}

function drawConcrete(ctx: CanvasRenderingContext2D, bump: CanvasRenderingContext2D, size: number, hexColor: string): void {
  const rand = mulberry32(202);
  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, size, size);
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, size, size);

  // Mottled mineral blotches
  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 20;
    const light = rand() > 0.5;
    ctx.fillStyle = light ? 'rgba(255,255,255,0.035)' : 'rgba(30,34,40,0.045)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = light ? 150 : 100;
    bump.fillStyle = `rgba(${bv},${bv},${bv},0.14)`;
    bump.beginPath();
    bump.arc(x, y, r * 0.8, 0, Math.PI * 2);
    bump.fill();
  }

  // Subtle architectural formwork pores
  for (let i = 0; i < 380; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 1.6;
    ctx.fillStyle = 'rgba(20, 24, 28, 0.08)';
    ctx.fillRect(x, y, s, s);
    bump.fillStyle = 'rgba(40, 40, 40, 0.45)';
    bump.fillRect(x, y, s, s);
  }
}

function drawPlaster(ctx: CanvasRenderingContext2D, bump: CanvasRenderingContext2D, size: number, hexColor: string): void {
  const rand = mulberry32(303);
  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, size, size);
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(60,55,48,0.035)';
    ctx.fillRect(x, y, r, r);
    bump.fillStyle = rand() > 0.5 ? 'rgba(145,145,145,0.2)' : 'rgba(110,110,110,0.2)';
    bump.fillRect(x, y, r, r);
  }
}

function drawMetal(ctx: CanvasRenderingContext2D, bump: CanvasRenderingContext2D, size: number, hexColor: string): void {
  const rand = mulberry32(404);
  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, size, size);
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, size, size);

  // Fine brushed directional sheen
  for (let i = 0; i < 200; i++) {
    const x = rand() * size;
    const a = 0.02 + rand() * 0.03;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(x, 0, 1, size);
    bump.fillStyle = rand() > 0.5 ? 'rgba(138,138,138,0.25)' : 'rgba(118,118,118,0.25)';
    bump.fillRect(x, 0, 1, size);
  }
}

function drawTerracotta(ctx: CanvasRenderingContext2D, bump: CanvasRenderingContext2D, size: number, hexColor: string): void {
  const rand = mulberry32(505);
  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, size, size);
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1.5 + rand() * 4;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,215,190,0.06)' : 'rgba(55,20,10,0.08)';
    ctx.fillRect(x, y, s, s);
    bump.fillStyle = rand() > 0.5 ? 'rgba(160,160,160,0.25)' : 'rgba(90,90,90,0.3)';
    bump.fillRect(x, y, s, s);
  }
}

function finalizeTexture(canvas: HTMLCanvasElement, repeat: number, isColor: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 4;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function getPatternTextures(
  pattern: TexturePattern,
  hexColor: string,
  repeat: number
): PatternTextures {
  const key = `${pattern}:${hexColor}:${repeat}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const size = 256;
  const [colorCanvas, colorCtx] = makeCanvas(size);
  const [bumpCanvas, bumpCtx] = makeCanvas(size);

  switch (pattern) {
    case 'wood':
      drawWood(colorCtx, bumpCtx, size, hexColor);
      break;
    case 'concrete':
      drawConcrete(colorCtx, bumpCtx, size, hexColor);
      break;
    case 'plaster':
      drawPlaster(colorCtx, bumpCtx, size, hexColor);
      break;
    case 'metal':
      drawMetal(colorCtx, bumpCtx, size, hexColor);
      break;
    case 'terracotta':
      drawTerracotta(colorCtx, bumpCtx, size, hexColor);
      break;
  }

  const textures: PatternTextures = {
    map: finalizeTexture(colorCanvas, repeat, true),
    bumpMap: finalizeTexture(bumpCanvas, repeat, false),
  };
  cache.set(key, textures);
  return textures;
}
