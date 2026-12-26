import { useState } from 'react';
import { BrickWall, Columns3, Home, LayoutGrid, Sparkles, X } from 'lucide-react';
import { MODULE_CATALOG, MODULE_MAP } from '../../domain/moduleCatalog';
import type { ModuleCategory, ModuleId } from '../../domain/types';

interface ModulePaletteProps {
  activeModuleId: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  onApplyFacadeExterior: (facadeId: ModuleId) => void;
  onClearFacades: () => void;
}

const ICON_TABS: Array<{ id: ModuleCategory; label: string; Icon: typeof Columns3 }> = [
  { id: 'structure', label: 'Struktur', Icon: Columns3 },
  { id: 'wall', label: 'Dinding', Icon: BrickWall },
  { id: 'roof', label: 'Atap', Icon: Home },
  { id: 'facade', label: 'Fasad', Icon: LayoutGrid },
];

export function ModulePalette({
  activeModuleId,
  onSelectModule,
  onApplyFacadeExterior,
  onClearFacades,
}: ModulePaletteProps) {
  const [tab, setTab] = useState<ModuleCategory>('wall');

  const items = MODULE_CATALOG.filter((item) => item.category === tab);
  const selectedFacadeId: ModuleId = MODULE_MAP[activeModuleId].isFacade
    ? activeModuleId
    : 'facade_slats';

  return (
    <>
      <div className="drawer-tabs">
        {ICON_TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            className={`tab-btn icon-tab ${tab === id ? 'active' : ''}`}
            onClick={() => setTab(id)}
            title={label}
            aria-label={label}
          >
            <Icon size={16} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="drawer-body">
        {tab === 'facade' && (
          <div className="facade-action-row">
            <button
              className="cta-button"
              onClick={() => onApplyFacadeExterior(selectedFacadeId)}
              title="Pasang ke semua dinding luar"
            >
              <Sparkles size={13} />
              <span>Semua Luar</span>
            </button>
            <button
              className="cta-button secondary icon-cta"
              onClick={onClearFacades}
              title="Lepas semua fasad"
              aria-label="Lepas semua fasad"
            >
              <X size={14} />
            </button>
          </div>
        )}

        <div className="thumb-grid">
          {items.map((item) => {
            const isSelected = activeModuleId === item.id;
            return (
              <button
                key={item.id}
                className={`thumb-card ${isSelected ? 'selected' : ''}`}
                onClick={() => onSelectModule(item.id)}
                title={`${item.name} (${item.dimensionLabel})`}
              >
                <div className="thumb-frame">
                  <img src={item.thumbUrl} alt={item.shortName} loading="eager" draggable={false} />
                </div>
                <span className="thumb-label">{item.shortName}</span>
                <span className="thumb-dim">{item.dimensionLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
