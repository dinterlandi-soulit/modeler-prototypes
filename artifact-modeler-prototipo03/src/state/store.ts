import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  Connection,
  DirectMapping,
  Layer,
  Mapping,
  NodeRef,
  Origin,
  Process,
  Table,
} from '@/types/process'
import {
  createEmptyProcess,
  createStubConnection,
  createStubOrigin,
  createStubTable,
  nodeRefEquals,
} from '@/types/process'

// ─── Tipos de selección ──────────────────────────────────────────────────────

export type SelectedNode =
  | { kind: 'origin'; id: number }
  | { kind: 'table'; layer: Layer; id: number }

export type Selection =
  | { type: 'node'; node: SelectedNode }
  | { type: 'connection'; id: number }
  | null

// ─── Tipo del store ──────────────────────────────────────────────────────────

type ProcessState = {
  process: Process
  selected: Selection

  setProcess: (p: Process) => void
  resetProcess: () => void

  // Selección
  selectNode: (node: SelectedNode | null) => void
  selectConnection: (id: number | null) => void
  clearSelection: () => void

  // Origins
  addOrigin: () => number
  removeOrigin: (id: number) => void
  updateOrigin: (id: number, updater: (o: Origin) => Origin) => void

  // Tables
  addTable: (layer: Layer) => number
  removeTable: (layer: Layer, id: number) => void
  updateTable: (
    layer: Layer,
    id: number,
    updater: (t: Table) => Table,
  ) => void

  // Connections
  addConnection: (from: NodeRef, to: NodeRef) => number | null
  removeConnection: (id: number) => void
  updateConnection: (
    id: number,
    updater: (c: Connection) => Connection,
  ) => void

  // Mappings (operan sobre una connection)
  addMapping: (connectionId: number) => number | null
  removeMapping: (connectionId: number, mappingId: number) => void
  updateMapping: (
    connectionId: number,
    mappingId: number,
    updater: (m: Mapping) => Mapping,
  ) => void
  insertMapping: (
    connectionId: number,
    mapping: Mapping,
    index: number,
  ) => void
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const todayISO = () => new Date().toISOString().slice(0, 10)

const nextId = (items: { id: number }[]) =>
  items.reduce((max, s) => Math.max(max, s.id), 0) + 1

function isSelectedConnection(sel: Selection, id: number) {
  return sel?.type === 'connection' && sel.id === id
}

function isSelectedNode(sel: Selection, node: NodeRef) {
  if (sel?.type !== 'node') return false
  if (sel.node.kind !== node.kind) return false
  if (sel.node.kind === 'origin' && node.kind === 'origin')
    return sel.node.id === node.id
  if (sel.node.kind === 'table' && node.kind === 'table')
    return sel.node.layer === node.layer && sel.node.id === node.id
  return false
}

/**
 * Determina la layer destino válida para una conexión dada la layer del nodo
 * source. Reglas de capa válidas (dirección):
 *   origin → bronze
 *   bronze → silver
 *   silver → gold
 *   silver → silver (cadenas intra-Silver)
 *   gold → gold (cadenas intra-Gold)
 */
export function isValidConnection(from: NodeRef, to: NodeRef): boolean {
  if (nodeRefEquals(from, to)) return false
  if (to.kind === 'origin') return false
  if (from.kind === 'origin') return to.kind === 'table' && to.layer === 'bronze'
  // both tables
  if (from.kind === 'table' && to.kind === 'table') {
    const order: Record<Layer, number> = { bronze: 0, silver: 1, gold: 2 }
    const a = order[from.layer]
    const b = order[to.layer]
    if (b < a) return false
    // bronze→bronze no permitido
    if (from.layer === 'bronze' && to.layer === 'bronze') return false
    return true
  }
  return false
}

// ─── Store ───────────────────────────────────────────────────────────────────

export const useProcessStore = create<ProcessState>()(
  persist(
    (set, get) => ({
      process: createEmptyProcess(),
      selected: null,

      setProcess: (p) => set({ process: { ...p, lastUpdate: todayISO() } }),

      resetProcess: () =>
        set({ process: createEmptyProcess(), selected: null }),

      selectNode: (node) =>
        set({ selected: node ? { type: 'node', node } : null }),

      selectConnection: (id) =>
        set({ selected: id === null ? null : { type: 'connection', id } }),

      clearSelection: () => set({ selected: null }),

      // ─── Origins ─────────────────────────────────────────────────────────

      addOrigin: () => {
        const id = nextId(get().process.origins)
        const origin = createStubOrigin(id)
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            origins: [...state.process.origins, origin],
          },
          selected: { type: 'node', node: { kind: 'origin', id } },
        }))
        return id
      },

      removeOrigin: (id) =>
        set((state) => {
          const origins = state.process.origins.filter((o) => o.id !== id)
          const connections = state.process.connections.filter(
            (c) =>
              !(c.from.kind === 'origin' && c.from.id === id) &&
              !(c.to.kind === 'origin' && c.to.id === id),
          )
          const sel = isSelectedNode(state.selected, { kind: 'origin', id })
            ? null
            : state.selected
          return {
            process: {
              ...state.process,
              lastUpdate: todayISO(),
              origins,
              connections,
            },
            selected: sel,
          }
        }),

      updateOrigin: (id, updater) =>
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            origins: state.process.origins.map((o) =>
              o.id === id ? updater(o) : o,
            ),
          },
        })),

      // ─── Tables ──────────────────────────────────────────────────────────

      addTable: (layer) => {
        const id = nextId(get().process.tables[layer])
        const table = createStubTable(id)
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            tables: {
              ...state.process.tables,
              [layer]: [...state.process.tables[layer], table],
            },
          },
          selected: { type: 'node', node: { kind: 'table', layer, id } },
        }))
        return id
      },

      removeTable: (layer, id) =>
        set((state) => {
          const tables = {
            ...state.process.tables,
            [layer]: state.process.tables[layer].filter((t) => t.id !== id),
          }
          const connections = state.process.connections.filter(
            (c) =>
              !(c.from.kind === 'table' && c.from.layer === layer && c.from.id === id) &&
              !(c.to.kind === 'table' && c.to.layer === layer && c.to.id === id),
          )
          const sel = isSelectedNode(state.selected, { kind: 'table', layer, id })
            ? null
            : state.selected
          return {
            process: {
              ...state.process,
              lastUpdate: todayISO(),
              tables,
              connections,
            },
            selected: sel,
          }
        }),

      updateTable: (layer, id, updater) =>
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            tables: {
              ...state.process.tables,
              [layer]: state.process.tables[layer].map((t) =>
                t.id === id ? updater(t) : t,
              ),
            },
          },
        })),

      // ─── Connections ─────────────────────────────────────────────────────

      addConnection: (from, to) => {
        if (!isValidConnection(from, to)) return null
        // Evitar duplicados.
        const existing = get().process.connections.find(
          (c) => nodeRefEquals(c.from, from) && nodeRefEquals(c.to, to),
        )
        if (existing) return existing.id

        const id = nextId(get().process.connections)
        const conn = createStubConnection(id, from, to)
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            connections: [...state.process.connections, conn],
          },
          selected: { type: 'connection', id },
        }))
        return id
      },

      removeConnection: (id) =>
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            connections: state.process.connections.filter((c) => c.id !== id),
          },
          selected: isSelectedConnection(state.selected, id)
            ? null
            : state.selected,
        })),

      updateConnection: (id, updater) =>
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            connections: state.process.connections.map((c) =>
              c.id === id ? updater(c) : c,
            ),
          },
        })),

      // ─── Mappings (sobre una connection) ─────────────────────────────────

      addMapping: (connectionId) => {
        let newId: number | null = null
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            connections: state.process.connections.map((c) => {
              if (c.id !== connectionId) return c
              newId = nextId(c.mappings)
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
              return { ...c, mappings: [...c.mappings, stub] }
            }),
          },
        }))
        return newId
      },

      removeMapping: (connectionId, mappingId) =>
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            connections: state.process.connections.map((c) =>
              c.id === connectionId
                ? { ...c, mappings: c.mappings.filter((m) => m.id !== mappingId) }
                : c,
            ),
          },
        })),

      updateMapping: (connectionId, mappingId, updater) =>
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            connections: state.process.connections.map((c) =>
              c.id === connectionId
                ? {
                    ...c,
                    mappings: c.mappings.map((m) =>
                      m.id === mappingId ? updater(m) : m,
                    ),
                  }
                : c,
            ),
          },
        })),

      insertMapping: (connectionId, mapping, index) =>
        set((state) => ({
          process: {
            ...state.process,
            lastUpdate: todayISO(),
            connections: state.process.connections.map((c) =>
              c.id === connectionId
                ? {
                    ...c,
                    mappings: [
                      ...c.mappings.slice(0, index),
                      mapping,
                      ...c.mappings.slice(index),
                    ],
                  }
                : c,
            ),
          },
        })),
    }),
    {
      name: 'artifact-modeler-prototipo03:process',
      version: 1,
      partialize: (state) =>
        ({ process: state.process }) as Pick<ProcessState, 'process'>,
    },
  ),
)
