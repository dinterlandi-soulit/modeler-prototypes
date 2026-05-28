import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Theme = 'light' | 'dark';

interface UiState {
  theme: Theme;
  sqlPanelOpen: boolean;
  sqlPanelWidth: number;
  schemasCollapsed: boolean;

  toggleTheme: () => void;
  setTheme: (t: Theme) => void;
  toggleSqlPanel: () => void;
  setSqlPanelOpen: (open: boolean) => void;
  setSqlPanelWidth: (w: number) => void;
  toggleSchemasCollapsed: () => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      sqlPanelOpen: true,
      sqlPanelWidth: 480,
      schemasCollapsed: false,

      toggleTheme: () => {
        const next: Theme = get().theme === 'light' ? 'dark' : 'light';
        set({ theme: next });
        applyTheme(next);
      },
      setTheme: (t) => {
        set({ theme: t });
        applyTheme(t);
      },
      toggleSqlPanel: () => set({ sqlPanelOpen: !get().sqlPanelOpen }),
      setSqlPanelOpen: (open) => set({ sqlPanelOpen: open }),
      setSqlPanelWidth: (w) => set({ sqlPanelWidth: Math.max(280, Math.min(900, w)) }),
      toggleSchemasCollapsed: () => set({ schemasCollapsed: !get().schemasCollapsed }),
    }),
    {
      name: 'artifact-modeler-prototipo06:ui',
      onRehydrateStorage: () => (state) => {
        if (state) applyTheme(state.theme);
      },
    },
  ),
);

function applyTheme(t: Theme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (t === 'dark') root.classList.add('dark');
  else root.classList.remove('dark');
}
