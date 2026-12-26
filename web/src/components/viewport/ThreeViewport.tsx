import { useEffect, useRef, useState } from 'react';
import { BuilderViewport } from '../../engine/builderViewport';
import type {
  GridSlot,
  LevelIndex,
  MaterialPalette,
  ModuleId,
  PlacedModule,
  RotationStep,
  ToolMode,
} from '../../domain/types';

interface ThreeViewportProps {
  modules: PlacedModule[];
  materials: MaterialPalette;
  tool: ToolMode;
  activeModuleId: ModuleId;
  activeLevel: LevelIndex;
  rotation: RotationStep;
  sliceUpperLevels: boolean;
  onPlace: (slot: GridSlot) => void;
  onDelete: (key: string) => void;
  onPaint: (key: string) => void;
}

export function ThreeViewport({
  modules,
  materials,
  tool,
  activeModuleId,
  activeLevel,
  rotation,
  sliceUpperLevels,
  onPlace,
  onDelete,
  onPaint,
}: ThreeViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<BuilderViewport | null>(null);
  const callbacksRef = useRef({ onPlace, onDelete, onPaint });
  callbacksRef.current = { onPlace, onDelete, onPaint };

  const [progress, setProgress] = useState({ loaded: 0, total: 14 });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const viewport = new BuilderViewport(
      el,
      {
        modules,
        materials,
        tool,
        activeModuleId,
        activeLevel,
        rotation,
        sliceUpperLevels,
      },
      {
        onPlace: (slot) => callbacksRef.current.onPlace(slot),
        onDelete: (key) => callbacksRef.current.onDelete(key),
        onPaint: (key) => callbacksRef.current.onPaint(key),
        onLoadProgress: (loaded, total) => setProgress({ loaded, total }),
        onReady: () => setReady(true),
        onError: (msg) => setError(msg),
      }
    );
    viewportRef.current = viewport;

    return () => {
      viewport.dispose();
      viewportRef.current = null;
    };
    // Mount engine once; subsequent state updates flow through updateSnapshot
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    viewportRef.current?.updateSnapshot({
      modules,
      materials,
      tool,
      activeModuleId,
      activeLevel,
      rotation,
      sliceUpperLevels,
    });
  }, [modules, materials, tool, activeModuleId, activeLevel, rotation, sliceUpperLevels]);

  return (
    <div className="viewport-container" ref={containerRef}>
      {!ready && !error && (
        <div className="loading-overlay">
          <div className="spinner" />
          <div style={{ fontSize: 13, fontWeight: 600 }}>
            Memuat Aset Modular Blender ({progress.loaded}/{progress.total})
          </div>
          <div style={{ fontSize: 11, color: '#a6b0bf' }}>
            Panel dinding, tiang, lantai, plafon, atap & fasad 3D
          </div>
        </div>
      )}
      {error && (
        <div className="loading-overlay">
          <div style={{ fontSize: 14, fontWeight: 700, color: '#e25f5f' }}>
            Gagal Memuat Model 3D
          </div>
          <div style={{ fontSize: 12, color: '#d0d7e2', maxWidth: 360, textAlign: 'center' }}>
            {error}
          </div>
        </div>
      )}
    </div>
  );
}
