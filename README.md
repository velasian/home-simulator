# ModuHome 3D — Modular House Simulator

Interactive web-based 3D configurator for assembling modular houses with uniform `1.20 m × 1.20 m` grid panels (`3.00 m` story height), built with **Blender 5.3** assets and **Vite + React + TypeScript + Three.js**.

## Structure

- `blender/` — Parametric Python scripts that generate all 14 modular house panels, export `.glb` meshes to `web/public/models/`, and render transparent isometric thumbnails to `web/public/thumbs/`.
- `web/` — Minimalist, mobile-responsive 3D web simulator with real-time material/facade swapping, 3 starter presets, undo/redo, JSON export/import, and live BOM calculation.

## Local Development

```bash
cd web
npm install
npm run dev
```

## Build

```bash
cd web
npm run build
```
