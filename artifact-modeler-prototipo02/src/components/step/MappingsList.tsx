import { AlertTriangle, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Layer, Mapping } from '@/types/process'
import { useValidationReport } from '@/validation/useValidation'
import { countSeverity } from '@/validation/validate'

type Props = {
  layer: Layer
  stepId: number
  mappings: Mapping[]
  selectedId: number | null
  onSelect: (id: number) => void
  onAdd: () => void
  onRemove: (id: number) => void
}

const TYPE_CHIP: Record<Mapping['type'], string> = {
  DIRECT_MAPPING: 'directa',
  TRANSFORMATION: 'transform',
  FUNCTION: 'función',
}

export function MappingsList({
  layer,
  stepId,
  mappings,
  selectedId,
  onSelect,
  onAdd,
  onRemove,
}: Props) {
  const report = useValidationReport()
  return (
    <div className="flex h-full min-h-0 flex-col border-r bg-muted/20">
      <div className="flex items-center justify-between border-b px-3 py-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Mappings · {mappings.length}
        </span>
        <Button size="sm" variant="ghost" onClick={onAdd}>
          <Plus className="h-3 w-3" />
        </Button>
      </div>
      <ul className="flex min-h-0 flex-1 flex-col overflow-auto">
        {mappings.length === 0 ? (
          <li className="px-3 py-6 text-center text-xs text-muted-foreground">
            Sin mappings.
            <br />
            Click <Plus className="inline h-3 w-3" /> para agregar.
          </li>
        ) : (
          mappings.map((m) => {
            const isSelected = m.id === selectedId
            const issues = report.byMapping.get(`${layer}:${stepId}:${m.id}`) ?? []
            const { errors, warnings } = countSeverity(issues)
            return (
              <li
                key={m.id}
                onClick={() => onSelect(m.id)}
                className={`group flex cursor-pointer items-center gap-2 border-b px-3 py-2 text-sm transition ${
                  isSelected
                    ? 'bg-background'
                    : 'hover:bg-background/50'
                }`}
              >
                <span className="w-6 font-mono text-[10px] text-muted-foreground">
                  #{m.id}
                </span>
                <span className="flex-1 truncate">
                  {m.destination.field || (
                    <span className="italic text-muted-foreground">
                      sin nombre
                    </span>
                  )}
                </span>
                {errors + warnings > 0 ? (
                  <AlertTriangle
                    className={`h-3 w-3 ${errors > 0 ? 'text-destructive' : 'text-amber-600 dark:text-amber-400'}`}
                    aria-label={`${errors} errores, ${warnings} warnings`}
                  >
                    <title>
                      {issues
                        .map((i) => `${i.severity.toUpperCase()}: ${i.message}`)
                        .join('\n')}
                    </title>
                  </AlertTriangle>
                ) : null}
                <span className="rounded bg-muted px-1 py-0.5 text-[9px] uppercase text-muted-foreground">
                  {TYPE_CHIP[m.type]}
                </span>
                <button
                  type="button"
                  aria-label="Borrar mapping"
                  onClick={(e) => {
                    e.stopPropagation()
                    onRemove(m.id)
                  }}
                  className="rounded p-0.5 text-muted-foreground opacity-0 transition hover:bg-muted hover:text-foreground group-hover:opacity-100"
                >
                  <X className="h-3 w-3" />
                </button>
              </li>
            )
          })
        )}
      </ul>
    </div>
  )
}
