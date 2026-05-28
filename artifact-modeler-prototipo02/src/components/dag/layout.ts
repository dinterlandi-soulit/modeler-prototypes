import dagre from '@dagrejs/dagre'
import type { Edge, Node } from '@xyflow/react'
import type {
  BronzeStep,
  Layer,
  NonBronzeStep,
  Process,
} from '@/types/process'

/**
 * Layout transpuesto con auto-layout vía dagre.
 *
 * Geometría:
 *   - Las tres lanes tilen el canvas: cada una mide LANE_WIDTH px.
 *   - Dividers caen exactamente en las fronteras entre lanes.
 *   - El lane label ocupa todo el ancho útil de la lane (LANE_WIDTH − 2·INNER_PADDING_X).
 *   - Los step nodes mantienen su ancho original (STEP_NODE_WIDTH = 280) y van
 *     centrados horizontalmente dentro de la lane.
 *
 * Posicionamiento:
 *   - X: fijo por capa. Step centrado en la lane → nunca puede salirse hacia el divider.
 *   - Y: dagre (rankdir = LR), ordena nodos dentro del rank para minimizar cruces.
 */

const LANE_INDEX: Record<Layer, number> = { bronze: 0, silver: 1, gold: 2 }

const LANE_WIDTH = 744
const INNER_PADDING_X = 20

export const STEP_NODE_WIDTH = 168
export const STEP_NODE_HEIGHT = 96
export const LANE_HEADER_WIDTH = LANE_WIDTH - 2 * INNER_PADDING_X // 704

const LANE_LABEL_Y = 20
const STEP_TOP_Y = 80
const DAGRE_NODE_SEP = 28

const LAYERS: Layer[] = ['bronze', 'silver', 'gold']

const laneLeft = (layer: Layer) => LANE_INDEX[layer] * LANE_WIDTH
const laneCenter = (layer: Layer) => laneLeft(layer) + LANE_WIDTH / 2
const stepX = (layer: Layer) => laneCenter(layer) - STEP_NODE_WIDTH / 2
const labelX = (layer: Layer) => laneLeft(layer) + INNER_PADDING_X
const dividerX = (rightOfLayer: Layer) =>
  LANE_INDEX[rightOfLayer] * LANE_WIDTH

export type StepNodeData = {
  layer: Layer
  step: BronzeStep | NonBronzeStep
}

export type LaneLabelNodeData = {
  layer: Layer
}

export type AddStepNodeData = {
  layer: Layer
}

export type DividerNodeData = {
  height: number
}

export type DagNode =
  | Node<StepNodeData, 'step'>
  | Node<LaneLabelNodeData, 'laneLabel'>
  | Node<AddStepNodeData, 'addStep'>
  | Node<DividerNodeData, 'divider'>

function dagreStepKey(layer: Layer, stepId: number) {
  return `step:${layer}:${stepId}`
}

function nodeLayer(nodeId: string): Layer | null {
  // Formato: "step:<layer>:<id>"
  const parts = nodeId.split(':')
  if (parts.length < 3 || parts[0] !== 'step') return null
  const l = parts[1] as Layer
  return l === 'bronze' || l === 'silver' || l === 'gold' ? l : null
}

function isCrossLayerEdge(edge: Edge): boolean {
  const s = nodeLayer(edge.source)
  const t = nodeLayer(edge.target)
  return s !== null && t !== null && s !== t
}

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

  for (const layer of LAYERS) {
    for (const step of process.stages[layer]) {
      g.setNode(dagreStepKey(layer, step.id), {
        width: STEP_NODE_WIDTH,
        height: STEP_NODE_HEIGHT,
      })
    }
  }

  // Solo cross-layer edges (Bronze→Silver, Silver→Gold) determinan ranks.
  // Edges intra-lane (Gold→Gold) se renderizan visualmente pero no pueden
  // hacer que un nodo se "salga" de su lane porque el X siempre se snapea.
  for (const e of edges) {
    if (!isCrossLayerEdge(e)) continue
    if (g.hasNode(e.source) && g.hasNode(e.target)) {
      g.setEdge(e.source, e.target)
    }
  }

  dagre.layout(g)
  return g
}

export function computeNodes(process: Process): DagNode[] {
  const edges = computeEdges(process)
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
  for (let i = 0; i < LAYERS.length - 1; i++) {
    const right = LAYERS[i + 1]!
    nodes.push({
      id: `divider:${LAYERS[i]}-${right}`,
      type: 'divider',
      data: { height: contentHeight },
      position: { x: dividerX(right), y: 0 },
      draggable: false,
      selectable: false,
      zIndex: -1,
    })
  }

  for (const layer of LAYERS) {
    const stepXForLayer = stepX(layer)

    nodes.push({
      id: `lane:${layer}`,
      type: 'laneLabel',
      data: { layer },
      position: { x: labelX(layer), y: LANE_LABEL_Y },
      draggable: false,
      selectable: false,
    })

    const stepsInLayer = process.stages[layer]
    let bottomYInLayer = STEP_TOP_Y - STEP_NODE_HEIGHT

    for (const step of stepsInLayer) {
      const dn = g.node(dagreStepKey(layer, step.id))
      const y = dn ? dn.y - STEP_NODE_HEIGHT / 2 + yOffset : STEP_TOP_Y

      bottomYInLayer = Math.max(bottomYInLayer, y + STEP_NODE_HEIGHT)

      nodes.push({
        id: dagreStepKey(layer, step.id),
        type: 'step',
        data: { layer, step },
        position: { x: stepXForLayer, y },
      })
    }

    const addY =
      stepsInLayer.length > 0 ? bottomYInLayer + DAGRE_NODE_SEP : STEP_TOP_Y
    nodes.push({
      id: `add:${layer}`,
      type: 'addStep',
      data: { layer },
      position: { x: stepXForLayer, y: addY },
      draggable: false,
      selectable: false,
    })
  }

  return nodes
}

/**
 * Auto-deriva edges: si `source.schema/table` de un step Silver/Gold coincide
 * con `destination.schema/table` de cualquier otro step, hay edge.
 * Bronze siempre tiene source externo (no genera edges entrantes).
 */
export function computeEdges(process: Process): Edge[] {
  const edges: Edge[] = []

  const destinationIndex = new Map<string, { layer: Layer; id: number }>()
  for (const layer of LAYERS) {
    for (const step of process.stages[layer]) {
      const { schema, table } = step.destination
      if (!schema || !table) continue
      destinationIndex.set(`${schema}.${table}`, { layer, id: step.id })
    }
  }

  for (const layer of LAYERS) {
    if (layer === 'bronze') continue
    for (const step of process.stages[layer] as NonBronzeStep[]) {
      const { schema, table } = step.source
      if (!schema || !table) continue
      const src = destinationIndex.get(`${schema}.${table}`)
      if (!src) continue
      edges.push({
        id: `edge:${src.layer}:${src.id}->${layer}:${step.id}`,
        source: `step:${src.layer}:${src.id}`,
        target: `step:${layer}:${step.id}`,
      })
    }
  }

  return edges
}
