import { useMemo } from 'react';
import { calculateBom } from '../../domain/bomCalculator';
import { MODULE_MAP } from '../../domain/moduleCatalog';
import type { PlacedModule } from '../../domain/types';

interface BomSummaryPanelProps {
  modules: PlacedModule[];
}

export function BomSummaryPanel({ modules }: BomSummaryPanelProps) {
  const bom = useMemo(() => calculateBom(modules), [modules]);

  return (
    <div className="drawer-body">
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Modul</div>
          <div className="kpi-value">{bom.totalModules}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Luas</div>
          <div className="kpi-value">{bom.floorAreaM2.toFixed(1)} m²</div>
        </div>
        <div className="kpi-card wide">
          <div className="kpi-label">Tapak (P × L × T)</div>
          <div className="kpi-value">
            {bom.totalModules > 0
              ? `${bom.footprintWidthM.toFixed(1)} × ${bom.footprintDepthM.toFixed(1)} × ${bom.totalHeightM.toFixed(1)} m`
              : '0 × 0 × 0 m'}
          </div>
        </div>
      </div>

      {bom.items.length === 0 ? (
        <div className="bom-empty">Kosong</div>
      ) : (
        <div className="bom-list">
          {bom.items.map((item) => {
            const def = MODULE_MAP[item.moduleId];
            return (
              <div className="bom-row" key={item.moduleId}>
                <div className="bom-row-left">
                  <img src={def.thumbUrl} alt={def.shortName} className="bom-thumb" />
                  <span className="bom-name">{def.shortName}</span>
                </div>
                <span className="bom-count">×{item.count}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
