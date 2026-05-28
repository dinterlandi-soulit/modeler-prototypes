import { create } from 'zustand';
import { produce, type Draft } from 'immer';
import type {
  Process,
  StageKey,
  BronzeStep,
  SilverGoldStep,
  Mapping,
  Before,
} from '../schema/process';
import { emptyProcess, ProcessSchema } from '../schema/process';
import { loadProcessRaw, saveProcessRaw, clearProcessRaw } from '../utils/localStorage';

type StepOf<S extends StageKey> = S extends 'bronze' ? BronzeStep : SilverGoldStep;

interface ProcessState {
  process: Process;
  isDirty: boolean;

  // top-level
  replaceProcess: (next: Process) => void;
  resetProcess: () => void;
  updateProcessMeta: (updater: (draft: Draft<Process>) => void) => void;

  // steps
  addStep: (stage: StageKey) => number; // returns id
  deleteStep: (stage: StageKey, stepId: number) => void;
  updateStep: <S extends StageKey>(
    stage: S,
    stepId: number,
    updater: (draft: Draft<StepOf<S>>) => void,
  ) => void;

  // mappings
  addMapping: (stage: StageKey, stepId: number) => number;
  deleteMapping: (stage: StageKey, stepId: number, mappingId: number) => void;
  updateMapping: (
    stage: StageKey,
    stepId: number,
    mappingId: number,
    updater: (draft: Draft<Mapping>) => void,
  ) => void;

  // before
  addBefore: (stage: StageKey, stepId: number) => number;
  deleteBefore: (stage: StageKey, stepId: number, beforeId: number) => void;
  updateBefore: (
    stage: StageKey,
    stepId: number,
    beforeId: number,
    updater: (draft: Draft<Before>) => void,
  ) => void;
}

function nextId<T extends { id: number }>(arr: ReadonlyArray<T>): number {
  return arr.length === 0 ? 1 : Math.max(...arr.map((x) => x.id)) + 1;
}

function tryHydrate(): Process {
  const raw = loadProcessRaw();
  if (raw == null) return emptyProcess();
  const parsed = ProcessSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  // localStorage corrupto o shape obsoleto — descartar
  console.warn('localStorage del proceso no pasó validación, se descarta', parsed.error);
  clearProcessRaw();
  return emptyProcess();
}

function persist(state: Process) {
  saveProcessRaw(state);
}

export const useProcessStore = create<ProcessState>((set, get) => ({
  process: tryHydrate(),
  isDirty: false,

  replaceProcess: (next) => {
    set({ process: next, isDirty: false });
    persist(next);
  },

  resetProcess: () => {
    const next = emptyProcess();
    set({ process: next, isDirty: false });
    clearProcessRaw();
  },

  updateProcessMeta: (updater) => {
    const next = produce(get().process, updater);
    set({ process: next, isDirty: true });
    persist(next);
  },

  addStep: (stage) => {
    let newId = 0;
    const next = produce(get().process, (d) => {
      const arr = d.stages[stage] as { id: number }[];
      newId = nextId(arr);
      if (stage === 'bronze') {
        (d.stages.bronze as Draft<BronzeStep>[]).push({
          id: newId,
          source: { name: '', type: 'TEXT' },
          destination: { schema: '', table: '' },
          mappings: [],
          before: [],
        });
      } else {
        (d.stages[stage] as Draft<SilverGoldStep>[]).push({
          id: newId,
          source: { schema: '', table: '' },
          destination: { schema: '', table: '' },
          mappings: [],
          before: [],
        });
      }
    });
    set({ process: next, isDirty: true });
    persist(next);
    return newId;
  },

  deleteStep: (stage, stepId) => {
    const next = produce(get().process, (d) => {
      const arr = d.stages[stage] as { id: number }[];
      const idx = arr.findIndex((s) => s.id === stepId);
      if (idx >= 0) arr.splice(idx, 1);
    });
    set({ process: next, isDirty: true });
    persist(next);
  },

  updateStep: (stage, stepId, updater) => {
    const next = produce(get().process, (d) => {
      const arr = d.stages[stage] as { id: number }[];
      const step = arr.find((s) => s.id === stepId);
      if (step) (updater as (s: unknown) => void)(step);
    });
    set({ process: next, isDirty: true });
    persist(next);
  },

  addMapping: (stage, stepId) => {
    let newId = 0;
    const next = produce(get().process, (d) => {
      const step = d.stages[stage].find((s) => s.id === stepId);
      if (!step) return;
      newId = nextId(step.mappings);
      step.mappings.push({
        id: newId,
        type: 'DIRECT_MAPPING',
        destination: { field: '' },
      });
    });
    set({ process: next, isDirty: true });
    persist(next);
    return newId;
  },

  deleteMapping: (stage, stepId, mappingId) => {
    const next = produce(get().process, (d) => {
      const step = d.stages[stage].find((s) => s.id === stepId);
      if (!step) return;
      step.mappings = step.mappings.filter((m) => m.id !== mappingId);
    });
    set({ process: next, isDirty: true });
    persist(next);
  },

  updateMapping: (stage, stepId, mappingId, updater) => {
    const next = produce(get().process, (d) => {
      const step = d.stages[stage].find((s) => s.id === stepId);
      if (!step) return;
      const m = step.mappings.find((x) => x.id === mappingId);
      if (m) updater(m);
    });
    set({ process: next, isDirty: true });
    persist(next);
  },

  addBefore: (stage, stepId) => {
    let newId = 0;
    const next = produce(get().process, (d) => {
      const step = d.stages[stage].find((s) => s.id === stepId);
      if (!step) return;
      newId = nextId(step.before);
      step.before.push({ id: newId, description: '', sql: '' });
    });
    set({ process: next, isDirty: true });
    persist(next);
    return newId;
  },

  deleteBefore: (stage, stepId, beforeId) => {
    const next = produce(get().process, (d) => {
      const step = d.stages[stage].find((s) => s.id === stepId);
      if (!step) return;
      step.before = step.before.filter((b) => b.id !== beforeId);
    });
    set({ process: next, isDirty: true });
    persist(next);
  },

  updateBefore: (stage, stepId, beforeId, updater) => {
    const next = produce(get().process, (d) => {
      const step = d.stages[stage].find((s) => s.id === stepId);
      if (!step) return;
      const b = step.before.find((x) => x.id === beforeId);
      if (b) updater(b);
    });
    set({ process: next, isDirty: true });
    persist(next);
  },
}));
