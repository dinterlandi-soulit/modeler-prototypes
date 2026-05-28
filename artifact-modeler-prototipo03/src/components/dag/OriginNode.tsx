import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Database, FileText, HardDrive, X } from 'lucide-react'
import type { BronzeSourceType } from '@/types/process'
import { useProcessStore } from '@/state/store'
import type { DagNode } from './layout'
import { STEP_NODE_HEIGHT, STEP_NODE_WIDTH } from './layout'

type OriginNodeType = Extract<DagNode, { type: 'origin' }>

const TYPE_ICON: Record<BronzeSourceType, typeof FileText> = {
  TEXT: FileText,
  DATABASE: Database,
  BINARY: HardDrive,
}

const TYPE_LABEL: Record<BronzeSourceType, string> = {
  TEXT: 'Archivo',
  DATABASE: 'Base externa',
  BINARY: 'Binario',
}

export default function OriginNode({ data }: NodeProps<OriginNodeType>) {
  const { origin } = data
  const removeOrigin = useProcessStore((s) => s.removeOrigin)
  const selected = useProcessStore(
    (s) =>
      s.selected?.type === 'node' &&
      s.selected.node.kind === 'origin' &&
      s.selected.node.id === origin.id,
  )

  const Icon = TYPE_ICON[origin.type]
  const title = origin.name || 'Sin nombre'
  const subtitle = origin.system || TYPE_LABEL[origin.type]

  const ringClass = selected
    ? 'ring-2 ring-ring border-ring'
    : 'hover:border-foreground/30'

  return (
    <div
      className={`group relative rounded-md border bg-card text-card-foreground shadow-sm transition ${ringClass}`}
      style={{ width: STEP_NODE_WIDTH, height: STEP_NODE_HEIGHT }}
    >
      <div className="flex h-full flex-col gap-1 px-3 py-2">
        <div className="flex items-center justify-between gap-1">
          <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-sky-900 dark:bg-sky-950 dark:text-sky-200">
            Origen
          </span>
          <button
            type="button"
            aria-label="Borrar origen"
            onClick={(e) => {
              e.stopPropagation()
              if (confirm(`¿Borrar el origen "${title}"?`)) {
                removeOrigin(origin.id)
              }
            }}
            className="rounded p-0.5 text-muted-foreground opacity-0 transition hover:bg-muted hover:text-foreground group-hover:opacity-100"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
        <div className="flex items-center gap-1.5 truncate text-sm font-medium leading-tight">
          <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{title}</span>
        </div>
        <div className="truncate text-xs text-muted-foreground">{subtitle}</div>
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-background !bg-sky-500"
      />
    </div>
  )
}
