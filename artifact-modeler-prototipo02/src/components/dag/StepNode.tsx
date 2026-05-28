import { Handle, Position, type NodeProps } from '@xyflow/react'
import { AlertTriangle, X } from 'lucide-react'
import type { Layer, NonBronzeStep } from '@/types/process'
import { useProcessStore } from '@/state/store'
import { useValidationReport } from '@/validation/useValidation'
import { countSeverity } from '@/validation/validate'
import type { DagNode, StepNodeData } from './layout'
import { STEP_NODE_WIDTH, STEP_NODE_HEIGHT } from './layout'

type StepNodeType = Extract<DagNode, { type: 'step' }>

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

function sourceLabel(data: StepNodeData): string {
  const { layer, step } = data
  if (layer === 'bronze') {
    const name = step.source && 'name' in step.source ? step.source.name : ''
    return name || '—'
  }
  const ns = step as NonBronzeStep
  const { schema, table } = ns.source
  if (!schema && !table) return '—'
  return `${schema || '?'}.${table || '?'}`
}

export default function StepNode({ data }: NodeProps<StepNodeType>) {
  const { layer, step } = data
  const removeStep = useProcessStore((s) => s.removeStep)
  const selected = useProcessStore(
    (s) => s.selected?.layer === layer && s.selected.id === step.id,
  )
  const report = useValidationReport()
  const stepIssues = report.byStep.get(`${layer}:${step.id}`) ?? []
  const { errors, warnings } = countSeverity(stepIssues)

  const title = step.destination.table || 'Sin nombre'
  const dstSchema = step.destination.schema
  const mappingsCount = step.mappings.length

  const ringClass = selected
    ? 'ring-2 ring-ring border-ring'
    : errors > 0
      ? 'border-destructive/60 hover:border-destructive'
      : 'hover:border-foreground/30'

  return (
    <div
      className={`group relative rounded-md border bg-card text-card-foreground shadow-sm transition ${ringClass}`}
      style={{ width: STEP_NODE_WIDTH, height: STEP_NODE_HEIGHT }}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-background !bg-muted-foreground"
      />
      <div className="flex flex-col gap-1 px-3 py-2">
        <div className="flex items-center justify-between gap-1">
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${LAYER_BADGE[layer]}`}
          >
            {LAYER_LABEL[layer]}
          </span>
          <div className="flex items-center gap-1">
            {errors + warnings > 0 ? (
              <span
                title={stepIssues.map((i) => `${i.severity.toUpperCase()}: ${i.message}`).join('\n')}
                className={`flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-medium ${
                  errors > 0
                    ? 'bg-destructive/15 text-destructive'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                }`}
              >
                <AlertTriangle className="h-2.5 w-2.5" />
                {errors > 0 ? errors : warnings}
              </span>
            ) : null}
            <button
              type="button"
              aria-label="Borrar step"
              onClick={(e) => {
                e.stopPropagation()
                if (confirm(`¿Borrar el step "${title}"?`)) {
                  removeStep(layer, step.id)
                }
              }}
              className="rounded p-0.5 text-muted-foreground opacity-0 transition hover:bg-muted hover:text-foreground group-hover:opacity-100"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </div>
        <div className="truncate text-sm font-medium leading-tight">{title}</div>
        <div className="truncate text-xs text-muted-foreground">
          {dstSchema ? `${dstSchema} · ` : ''}
          {mappingsCount} {mappingsCount === 1 ? 'mapping' : 'mappings'}
        </div>
        <div className="truncate text-[11px] text-muted-foreground/80">
          ← {sourceLabel(data)}
        </div>
      </div>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-background !bg-muted-foreground"
      />
    </div>
  )
}
