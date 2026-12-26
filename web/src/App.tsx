import { useEffect } from 'react';
import { StudioShell } from './components/layout/StudioShell';
import { ModulePalette } from './components/panels/ModulePalette';
import { ShortcutHints } from './components/toolbar/ShortcutHints';
import { TopToolbar } from './components/toolbar/TopToolbar';
import { ThreeViewport } from './components/viewport/ThreeViewport';
import { useBuilderStore } from './state/useBuilderStore';
import type { LevelIndex } from './domain/types';

export default function App() {
  const { state, actions } = useBuilderStore();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        return;
      }

      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) actions.redo();
        else actions.undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault();
        actions.redo();
        return;
      }

      if (key === 'r') actions.rotate();
      else if (key === '1') actions.setTool('place');
      else if (key === '2') actions.setTool('delete');
      else if (key === '3') actions.setTool('paint');
      else if (key === '[') {
        actions.setLevel(Math.max(0, state.activeLevel - 1) as LevelIndex);
      } else if (key === ']') {
        actions.setLevel(Math.min(2, state.activeLevel + 1) as LevelIndex);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [actions, state.activeLevel]);

  return (
    <StudioShell
      toast={state.toast}
      activeModuleId={state.activeModuleId}
      materials={state.materials}
      modules={state.modules}
      tool={state.tool}
      paintChannel={state.paintChannel}
      onSelectModule={actions.setModule}
      onSelectMaterial={actions.setMaterial}
      onApplyFacadeExterior={actions.applyFacadeExterior}
      onClearFacades={actions.clearFacades}
      topToolbar={
        <TopToolbar
          tool={state.tool}
          activeLevel={state.activeLevel}
          rotation={state.rotation}
          autoPosts={state.autoPosts}
          sliceUpperLevels={state.sliceUpperLevels}
          canUndo={state.past.length > 0}
          canRedo={state.future.length > 0}
          presetId={state.presetId}
          materials={state.materials}
          modules={state.modules}
          onSetTool={actions.setTool}
          onSetLevel={actions.setLevel}
          onRotate={actions.rotate}
          onToggleAutoPosts={actions.toggleAutoPosts}
          onToggleSliceUpper={actions.toggleSliceUpper}
          onUndo={actions.undo}
          onRedo={actions.redo}
          onLoadPreset={actions.loadPreset}
          onImportBlueprint={actions.importBlueprint}
        />
      }
      viewport={
        <ThreeViewport
          modules={state.modules}
          materials={state.materials}
          tool={state.tool}
          activeModuleId={state.activeModuleId}
          activeLevel={state.activeLevel}
          rotation={state.rotation}
          sliceUpperLevels={state.sliceUpperLevels}
          onPlace={actions.placeModule}
          onDelete={actions.deleteModule}
          onPaint={actions.paintModule}
        />
      }
      leftContent={
        <ModulePalette
          activeModuleId={state.activeModuleId}
          onSelectModule={actions.setModule}
          onApplyFacadeExterior={actions.applyFacadeExterior}
          onClearFacades={actions.clearFacades}
        />
      }
      bottomHints={<ShortcutHints />}
    />
  );
}
