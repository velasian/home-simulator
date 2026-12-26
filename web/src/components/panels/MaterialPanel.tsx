import {
  FACADE_MATERIALS,
  FRAME_MATERIALS,
  PRIMARY_MATERIALS,
  ROOF_MATERIALS,
} from '../../domain/materialCatalog';
import type {
  MaterialChannel,
  MaterialOption,
  MaterialPalette,
  ToolMode,
} from '../../domain/types';

interface MaterialPanelProps {
  materials: MaterialPalette;
  tool: ToolMode;
  paintChannel: MaterialChannel;
  onSelectMaterial: <C extends MaterialChannel>(channel: C, value: MaterialPalette[C]) => void;
}

interface SwatchSectionProps<T extends string> {
  title: string;
  options: MaterialOption<T>[];
  selectedId: T;
  onPick: (id: T) => void;
}

function SwatchSection<T extends string>({
  title,
  options,
  selectedId,
  onPick,
}: SwatchSectionProps<T>) {
  return (
    <div className="swatch-section">
      <div className="section-label">{title}</div>
      <div className="swatch-grid-3">
        {options.map((opt) => (
          <button
            key={opt.id}
            className={`swatch-tile ${selectedId === opt.id ? 'selected' : ''}`}
            onClick={() => onPick(opt.id)}
            title={`${opt.label} ${opt.subtitle}`}
          >
            <span className="swatch-box" style={{ background: opt.color }} />
            <span className="swatch-tile-name">{opt.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const CHANNEL_LABELS: Record<MaterialChannel, string> = {
  primary: 'Utama',
  facade: 'Fasad',
  roof: 'Atap',
  frame: 'Rangka',
};

export function MaterialPanel({
  materials,
  tool,
  paintChannel,
  onSelectMaterial,
}: MaterialPanelProps) {
  return (
    <div className="drawer-body">
      {tool === 'paint' && (
        <div className="paint-pill">
          <span className="paint-dot" />
          Cat satuan: <strong>{CHANNEL_LABELS[paintChannel]}</strong>
        </div>
      )}

      <SwatchSection
        title="Utama"
        options={PRIMARY_MATERIALS}
        selectedId={materials.primary}
        onPick={(id) => onSelectMaterial('primary', id)}
      />
      <SwatchSection
        title="Fasad"
        options={FACADE_MATERIALS}
        selectedId={materials.facade}
        onPick={(id) => onSelectMaterial('facade', id)}
      />
      <SwatchSection
        title="Atap"
        options={ROOF_MATERIALS}
        selectedId={materials.roof}
        onPick={(id) => onSelectMaterial('roof', id)}
      />
      <SwatchSection
        title="Rangka"
        options={FRAME_MATERIALS}
        selectedId={materials.frame}
        onPick={(id) => onSelectMaterial('frame', id)}
      />
    </div>
  );
}
