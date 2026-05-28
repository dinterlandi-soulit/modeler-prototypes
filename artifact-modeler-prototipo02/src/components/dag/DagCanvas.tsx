import { useCallback, useMemo } from 'react'
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import type { Layer } from '@/types/process'
import { useProcessStore } from '@/state/store'
import { computeEdges, computeNodes } from './layout'
import type { StepNodeData } from './layout'
import AddStepNode from './AddStepNode'
import DividerNode from './DividerNode'
import LaneLabelNode from './LaneLabelNode'
import StepNode from './StepNode'

const nodeTypes = {
  step: StepNode,
  laneLabel: LaneLabelNode,
  addStep: AddStepNode,
  divider: DividerNode,
}

const LAYER_MINIMAP_COLOR: Record<Layer, string> = {
  bronze: '#d97706',
  silver: '#64748b',
  gold: '#ca8a04',
}

export default function DagCanvas() {
  const process = useProcessStore((s) => s.process)
  const selected = useProcessStore((s) => s.selected)
  const selectStep = useProcessStore((s) => s.selectStep)

  const nodes = useMemo(() => computeNodes(process), [process])
  const rawEdges = useMemo(() => computeEdges(process), [process])

  // Focus mode: atenuar edges no relacionados con el step seleccionado.
  const edges = useMemo<Edge[]>(() => {
    if (!selected) return rawEdges
    const selKey = `step:${selected.layer}:${selected.id}`
    return rawEdges.map((e) => {
      const isRelated = e.source === selKey || e.target === selKey
      if (isRelated) {
        return {
          ...e,
          style: { ...(e.style ?? {}), opacity: 1, strokeWidth: 2 },
        }
      }
      return {
        ...e,
        style: { ...(e.style ?? {}), opacity: 0.1, strokeWidth: 1 },
      }
    })
  }, [rawEdges, selected])

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (node.type === 'step') {
        const data = node.data as StepNodeData
        selectStep({ layer: data.layer, id: data.step.id })
      }
    },
    [selectStep],
  )

  const handlePaneClick = useCallback(() => {
    selectStep(null)
  }, [selectStep])

  const miniMapNodeColor = useCallback((node: Node) => {
    if (node.type === 'step') {
      const layer = (node.data as StepNodeData).layer
      return LAYER_MINIMAP_COLOR[layer]
    }
    return '#94a3b8'
  }, [])

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      nodesDraggable={false}
      nodesConnectable={false}
      onNodeClick={handleNodeClick}
      onPaneClick={handlePaneClick}
      fitView
      fitViewOptions={{ padding: 0.2, maxZoom: 1 }}
      minZoom={0.3}
      maxZoom={1.5}
      className="bg-background"
    >
      <Background gap={24} size={1} />
      <Controls showInteractive={false} />
      <MiniMap
        pannable
        zoomable
        nodeColor={miniMapNodeColor}
        nodeStrokeWidth={3}
        className="!bg-background/80 !border"
      />
    </ReactFlow>
  )
}
