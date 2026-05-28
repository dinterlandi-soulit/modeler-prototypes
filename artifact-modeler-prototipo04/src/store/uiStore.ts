import { create } from 'zustand';
import type { StageKey } from '../schema/process';
import { loadThemeMode, saveThemeMode } from '../utils/localStorage';

export type Selection =
  | { kind: 'process' }
  | { kind: 'stage'; stage: StageKey }
  | { kind: 'step'; stage: StageKey; stepId: number }
  | { kind: 'source'; stage: StageKey; stepId: number }
  | { kind: 'destination'; stage: StageKey; stepId: number }
  | { kind: 'mappings'; stage: StageKey; stepId: number }
  | { kind: 'mapping'; stage: StageKey; stepId: number; mappingId: number }
  | { kind: 'before'; stage: StageKey; stepId: number }
  | null;

export type DialogKind = 'import' | 'export' | 'confirmReset' | null;

interface UiState {
  themeMode: 'dark' | 'light';
  toggleTheme: () => void;

  selection: Selection;
  setSelection: (s: Selection) => void;

  expandedNodes: string[];
  setExpanded: (ids: string[]) => void;

  dialog: DialogKind;
  openDialog: (k: Exclude<DialogKind, null>) => void;
  closeDialog: () => void;

  showErrorsPanel: boolean;
  toggleErrorsPanel: () => void;
}

export const useUiStore = create<UiState>((set, get) => ({
  themeMode: loadThemeMode(),
  toggleTheme: () => {
    const next = get().themeMode === 'dark' ? 'light' : 'dark';
    saveThemeMode(next);
    set({ themeMode: next });
  },

  selection: { kind: 'process' },
  setSelection: (s) => set({ selection: s }),

  expandedNodes: ['process', 'stage:bronze', 'stage:silver', 'stage:gold'],
  setExpanded: (ids) => set({ expandedNodes: ids }),

  dialog: null,
  openDialog: (k) => set({ dialog: k }),
  closeDialog: () => set({ dialog: null }),

  showErrorsPanel: false,
  toggleErrorsPanel: () => set((s) => ({ showErrorsPanel: !s.showErrorsPanel })),
}));
