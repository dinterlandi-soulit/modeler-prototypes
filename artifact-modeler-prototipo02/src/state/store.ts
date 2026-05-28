import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  BronzeStep,
  DirectMapping,
  Layer,
  Mapping,
  NonBronzeStep,
  Process,
} from '@/types/process'
import { createEmptyProcess } from '@/types/process'

type SelectedStep = { layer: Layer; id: number } | null

type ProcessState = {
  process: Process
  selected: SelectedStep
  setProcess: (p: Process) => void
  resetProcess: () => void
  addStep: (layer: Layer) => void
  removeStep: (layer: Layer, id: number) => void
  selectStep: (sel: SelectedStep) => void
  updateBronzeStep: (id: number, updater: (step: BronzeStep) => BronzeStep) => void
  updateNonBronzeStep: (
    layer: 'silver' | 'gold',
    id: number,
    updater: (step: NonBronzeStep) => NonBronzeStep,
  ) => void
  addMapping: (layer: Layer, stepId: number) => number | null
  removeMapping: (layer: Layer, stepId: number, mappingId: number) => void
  updateMapping: (
    layer: Layer,
    stepId: number,
    mappingId: number,
    updater: (m: Mapping) => Mapping,
  ) => void
  insertMapping: (
    layer: Layer,
    stepId: number,
    mapping: Mapping,
    index: number,
  ) => void
}

const todayISO = () => new Date().toISOString().slice(0, 10)

const nextId = (steps: { id: number }[]) =>
  steps.reduce((max, s) => Math.max(max, s.id), 0) + 1

function createStubBronzeStep(id: number): BronzeStep {
  return {
    id,
    source: {
      name: '',
      system: '',
      description: '',
      contact: '',
      type: 'TEXT',
      text: {
        server: '',
        path: '',
        file: '',
        fileType: 'TXT',
        recordType: 'Fixed Width',
        headerLines: 0,
        footerLines: 0,
        containsFieldTitles: false,
        frequency: '',
      },
    },
    destination: { schema: '', table: '' },
    mappings: [],
    before: [],
  }
}

function createStubNonBronzeStep(id: number): NonBronzeStep {
  return {
    id,
    source: { schema: '', table: '' },
    destination: { schema: '', table: '' },
    mappings: [],
    before: [],
  }
}

export const useProcessStore = create<ProcessState>()(
  persist(
    (set) => ({
      process: createEmptyProcess(),
      selected: null,

      setProcess: (p) => set({ process: { ...p, lastUpdate: todayISO() } }),

      resetProcess: () =>
        set({ process: createEmptyProcess(), selected: null }),

      addStep: (layer) =>
        set((state) => {
          const list = state.process.stages[layer]
          const id = nextId(list)
          const stub =
            layer === 'bronze'
              ? createStubBronzeStep(id)
              : createStubNonBronzeStep(id)
          return {
            process: {
              ...state.process,
              lastUpdate: todayISO(),
              stages: {
                ...state.process.stages,
                [layer]: [...list, stub],
              },
            },
            selected: { layer, id },
          }
        }),

      removeStep: (layer, id) =>
        set((state) => {
          const list = state.process.stages[layer].filter((s) => s.id !== id)
          const wasSelected =
            state.selected?.layer === layer && state.selected.id === id
          return {
            process: {
              ...state.process,
              lastUpdate: todayISO(),
              stages: { ...state.process.stages, [layer]: list },
            },
            selected: wasSelected ? null : state.selected,
          }
        }),

      selectStep: (sel) => set({ selected: sel }),

      updateBronzeStep: (id, updater) =>
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            stages: {
              ...state.process.stages,
              bronze: state.process.stages.bronze.map((s) =>
                s.id === id ? updater(s) : s,
              ),
            },
          },
        })),

      updateNonBronzeStep: (layer, id, updater) =>
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            stages: {
              ...state.process.stages,
              [layer]: state.process.stages[layer].map((s) =>
                s.id === id ? updater(s) : s,
              ),
            },
          },
        })),

      addMapping: (layer, stepId) => {
        let newId: number | null = null
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            stages: {
              ...state.process.stages,
              [layer]: state.process.stages[layer].map((s) => {
                if (s.id !== stepId) return s
                newId = nextId(s.mappings)
                const stub: DirectMapping = {
                  id: newId,
                  type: 'DIRECT_MAPPING',
                  source: { field: '', type: '' },
                  destination: {
                    field: '',
                    type: '',
                    nullable: true,
                    isKey: false,
                  },
                }
                return { ...s, mappings: [...s.mappings, stub] }
              }),
            },
          },
        }))
        return newId
      },

      removeMapping: (layer, stepId, mappingId) =>
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            stages: {
              ...state.process.stages,
              [layer]: state.process.stages[layer].map((s) =>
                s.id === stepId
                  ? {
                      ...s,
                      mappings: s.mappings.filter((m) => m.id !== mappingId),
                    }
                  : s,
              ),
            },
          },
        })),

      updateMapping: (layer, stepId, mappingId, updater) =>
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            stages: {
              ...state.process.stages,
              [layer]: state.process.stages[layer].map((s) =>
                s.id === stepId
                  ? {
                      ...s,
                      mappings: s.mappings.map((m) =>
                        m.id === mappingId ? updater(m) : m,
                      ),
                    }
                  : s,
              ),
            },
          },
        })),

      insertMapping: (layer, stepId, mapping, index) =>
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            stages: {
              ...state.process.stages,
              [layer]: state.process.stages[layer].map((s) =>
                s.id === stepId
                  ? {
                      ...s,
                      mappings: [
                        ...s.mappings.slice(0, index),
                        mapping,
                        ...s.mappings.slice(index),
                      ],
                    }
                  : s,
              ),
            },
          },
        })),
    }),
    {
      name: 'artifact-modeler:process',
      version: 1,
      // No persistimos la selección (ephemeral UI state).
      partialize: (state) => ({ process: state.process }) as Pick<
        ProcessState,
        'process'
      >,
    },
  ),
)
