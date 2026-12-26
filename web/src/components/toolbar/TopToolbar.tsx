import { useRef } from 'react';
import {
  ChevronDown,
  Columns3,
  Download,
  Hammer,
  Layers,
  Paintbrush,
  Redo2,
  RotateCw,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { HOUSE_PRESETS } from '../../domain/housePresets';
import { downloadBlueprintJson, readBlueprintFile } from '../../state/persistence';
import type { LevelIndex, MaterialPalette, PlacedModule, PresetId, ToolMode } from '../../domain/types';

interface TopToolbarProps {
  tool: ToolMode;
  activeLevel: LevelIndex;
  rotation: number;
  autoPosts: boolean;
  sliceUpperLevels: boolean;
  canUndo: boolean;
  canRedo: boolean;
  presetId: PresetId;
  materials: MaterialPalette;
  modules: PlacedModule[];
  onSetTool: (tool: ToolMode) => void;
  onSetLevel: (level: LevelIndex) => void;
  onRotate: () => void;
  onToggleAutoPosts: () => void;
  onToggleSliceUpper: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onLoadPreset: (presetId: PresetId) => void;
  onImportBlueprint: (name: string, materials: MaterialPalette, modules: PlacedModule[]) => void;
}

const LEVELS: Array<{ id: LevelIndex; label: string }> = [
  { id: 0, label: 'L1' },
  { id: 1, label: 'L2' },
  { id: 2, label: '▲' },
];

export function TopToolbar({
  tool,
  activeLevel,
  rotation,
  autoPosts,
  sliceUpperLevels,
  canUndo,
  canRedo,
  presetId,
  materials,
  modules,
  onSetTool,
  onSetLevel,
  onRotate,
  onToggleAutoPosts,
  onToggleSliceUpper,
  onUndo,
  onRedo,
  onLoadPreset,
  onImportBlueprint,
}: TopToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const bp = await readBlueprintFile(file);
      onImportBlueprint(bp.name, bp.materials, bp.modules);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'JSON error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <header className="top-toolbar glass-panel">
      <div className="toolbar-group">
        <div className="brand-badge" title="ModuHome 3D">
          <div className="brand-icon">M</div>
          <span className="brand-title">ModuHome</span>
        </div>

        <div className="toolbar-divider" />

        <button
          className={`tool-btn icon-only ${tool === 'place' ? 'active' : ''}`}
          onClick={() => onSetTool('place')}
          title="Pasang (1)"
          aria-label="Pasang"
        >
          <Hammer size={16} />
        </button>
        <button
          className={`tool-btn icon-only danger ${tool === 'delete' ? 'active' : ''}`}
          onClick={() => onSetTool('delete')}
          title="Hapus (2)"
          aria-label="Hapus"
        >
          <Trash2 size={16} />
        </button>
        <button
          className={`tool-btn icon-only ${tool === 'paint' ? 'active' : ''}`}
          onClick={() => onSetTool('paint')}
          title="Cat (3)"
          aria-label="Cat"
        >
          <Paintbrush size={16} />
        </button>
      </div>

      <div className="toolbar-group">
        <div className="segmented-levels">
          {LEVELS.map((lv) => (
            <button
              key={lv.id}
              className={`seg-btn ${activeLevel === lv.id ? 'active' : ''}`}
              onClick={() => onSetLevel(lv.id)}
              title={lv.id === 2 ? 'Atap' : `Lantai ${lv.id + 1}`}
            >
              {lv.label}
            </button>
          ))}
        </div>

        <div className="toolbar-divider" />

        <button
          className={`tool-btn icon-only ${sliceUpperLevels ? 'active' : ''}`}
          onClick={onToggleSliceUpper}
          title="Potong Atas"
          aria-label="Potong Atas"
        >
          <Layers size={15} />
        </button>
        <button
          className={`tool-btn icon-only ${autoPosts ? 'active' : ''}`}
          onClick={onToggleAutoPosts}
          title="Auto Tiang"
          aria-label="Auto Tiang"
        >
          <Columns3 size={15} />
        </button>
        <button
          className="tool-btn rot-btn"
          onClick={onRotate}
          title="Putar 90° (R)"
          aria-label="Putar 90 derajat"
        >
          <RotateCw size={14} />
          <span className="rot-badge">{rotation * 90}°</span>
        </button>
      </div>

      <div className="toolbar-group">
        <button className="tool-btn icon-only" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)" aria-label="Undo">
          <Undo2 size={15} />
        </button>
        <button className="tool-btn icon-only" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Y)" aria-label="Redo">
          <Redo2 size={15} />
        </button>

        <div className="toolbar-divider hide-xs" />

        <div className="select-wrap">
          <select
            className="preset-select"
            value={presetId}
            onChange={(e) => onLoadPreset(e.target.value as PresetId)}
            aria-label="Preset"
          >
            {HOUSE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <ChevronDown size={12} className="select-chevron" />
        </div>

        <button
          className="tool-btn icon-only hide-sm"
          onClick={() => downloadBlueprintJson(presetId, materials, modules)}
          title="Ekspor JSON"
          aria-label="Ekspor JSON"
        >
          <Download size={15} />
        </button>
        <button
          className="tool-btn icon-only hide-sm"
          onClick={() => fileInputRef.current?.click()}
          title="Impor JSON"
          aria-label="Impor JSON"
        >
          <Upload size={15} />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
      </div>
    </header>
  );
}
