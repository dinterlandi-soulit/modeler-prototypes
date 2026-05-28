import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { produce } from 'immer';
import {
  type Process,
  type Step,
  type Mapping,
  type StageKind,
  emptyStep,
  emptyMapping,
} from '@/domain/types';

interface HistoryEntry {
  proc: Process;
}

interface ProcessState {
  proc: Process | null;
  activeStepId: string | null;
  history: HistoryEntry[];
  future: HistoryEntry[];

  setProcess: (p: Process | null) => void;
  setActiveStep: (id: string | null) => void;

  addStep: (stage: StageKind) => void;
  removeStep: (id: string) => void;
  renameStep: (id: string, name: string) => void;
  reorderStep: (id: string, newIndex: number) => void;

  updateStep: (id: string, mut: (s: Step) => void) => void;
  addMapping: (stepId: string) => void;
  updateMapping: (stepId: string, mappingId: string, mut: (m: Mapping) => void) => void;
  removeMapping: (stepId: string, mappingId: string) => void;

  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

function snapshot(p: Process | null): HistoryEntry | null {
  if (!p) return null;
  return { proc: JSON.parse(JSON.stringify(p)) as Process };
}

const HISTORY_LIMIT = 50;

export const useProcessStore = create<ProcessState>()(
  persist(
    (set, get) => ({
      proc: null,
      activeStepId: null,
      history: [],
      future: [],

      setProcess: (p) =>
        set({
          proc: p,
          activeStepId: p?.steps[0]?.id ?? null,
          history: [],
          future: [],
        }),

      setActiveStep: (id) => set({ activeStepId: id }),

      addStep: (stage) =>
        commit(set, get, (draft) => {
          const idx = draft.steps.length + 1;
          const step = emptyStep(stage, `${stage}_step_${idx}`);
          draft.steps.push(step);
          return { activeStepId: step.id };
        }),

      removeStep: (id) =>
        commit(set, get, (draft) => {
          const before = draft.steps.findIndex((s) => s.id === id);
          draft.steps = draft.steps.filter((s) => s.id !== id);
          const next =
            draft.steps[Math.max(0, Math.min(before, draft.steps.length - 1))]?.id ?? null;
          return { activeStepId: next };
        }),

      renameStep: (id, name) =>
        commit(set, get, (draft) => {
          const step = draft.steps.find((s) => s.id === id);
          if (step) step.name = name;
        }),

      reorderStep: (id, newIndex) =>
        commit(set, get, (draft) => {
          const idx = draft.steps.findIndex((s) => s.id === id);
          if (idx < 0) return;
          const [step] = draft.steps.splice(idx, 1);
          draft.steps.splice(newIndex, 0, step);
        }),

      updateStep: (id, mut) =>
        commit(set, get, (draft) => {
          const step = draft.steps.find((s) => s.id === id);
          if (step) mut(step);
        }),

      addMapping: (stepId) =>
        commit(set, get, (draft) => {
          const step = draft.steps.find((s) => s.id === stepId);
          if (step) step.mappings.push(emptyMapping());
        }),

      updateMapping: (stepId, mappingId, mut) =>
        commit(set, get, (draft) => {
          const step = draft.steps.find((s) => s.id === stepId);
          const m = step?.mappings.find((mm) => mm.id === mappingId);
          if (m) mut(m);
        }),

      removeMapping: (stepId, mappingId) =>
        commit(set, get, (draft) => {
          const step = draft.steps.find((s) => s.id === stepId);
          if (step) step.mappings = step.mappings.filter((m) => m.id !== mappingId);
        }),

      undo: () => {
        const { history, future, proc } = get();
        if (history.length === 0 || !proc) return;
        const prev = history[history.length - 1];
        set({
          proc: prev.proc,
          history: history.slice(0, -1),
          future: [...future, snapshot(proc)!].slice(-HISTORY_LIMIT),
        });
      },
      redo: () => {
        const { history, future, proc } = get();
        if (future.length === 0 || !proc) return;
        const next = future[future.length - 1];
        set({
          proc: next.proc,
          future: future.slice(0, -1),
          history: [...history, snapshot(proc)!].slice(-HISTORY_LIMIT),
        });
      },
      canUndo: () => get().history.length > 0,
      canRedo: () => get().future.length > 0,
    }),
    {
      name: 'artifact-modeler-prototipo06:process',
      partialize: (s) => ({ proc: s.proc, activeStepId: s.activeStepId }),
    },
  ),
);

// Helper que aplica una mutación immer al proceso y registra la entrada en undo-history.
// El mutator puede opcionalmente devolver patches extra para el state top-level (ej. activeStepId).
function commit(
  set: (partial: Partial<ProcessState>) => void,
  get: () => ProcessState,
  mut: (draft: Process) => void | Partial<Pick<ProcessState, 'activeStepId'>>,
) {
  const { proc, history } = get();
  if (!proc) return;
  let extras: Partial<Pick<ProcessState, 'activeStepId'>> = {};
  const next = produce(proc, (draft) => {
    const ret = mut(draft);
    if (ret) extras = ret;
  });
  if (next === proc) return;
  const prevSnap = snapshot(proc);
  set({
    proc: next,
    history: prevSnap ? [...history, prevSnap].slice(-HISTORY_LIMIT) : history,
    future: [],
    ...extras,
  });
}
