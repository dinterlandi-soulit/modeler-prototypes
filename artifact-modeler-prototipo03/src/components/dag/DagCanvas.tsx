import { useCallback, useMemo } from 'react'
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Connection as RFConnection,
  type Edge,
  type EdgeMouseHandler,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { toast } from 'sonner'

import type { Layer } from '@/types/process'
import { useProcessStore } from '@/state/store'
import { isValidConnection } from '@/state/store'
import { computeEdges, computeNodes, parseNodeId } from './layout'
import type {
  LaneKind,
  OriginNodeData,
  TableNodeData,
} from './layout'
import AddNode from './AddNode'
import ConnectionEdge from './ConnectionEdge'
import DividerNode from './DividerNode'
import LaneLabelNode from './LaneLabelNode'
import OriginNode from './OriginNode'
import TableNode from './TableNode'

const nodeTypes = {
  origin: OriginNode,
  table: TableNode,
  laneLabel: LaneLabelNode,
  addNode: AddNode,
  divider: DividerNode,
}

const edgeTypes = {
  connection: ConnectionEdge,
}

const LANE_MINIMAP_COLOR: Record<LaneKind, string> = {
  origin: '#0ea5e9',
  bronze: '#d97706',
  silver: '#64748b',
  gold: '#ca8a04',
}

const LAYER_TO_LANE: Record<Layer, LaneKind> = {
  bronze: 'bronze',
  silver: 'silver',
  gold: 'gold',
}

export default function DagCanvas() {
  const process = useProcessStore((s) => s.process)
  const selected = useProcessStore((s) => s.selected)
  const selectNode = useProcessStore((s) => s.selectNode)
  const selectConnection = useProcessStore((s) => s.selectConnection)
  const clearSelection = useProcessStore((s) => s.clearSelection)
  const addConnection = useProcessStore((s) => s.addConnection)

  const nodes = useMemo(() => computeNodes(process), [process])
  const rawEdges = useMemo(
    () => computeEdges(process.connections),
    [process.connections],
  )

  // Focus mode: atenuar edges no relacionados con el nodo o conexión seleccionada.
  const edges = useMemo<Edge[]>(() => {
    if (!selected) return rawEdges
    if (selected.type === 'connection') {
      return rawEdges.map((e) => {
        const isSel = e.id === `connection:${selected.id}`
        return {
          ...e,
          style: {
            ...(e.style ?? {}),
            opacity: isSel ? 1 : 0.15,
            strokeWidth: isSel ? 2.5 : 1,
          },
        }
      })
    }
    const selKey =
      selected.node.kind === 'origin'
        ? `origin:${selected.node.id}`
        : `table:${selected.node.layer}:${selected.node.id}`
    return rawEdges.map((e) => {
      const isRelated = e.source === selKey || e.target === selKey
      return {
        ...e,
        style: {
          ...(e.style ?? {}),
          opacity: isRelated ? 1 : 0.15,
          strokeWidth: isRelated ? 2 : 1,
        },
      }
    })
  }, [rawEdges, selected])

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (node.type === 'origin') {
        const data = node.data as OriginNodeData
        selectNode({ kind: 'origin', id: data.origin.id })
      } else if (node.type === 'table') {
        const data = node.data as TableNodeData
        selectNode({ kind: 'table', layer: data.layer, id: data.table.id })
      }
    },
    [selectNode],
  )

  const handleEdgeClick = useCallback<EdgeMouseHandler>(
    (_, edge) => {
      const data = edge.data as { connectionId?: number } | undefined
      if (typeof data?.connectionId === 'number') {
        selectConnection(data.connectionId)
      }
    },
    [selectConnection],
  )

  const handlePaneClick = useCallback(() => {
    clearSelection()
  }, [clearSelection])

  const handleConnect = useCallback(
    (params: RFConnection) => {
      if (!params.source || !params.target) return
      const from = parseNodeId(params.source)
      const to = parseNodeId(params.target)
      if (!from || !to) return
      if (!isValidConnection(from, to)) {
        toast.error('Conexión no permitida', {
          description:
            'Dirección válida: Origen → Bronze → Silver → Gold (también Silver→Silver y Gold→Gold).',
        })
        return
      }
      const id = addConnection(from, to)
      if (id === null) {
        toast.error('No se pudo crear la conexión.')
      }
    },
    [addConnection],
  )

  const isValidRFConnection = useCallback((c: RFConnection | Edge) => {
    if (!c.source || !c.target) return false
    const from = parseNodeId(c.source)
    const to = parseNodeId(c.target)
    if (!from || !to) return false
    return isValidConnection(from, to)
  }, [])

  const miniMapNodeColor = useCallback((node: Node) => {
    if (node.type === 'origin') return LANE_MINIMAP_COLOR.origin
    if (node.type === 'table') {
      const layer = (node.data as TableNodeData).layer
      return LANE_MINIMAP_COLOR[LAYER_TO_LANE[layer]]
    }
    return '#94a3b8'
  }, [])

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      nodesDraggable={false}
      nodesConnectable
      connectOnClick={false}
      onConnect={handleConnect}
      isValidConnection={isValidRFConnection}
      onNodeClick={handleNodeClick}
      onEdgeClick={handleEdgeClick}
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
