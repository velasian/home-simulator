import { useCallback, useEffect, useReducer } from 'react';
import { findExteriorSolidWalls, getEdgeEndpointCorners, getModuleSlotKey } from '../domain/gridMath';
import { getPresetById } from '../domain/housePresets';
import { MODULE_MAP } from '../domain/moduleCatalog';
import { loadBlueprintFromStorage, saveBlueprintToStorage } from './persistence';
import type {
  GridSlot,
  LevelIndex,
  MaterialChannel,
  MaterialPalette,
  ModuleId,
  PlacedModule,
  PresetId,
  RotationStep,
  ToolMode,
} from '../domain/types';

const MAX_HISTORY = 50;

interface HistorySnapshot {
  modules: PlacedModule[];
  materials: MaterialPalette;
}

export interface BuilderState {
  presetId: PresetId;
  modules: PlacedModule[];
  materials: MaterialPalette;
  past: HistorySnapshot[];
  future: HistorySnapshot[];
  tool: ToolMode;
  activeModuleId: ModuleId;
  activeLevel: LevelIndex;
  rotation: RotationStep;
  autoPosts: boolean;
  sliceUpperLevels: boolean;
  paintChannel: MaterialChannel;
  toast: string | null;
}

type Action =
  | { type: 'SET_TOOL'; tool: ToolMode }
  | { type: 'SET_MODULE'; moduleId: ModuleId }
  | { type: 'SET_LEVEL'; level: LevelIndex }
  | { type: 'ROTATE' }
  | { type: 'TOGGLE_AUTO_POSTS' }
  | { type: 'TOGGLE_SLICE_UPPER' }
  | { type: 'SET_MATERIAL'; channel: MaterialChannel; value: MaterialPalette[MaterialChannel] }
  | { type: 'SET_PAINT_CHANNEL'; channel: MaterialChannel }
  | { type: 'PLACE_MODULE'; slot: GridSlot }
  | { type: 'DELETE_MODULE'; key: string }
  | { type: 'PAINT_MODULE'; key: string }
  | { type: 'APPLY_FACADE_EXTERIOR'; facadeId: ModuleId }
  | { type: 'CLEAR_FACADES' }
  | { type: 'LOAD_PRESET'; presetId: PresetId }
  | { type: 'IMPORT_BLUEPRINT'; name: string; materials: MaterialPalette; modules: PlacedModule[] }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'CLEAR_TOAST' };

function pushHistory(state: BuilderState): { past: HistorySnapshot[]; future: HistorySnapshot[] } {
  const snapshot: HistorySnapshot = {
    modules: state.modules,
    materials: state.materials,
  };
  return {
    past: [...state.past.slice(-(MAX_HISTORY - 1)), snapshot],
    future: [],
  };
}

function createInitialState(): BuilderState {
  const saved = loadBlueprintFromStorage();
  const starter = getPresetById('studio_tropis');
  return {
    presetId: saved ? 'studio_tropis' : starter.id,
    modules: saved ? saved.modules : starter.modules,
    materials: saved ? saved.materials : starter.materials,
    past: [],
    future: [],
    tool: 'place',
    activeModuleId: 'wall_solid',
    activeLevel: 0,
    rotation: 0,
    autoPosts: true,
    sliceUpperLevels: false,
    paintChannel: 'primary',
    toast: null,
  };
}

function reducer(state: BuilderState, action: Action): BuilderState {
  switch (action.type) {
    case 'SET_TOOL':
      return { ...state, tool: action.tool };
    case 'SET_MODULE':
      return { ...state, activeModuleId: action.moduleId, tool: 'place' };
    case 'SET_LEVEL':
      return { ...state, activeLevel: action.level };
    case 'ROTATE':
      return { ...state, rotation: ((state.rotation + 1) % 4) as RotationStep };
    case 'TOGGLE_AUTO_POSTS':
      return { ...state, autoPosts: !state.autoPosts };
    case 'TOGGLE_SLICE_UPPER':
      return { ...state, sliceUpperLevels: !state.sliceUpperLevels };
    case 'SET_PAINT_CHANNEL':
      return { ...state, paintChannel: action.channel };
    case 'SET_MATERIAL': {
      const history = pushHistory(state);
      return {
        ...state,
        ...history,
        materials: {
          ...state.materials,
          [action.channel]: action.value,
        },
        paintChannel: action.channel,
      };
    }
    case 'PLACE_MODULE': {
      const def = MODULE_MAP[state.activeModuleId];
      const map = new Map(state.modules.map((m) => [m.key, m]));
      const key = getModuleSlotKey(def.id, action.slot);

      const newModule: PlacedModule = {
        ...action.slot,
        key,
        moduleId: def.id,
      };
      map.set(key, newModule);

      // Automatically add corner posts when placing wall panels (toggleable)
      if (state.autoPosts && def.autoPosts && def.slotKind === 'edge') {
        const corners = getEdgeEndpointCorners(action.slot);
        for (const c of corners) {
          const postSlot: GridSlot = {
            slotKind: 'corner',
            level: action.slot.level,
            gx: c.gx,
            gz: c.gz,
            rotation: 0,
          };
          const postKey = getModuleSlotKey('post', postSlot);
          if (!map.has(postKey)) {
            map.set(postKey, { ...postSlot, key: postKey, moduleId: 'post' });
          }
        }
      }

      const history = pushHistory(state);
      return {
        ...state,
        ...history,
        modules: Array.from(map.values()),
      };
    }
    case 'DELETE_MODULE': {
      const next = state.modules.filter((m) => m.key !== action.key);
      if (next.length === state.modules.length) return state;
      const history = pushHistory(state);
      return { ...state, ...history, modules: next };
    }
    case 'PAINT_MODULE': {
      const target = state.modules.find((m) => m.key === action.key);
      if (!target) return state;
      const channel = state.paintChannel;
      const colorValue = state.materials[channel];
      const history = pushHistory(state);
      const next = state.modules.map((m) =>
        m.key === action.key
          ? {
              ...m,
              materialOverride: {
                ...m.materialOverride,
                [channel]: colorValue,
              },
            }
          : m
      );
      return {
        ...state,
        ...history,
        modules: next,
        toast: `Warna modul diperbarui (${MODULE_MAP[target.moduleId].name})`,
      };
    }
    case 'APPLY_FACADE_EXTERIOR': {
      const targets = findExteriorSolidWalls(state.modules);
      if (targets.length === 0) {
        return { ...state, toast: 'Tidak ada dinding solid untuk diberi fasad.' };
      }
      const map = new Map<string, PlacedModule>();
      // Remove existing facades so the new style cleanly replaces the old skin
      for (const m of state.modules) {
        if (!MODULE_MAP[m.moduleId].isFacade) {
          map.set(m.key, m);
        }
      }
      for (const t of targets) {
        const slot: GridSlot = {
          slotKind: 'facade',
          level: t.level,
          gx: t.gx,
          gz: t.gz,
          axis: t.axis,
          rotation: t.rotation,
        };
        const key = getModuleSlotKey(action.facadeId, slot);
        map.set(key, { ...slot, key, moduleId: action.facadeId });
      }
      const history = pushHistory(state);
      return {
        ...state,
        ...history,
        modules: Array.from(map.values()),
        toast: `Fasad dipasang ke ${targets.length} panel dinding luar.`,
      };
    }
    case 'CLEAR_FACADES': {
      const next = state.modules.filter((m) => !MODULE_MAP[m.moduleId].isFacade);
      if (next.length === state.modules.length) return state;
      const history = pushHistory(state);
      return {
        ...state,
        ...history,
        modules: next,
        toast: 'Semua fasad dilepas.',
      };
    }
    case 'LOAD_PRESET': {
      const preset = getPresetById(action.presetId);
      const history = pushHistory(state);
      return {
        ...state,
        ...history,
        presetId: preset.id,
        modules: preset.modules,
        materials: preset.materials,
        activeLevel: 0,
        sliceUpperLevels: false,
        toast: `Preset "${preset.label}" dimuat.`,
      };
    }
    case 'IMPORT_BLUEPRINT': {
      const history = pushHistory(state);
      return {
        ...state,
        ...history,
        modules: action.modules,
        materials: action.materials,
        toast: `Blueprint "${action.name}" berhasil dimuat.`,
      };
    }
    case 'UNDO': {
      if (state.past.length === 0) return state;
      const prev = state.past[state.past.length - 1];
      return {
        ...state,
        past: state.past.slice(0, -1),
        future: [{ modules: state.modules, materials: state.materials }, ...state.future.slice(0, MAX_HISTORY - 1)],
        modules: prev.modules,
        materials: prev.materials,
      };
    }
    case 'REDO': {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      return {
        ...state,
        past: [...state.past.slice(-(MAX_HISTORY - 1)), { modules: state.modules, materials: state.materials }],
        future: state.future.slice(1),
        modules: next.modules,
        materials: next.materials,
      };
    }
    case 'CLEAR_TOAST':
      return { ...state, toast: null };
  }
}

export function useBuilderStore() {
  const [state, dispatch] = useReducer(reducer, undefined, createInitialState);

  // Autosave to localStorage whenever blueprint changes
  useEffect(() => {
    saveBlueprintToStorage(state.presetId, state.materials, state.modules);
  }, [state.presetId, state.materials, state.modules]);

  // Auto-dismiss transient toast feedback
  useEffect(() => {
    if (!state.toast) return;
    const timer = window.setTimeout(() => dispatch({ type: 'CLEAR_TOAST' }), 2400);
    return () => window.clearTimeout(timer);
  }, [state.toast]);

  const setTool = useCallback((tool: ToolMode) => dispatch({ type: 'SET_TOOL', tool }), []);
  const setModule = useCallback((moduleId: ModuleId) => dispatch({ type: 'SET_MODULE', moduleId }), []);
  const setLevel = useCallback((level: LevelIndex) => dispatch({ type: 'SET_LEVEL', level }), []);
  const rotate = useCallback(() => dispatch({ type: 'ROTATE' }), []);
  const toggleAutoPosts = useCallback(() => dispatch({ type: 'TOGGLE_AUTO_POSTS' }), []);
  const toggleSliceUpper = useCallback(() => dispatch({ type: 'TOGGLE_SLICE_UPPER' }), []);
  const setMaterial = useCallback(
    (channel: MaterialChannel, value: MaterialPalette[MaterialChannel]) =>
      dispatch({ type: 'SET_MATERIAL', channel, value }),
    []
  );
  const setPaintChannel = useCallback((channel: MaterialChannel) => dispatch({ type: 'SET_PAINT_CHANNEL', channel }), []);
  const placeModule = useCallback((slot: GridSlot) => dispatch({ type: 'PLACE_MODULE', slot }), []);
  const deleteModule = useCallback((key: string) => dispatch({ type: 'DELETE_MODULE', key }), []);
  const paintModule = useCallback((key: string) => dispatch({ type: 'PAINT_MODULE', key }), []);
  const applyFacadeExterior = useCallback(
    (facadeId: ModuleId) => dispatch({ type: 'APPLY_FACADE_EXTERIOR', facadeId }),
    []
  );
  const clearFacades = useCallback(() => dispatch({ type: 'CLEAR_FACADES' }), []);
  const loadPreset = useCallback((presetId: PresetId) => dispatch({ type: 'LOAD_PRESET', presetId }), []);
  const importBlueprint = useCallback(
    (name: string, materials: MaterialPalette, modules: PlacedModule[]) =>
      dispatch({ type: 'IMPORT_BLUEPRINT', name, materials, modules }),
    []
  );
  const undo = useCallback(() => dispatch({ type: 'UNDO' }), []);
  const redo = useCallback(() => dispatch({ type: 'REDO' }), []);

  return {
    state,
    actions: {
      setTool,
      setModule,
      setLevel,
      rotate,
      toggleAutoPosts,
      toggleSliceUpper,
      setMaterial,
      setPaintChannel,
      placeModule,
      deleteModule,
      paintModule,
      applyFacadeExterior,
      clearFacades,
      loadPreset,
      importBlueprint,
      undo,
      redo,
    },
  };
}
