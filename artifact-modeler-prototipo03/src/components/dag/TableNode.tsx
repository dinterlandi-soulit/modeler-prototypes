import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Table2, X } from 'lucide-react'
import type { Layer } from '@/types/process'
import { useProcessStore } from '@/state/store'
import type { DagNode } from './layout'
import { STEP_NODE_HEIGHT, STEP_NODE_WIDTH } from './layout'

type TableNodeType = Extract<DagNode, { type: 'table' }>

const LAYER_LABEL: Record<Layer, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
}

const LAYER_BADGE: Record<Layer, string> = {
  bronze: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  silver: 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-200',
  gold: 'bg-yellow-100 text-yellow-900 dark:bg-yellow-950 dark:text-yellow-200',
}

const LAYER_HANDLE_COLOR: Record<Layer, string> = {
  bronze: '!bg-amber-500',
  silver: '!bg-slate-400',
  gold: '!bg-yellow-500',
}

export default function TableNode({ data }: NodeProps<TableNodeType>) {
  const { layer, table } = data
  const removeTable = useProcessStore((s) => s.removeTable)
  const selected = useProcessStore(
    (s) =>
      s.selected?.type === 'node' &&
      s.selected.node.kind === 'table' &&
      s.selected.node.layer === layer &&
      s.selected.node.id === table.id,
  )

  const title = table.table || 'Sin nombre'
  const schema = table.schema

  const ringClass = selected
    ? 'ring-2 ring-ring border-ring'
    : 'hover:border-foreground/30'

  return (
    <div
      className={`group relative rounded-md border bg-card text-card-foreground shadow-sm transition ${ringClass}`}
      style={{ width: STEP_NODE_WIDTH, height: STEP_NODE_HEIGHT }}
    >
      <Handle
        type="target"
        position={Position.Left}
        className={`!h-2.5 !w-2.5 !border-background ${LAYER_HANDLE_COLOR[layer]}`}
      />
      <div className="flex h-full flex-col gap-1 px-3 py-2">
        <div className="flex items-center justify-between gap-1">
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${LAYER_BADGE[layer]}`}
          >
            {LAYER_LABEL[layer]}
          </span>
          <button
            type="button"
            aria-label="Borrar tabla"
            onClick={(e) => {
              e.stopPropagation()
              if (confirm(`¿Borrar la tabla "${title}"?`)) {
                removeTable(layer, table.id)
              }
            }}
            className="rounded p-0.5 text-muted-foreground opacity-0 transition hover:bg-muted hover:text-foreground group-hover:opacity-100"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
        <div className="flex items-center gap-1.5 truncate text-sm font-medium leading-tight">
          <Table2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{title}</span>
        </div>
        <div className="truncate text-xs text-muted-foreground">
          {schema || <span className="italic">sin schema</span>}
        </div>
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className={`!h-2.5 !w-2.5 !border-background ${LAYER_HANDLE_COLOR[layer]}`}
      />
    </div>
  )
}
