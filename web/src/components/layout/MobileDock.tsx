import { useMemo, useState } from 'react';
import {
  BrickWall,
  ChevronDown,
  ChevronUp,
  Columns3,
  Home,
  LayoutGrid,
  Package,
  Palette,
  Sparkles,
  X,
} from 'lucide-react';
import { calculateBom } from '../../domain/bomCalculator';
import {
  FACADE_MATERIALS,
  FRAME_MATERIALS,
  PRIMARY_MATERIALS,
  ROOF_MATERIALS,
} from '../../domain/materialCatalog';
import { MODULE_CATALOG, MODULE_MAP } from '../../domain/moduleCatalog';
import type {
  MaterialChannel,
  MaterialPalette,
  ModuleCategory,
  ModuleId,
  PlacedModule,
} from '../../domain/types';

type MobileTab = ModuleCategory | 'color' | 'bom';

interface MobileDockProps {
  activeModuleId: ModuleId;
  materials: MaterialPalette;
  modules: PlacedModule[];
  onSelectModule: (id: ModuleId) => void;
  onSelectMaterial: <C extends MaterialChannel>(channel: C, value: MaterialPalette[C]) => void;
  onApplyFacadeExterior: (facadeId: ModuleId) => void;
  onClearFacades: () => void;
}

const NAV_ITEMS: Array<{ id: MobileTab; label: string; Icon: typeof Columns3 }> = [
  { id: 'structure', label: 'Struktur', Icon: Columns3 },
  { id: 'wall', label: 'Dinding', Icon: BrickWall },
  { id: 'roof', label: 'Atap', Icon: Home },
  { id: 'facade', label: 'Fasad', Icon: LayoutGrid },
  { id: 'color', label: 'Warna', Icon: Palette },
  { id: 'bom', label: 'BOM', Icon: Package },
];

export function MobileDock({
  activeModuleId,
  materials,
  modules,
  onSelectModule,
  onSelectMaterial,
  onApplyFacadeExterior,
  onClearFacades,
}: MobileDockProps) {
  const [tab, setTab] = useState<MobileTab>('wall');
  const [expanded, setExpanded] = useState(true);
  const [matChannel, setMatChannel] = useState<MaterialChannel>('primary');

  const bom = useMemo(() => calculateBom(modules), [modules]);

  const moduleItems =
    tab === 'structure' || tab === 'wall' || tab === 'roof' || tab === 'facade'
      ? MODULE_CATALOG.filter((m) => m.category === tab)
      : [];

  const selectedFacadeId: ModuleId = MODULE_MAP[activeModuleId].isFacade
    ? activeModuleId
    : 'facade_slats';

  const handleNavTap = (nextTab: MobileTab) => {
    if (nextTab === tab && expanded) {
      setExpanded(false);
    } else {
      setTab(nextTab);
      setExpanded(true);
    }
  };

  return (
    <div className="mobile-dock glass-panel">
      {expanded && (
        <div className="mobile-tray">
          {moduleItems.length > 0 && (
            <div className="mobile-scroll-row">
              {tab === 'facade' && (
                <>
                  <button
                    className="mobile-action-tile primary"
                    onClick={() => onApplyFacadeExterior(selectedFacadeId)}
                    title="Pasang ke semua dinding luar"
                  >
                    <Sparkles size={18} />
                    <span>Semua</span>
                  </button>
                  <button
                    className="mobile-action-tile"
                    onClick={onClearFacades}
                    title="Lepas semua fasad"
                  >
                    <X size={18} />
                    <span>Lepas</span>
                  </button>
                </>
              )}
              {moduleItems.map((item) => {
                const isSelected = activeModuleId === item.id;
                return (
                  <button
                    key={item.id}
                    className={`mobile-thumb-tile ${isSelected ? 'selected' : ''}`}
                    onClick={() => onSelectModule(item.id)}
                  >
                    <img src={item.thumbUrl} alt={item.shortName} draggable={false} />
                    <span>{item.shortName}</span>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'color' && (
            <div className="mobile-color-tray">
              <div className="mobile-chip-row">
                {(
                  [
                    ['primary', 'Utama'],
                    ['facade', 'Fasad'],
                    ['roof', 'Atap'],
                    ['frame', 'Rangka'],
                  ] as Array<[MaterialChannel, string]>
                ).map(([ch, label]) => (
                  <button
                    key={ch}
                    className={`mobile-chip ${matChannel === ch ? 'active' : ''}`}
                    onClick={() => setMatChannel(ch)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="mobile-scroll-row">
                {matChannel === 'primary' &&
                  PRIMARY_MATERIALS.map((opt) => (
                    <button
                      key={opt.id}
                      className={`mobile-swatch-tile ${materials.primary === opt.id ? 'selected' : ''}`}
                      onClick={() => onSelectMaterial('primary', opt.id)}
                    >
                      <span className="mobile-swatch-dot" style={{ background: opt.color }} />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                {matChannel === 'facade' &&
                  FACADE_MATERIALS.map((opt) => (
                    <button
                      key={opt.id}
                      className={`mobile-swatch-tile ${materials.facade === opt.id ? 'selected' : ''}`}
                      onClick={() => onSelectMaterial('facade', opt.id)}
                    >
                      <span className="mobile-swatch-dot" style={{ background: opt.color }} />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                {matChannel === 'roof' &&
                  ROOF_MATERIALS.map((opt) => (
                    <button
                      key={opt.id}
                      className={`mobile-swatch-tile ${materials.roof === opt.id ? 'selected' : ''}`}
                      onClick={() => onSelectMaterial('roof', opt.id)}
                    >
                      <span className="mobile-swatch-dot" style={{ background: opt.color }} />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                {matChannel === 'frame' &&
                  FRAME_MATERIALS.map((opt) => (
                    <button
                      key={opt.id}
                      className={`mobile-swatch-tile ${materials.frame === opt.id ? 'selected' : ''}`}
                      onClick={() => onSelectMaterial('frame', opt.id)}
                    >
                      <span className="mobile-swatch-dot" style={{ background: opt.color }} />
                      <span>{opt.label}</span>
                    </button>
                  ))}
              </div>
            </div>
          )}

          {tab === 'bom' && (
            <div className="mobile-bom-tray">
              <div className="mobile-stat-pills">
                <span className="stat-pill">
                  <strong>{bom.totalModules}</strong> pcs
                </span>
                <span className="stat-pill">
                  <strong>{bom.floorAreaM2.toFixed(1)}</strong> m²
                </span>
                <span className="stat-pill">
                  <strong>
                    {bom.footprintWidthM.toFixed(1)}×{bom.footprintDepthM.toFixed(1)}×{bom.totalHeightM.toFixed(1)}
                  </strong>{' '}
                  m
                </span>
              </div>
              <div className="mobile-scroll-row">
                {bom.items.map((item) => {
                  const def = MODULE_MAP[item.moduleId];
                  return (
                    <div className="mobile-bom-chip" key={item.moduleId}>
                      <img src={def.thumbUrl} alt={def.shortName} />
                      <span>{def.shortName}</span>
                      <strong>×{item.count}</strong>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mobile-nav">
        {NAV_ITEMS.map(({ id, label, Icon }) => (
          <button
            key={id}
            className={`mobile-nav-btn ${tab === id && expanded ? 'active' : ''}`}
            onClick={() => handleNavTap(id)}
            aria-label={label}
          >
            <Icon size={18} />
            <span>{label}</span>
          </button>
        ))}
        <button
          className="mobile-nav-btn collapse-btn"
          onClick={() => setExpanded((v) => !v)}
          aria-label={expanded ? 'Sembunyikan' : 'Tampilkan'}
        >
          {expanded ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
        </button>
      </div>
    </div>
  );
}
