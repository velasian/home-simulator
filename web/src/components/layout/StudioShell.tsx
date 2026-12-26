import { useState, type ReactNode } from 'react';
import {
  Package,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import { MaterialPanel } from '../panels/MaterialPanel';
import { BomSummaryPanel } from '../panels/BomSummaryPanel';
import { MobileDock } from './MobileDock';
import type {
  MaterialChannel,
  MaterialPalette,
  ModuleId,
  PlacedModule,
  ToolMode,
} from '../../domain/types';

interface StudioShellProps {
  topToolbar: ReactNode;
  viewport: ReactNode;
  leftContent: ReactNode;
  bottomHints: ReactNode;
  toast: string | null;
  activeModuleId: ModuleId;
  materials: MaterialPalette;
  modules: PlacedModule[];
  tool: ToolMode;
  paintChannel: MaterialChannel;
  onSelectModule: (id: ModuleId) => void;
  onSelectMaterial: <C extends MaterialChannel>(channel: C, value: MaterialPalette[C]) => void;
  onApplyFacadeExterior: (facadeId: ModuleId) => void;
  onClearFacades: () => void;
}

export function StudioShell({
  topToolbar,
  viewport,
  leftContent,
  bottomHints,
  toast,
  activeModuleId,
  materials,
  modules,
  tool,
  paintChannel,
  onSelectModule,
  onSelectMaterial,
  onApplyFacadeExterior,
  onClearFacades,
}: StudioShellProps) {
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [rightTab, setRightTab] = useState<'material' | 'bom'>('material');

  return (
    <div className="studio-shell">
      {viewport}
      {topToolbar}
      {toast && <div className="toast">{toast}</div>}

      {/* Desktop Left Visual Module Dock */}
      <aside className={`drawer drawer-left glass-panel ${leftOpen ? '' : 'collapsed-left'}`}>
        <div className="drawer-header">
          <span className="drawer-title">Modul</span>
          <button className="tool-btn icon-only" onClick={() => setLeftOpen(false)} title="Tutup">
            <PanelLeftClose size={15} />
          </button>
        </div>
        {leftContent}
      </aside>
      {!leftOpen && (
        <button
          className="drawer-toggle drawer-toggle-left glass-panel"
          onClick={() => setLeftOpen(true)}
          title="Modul"
        >
          <PanelLeftOpen size={16} />
        </button>
      )}

      {/* Desktop Right Material & BOM Dock */}
      <aside className={`drawer drawer-right glass-panel ${rightOpen ? '' : 'collapsed-right'}`}>
        <div className="drawer-header">
          <span className="drawer-title">{rightTab === 'material' ? 'Warna' : 'BOM'}</span>
          <button className="tool-btn icon-only" onClick={() => setRightOpen(false)} title="Tutup">
            <PanelRightClose size={15} />
          </button>
        </div>
        <div className="right-tabs">
          <button
            className={`tab-btn icon-tab ${rightTab === 'material' ? 'active' : ''}`}
            onClick={() => setRightTab('material')}
            title="Warna & Material"
          >
            <Palette size={15} />
            <span>Warna</span>
          </button>
          <button
            className={`tab-btn icon-tab ${rightTab === 'bom' ? 'active' : ''}`}
            onClick={() => setRightTab('bom')}
            title="BOM & Luas"
          >
            <Package size={15} />
            <span>BOM</span>
          </button>
        </div>
        {rightTab === 'material' ? (
          <MaterialPanel
            materials={materials}
            tool={tool}
            paintChannel={paintChannel}
            onSelectMaterial={onSelectMaterial}
          />
        ) : (
          <BomSummaryPanel modules={modules} />
        )}
      </aside>
      {!rightOpen && (
        <button
          className="drawer-toggle drawer-toggle-right glass-panel"
          onClick={() => setRightOpen(true)}
          title="Warna & BOM"
        >
          <PanelRightOpen size={16} />
        </button>
      )}

      {/* Mobile Bottom Game Dock (visible on <= 768px) */}
      <MobileDock
        activeModuleId={activeModuleId}
        materials={materials}
        modules={modules}
        onSelectModule={onSelectModule}
        onSelectMaterial={onSelectMaterial}
        onApplyFacadeExterior={onApplyFacadeExterior}
        onClearFacades={onClearFacades}
      />

      {bottomHints}
    </div>
  );
}
