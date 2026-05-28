import dagre from '@dagrejs/dagre'
import type { Edge, Node } from '@xyflow/react'
import type {
  Connection,
  Layer,
  NodeRef,
  Origin,
  Process,
  Table,
} from '@/types/process'
import { nodeRefKey } from '@/types/process'

/**
 * Layout transpuesto con auto-layout vía dagre (prototipo03).
 *
 * Cambios respecto de prototipo02:
 *   - Se agregó el lane "Origen" como primer lane.
 *   - Los nodos del DAG son Origen o Table (no más Step).
 *   - Las edges provienen de Connection[] (no se derivan por matching).
 */

export type LaneKind = 'origin' | Layer

const LANES: LaneKind[] = ['origin', 'bronze', 'silver', 'gold']
const LANE_INDEX: Record<LaneKind, number> = {
  origin: 0,
  bronze: 1,
  silver: 2,
  gold: 3,
}

const LANE_WIDTH = 560
const INNER_PADDING_X = 20

export const STEP_NODE_WIDTH = 200
export const STEP_NODE_HEIGHT = 100
export const LANE_HEADER_WIDTH = LANE_WIDTH - 2 * INNER_PADDING_X

const LANE_LABEL_Y = 20
const STEP_TOP_Y = 80
const DAGRE_NODE_SEP = 28

const laneLeft = (lane: LaneKind) => LANE_INDEX[lane] * LANE_WIDTH
const laneCenter = (lane: LaneKind) => laneLeft(lane) + LANE_WIDTH / 2
const stepX = (lane: LaneKind) => laneCenter(lane) - STEP_NODE_WIDTH / 2
const labelX = (lane: LaneKind) => laneLeft(lane) + INNER_PADDING_X
const dividerX = (rightOfLane: LaneKind) => LANE_INDEX[rightOfLane] * LANE_WIDTH

// ─── Data types por tipo de nodo ─────────────────────────────────────────────

export type OriginNodeData = {
  origin: Origin
}

export type TableNodeData = {
  layer: Layer
  table: Table
}

export type LaneLabelNodeData = {
  lane: LaneKind
}

export type AddNodeData = {
  lane: LaneKind
}

export type DividerNodeData = {
  height: number
}

export type DagNode =
  | Node<OriginNodeData, 'origin'>
  | Node<TableNodeData, 'table'>
  | Node<LaneLabelNodeData, 'laneLabel'>
  | Node<AddNodeData, 'addNode'>
  | Node<DividerNodeData, 'divider'>

// ─── Helpers de key del grafo dagre y React Flow ─────────────────────────────

function dagreOriginKey(id: number) {
  return `origin:${id}`
}

function dagreTableKey(layer: Layer, id: number) {
  return `table:${layer}:${id}`
}

export function rfNodeIdForRef(ref: NodeRef): string {
  return nodeRefKey(ref)
}

function nodeLane(nodeId: string): LaneKind | null {
  const parts = nodeId.split(':')
  if (parts[0] === 'origin') return 'origin'
  if (parts[0] === 'table') {
    const layer = parts[1] as Layer
    if (layer === 'bronze' || layer === 'silver' || layer === 'gold') return layer
  }
  return null
}

function isCrossLaneEdge(edge: Edge): boolean {
  const s = nodeLane(edge.source)
  const t = nodeLane(edge.target)
  return s !== null && t !== null && s !== t
}

// ─── Dagre layout ────────────────────────────────────────────────────────────

function runDagre(process: Process, edges: Edge[]) {
  const g = new dagre.graphlib.Graph()
  g.setGraph({
    rankdir: 'LR',
    nodesep: DAGRE_NODE_SEP,
    ranksep: 200,
    marginx: 0,
    marginy: 0,
  })
  g.setDefaultEdgeLabel(() => ({}))

  for (const o of process.origins) {
    g.setNode(dagreOriginKey(o.id), {
      width: STEP_NODE_WIDTH,
      height: STEP_NODE_HEIGHT,
    })
  }
  for (const layer of ['bronze', 'silver', 'gold'] as Layer[]) {
    for (const t of process.tables[layer]) {
      g.setNode(dagreTableKey(layer, t.id), {
        width: STEP_NODE_WIDTH,
        height: STEP_NODE_HEIGHT,
      })
    }
  }

  for (const e of edges) {
    if (!isCrossLaneEdge(e)) continue
    if (g.hasNode(e.source) && g.hasNode(e.target)) {
      g.setEdge(e.source, e.target)
    }
  }

  dagre.layout(g)
  return g
}

// ─── Compute nodes / edges ───────────────────────────────────────────────────

export function computeNodes(process: Process): DagNode[] {
  const edges = computeEdges(process.connections)
  const g = runDagre(process, edges)

  let minY = Number.POSITIVE_INFINITY
  let maxY = 0
  for (const id of g.nodes()) {
    const n = g.node(id)
    if (!n) continue
    const top = n.y - STEP_NODE_HEIGHT / 2
    const bottom = n.y + STEP_NODE_HEIGHT / 2
    if (top < minY) minY = top
    if (bottom > maxY) maxY = bottom
  }
  if (!Number.isFinite(minY)) minY = 0
  const yOffset = STEP_TOP_Y - minY

  const contentHeight = Math.max(maxY + yOffset + 160, 400)

  const nodes: DagNode[] = []

  // Dividers en las fronteras entre lanes.
  for (let i = 0; i < LANES.length - 1; i++) {
    const right = LANES[i + 1]!
    nodes.push({
      id: `divider:${LANES[i]}-${right}`,
      type: 'divider',
      data: { height: contentHeight },
      position: { x: dividerX(right), y: 0 },
      draggable: false,
      selectable: false,
      zIndex: -1,
    })
  }

  for (const lane of LANES) {
    const stepXForLane = stepX(lane)

    nodes.push({
      id: `lane:${lane}`,
      type: 'laneLabel',
      data: { lane },
      position: { x: labelX(lane), y: LANE_LABEL_Y },
      draggable: false,
      selectable: false,
    })

    let bottomYInLane = STEP_TOP_Y - STEP_NODE_HEIGHT

    if (lane === 'origin') {
      for (const o of process.origins) {
        const dn = g.node(dagreOriginKey(o.id))
        const y = dn ? dn.y - STEP_NODE_HEIGHT / 2 + yOffset : STEP_TOP_Y
        bottomYInLane = Math.max(bottomYInLane, y + STEP_NODE_HEIGHT)
        nodes.push({
          id: dagreOriginKey(o.id),
          type: 'origin',
          data: { origin: o },
          position: { x: stepXForLane, y },
        })
      }
      const addY =
        process.origins.length > 0
          ? bottomYInLane + DAGRE_NODE_SEP
          : STEP_TOP_Y
      nodes.push({
        id: `add:${lane}`,
        type: 'addNode',
        data: { lane },
        position: { x: stepXForLane, y: addY },
        draggable: false,
        selectable: false,
      })
    } else {
      const layer = lane as Layer
      for (const t of process.tables[layer]) {
        const dn = g.node(dagreTableKey(layer, t.id))
        const y = dn ? dn.y - STEP_NODE_HEIGHT / 2 + yOffset : STEP_TOP_Y
        bottomYInLane = Math.max(bottomYInLane, y + STEP_NODE_HEIGHT)
        nodes.push({
          id: dagreTableKey(layer, t.id),
          type: 'table',
          data: { layer, table: t },
          position: { x: stepXForLane, y },
        })
      }
      const addY =
        process.tables[layer].length > 0
          ? bottomYInLane + DAGRE_NODE_SEP
          : STEP_TOP_Y
      nodes.push({
        id: `add:${lane}`,
        type: 'addNode',
        data: { lane },
        position: { x: stepXForLane, y: addY },
        draggable: false,
        selectable: false,
      })
    }
  }

  return nodes
}

/**
 * Convierte el array de connections del Process en edges de React Flow.
 * Cada edge id es estable: `connection:<id>`. El renderizado custom vive en
 * `ConnectionEdge.tsx` (type 'connection').
 */
export function computeEdges(connections: Connection[]): Edge[] {
  return connections.map((c) => ({
    id: `connection:${c.id}`,
    type: 'connection',
    source: rfNodeIdForRef(c.from),
    target: rfNodeIdForRef(c.to),
    data: { connectionId: c.id, mappingsCount: c.mappings.length },
  }))
}

/**
 * Parsea un nodeId de React Flow (formato "origin:<id>" o "table:<layer>:<id>")
 * a un NodeRef. Devuelve null si no matchea.
 */
export function parseNodeId(id: string): NodeRef | null {
  const parts = id.split(':')
  if (parts[0] === 'origin' && parts.length === 2) {
    const n = Number(parts[1])
    if (!Number.isFinite(n)) return null
    return { kind: 'origin', id: n }
  }
  if (parts[0] === 'table' && parts.length === 3) {
    const layer = parts[1] as Layer
    const n = Number(parts[2])
    if (!Number.isFinite(n)) return null
    if (layer !== 'bronze' && layer !== 'silver' && layer !== 'gold') return null
    return { kind: 'table', layer, id: n }
  }
  return null
}
