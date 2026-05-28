import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Field, FormGrid, FormSection } from '@/components/step/Field'
import { useProcessStore } from '@/state/store'
import type { Layer, Table } from '@/types/process'

const LAYER_LABEL: Record<Layer, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
}

const LAYER_BADGE: Record<Layer, string> = {
  bronze:
    'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  silver:
    'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-200',
  gold:
    'bg-yellow-100 text-yellow-900 dark:bg-yellow-950 dark:text-yellow-200',
}

export default function TableModal() {
  const selected = useProcessStore((s) => s.selected)
  const clearSelection = useProcessStore((s) => s.clearSelection)
  const updateTable = useProcessStore((s) => s.updateTable)

  // Selecciones separadas para no crear objetos nuevos en el selector
  // (rompería el cacheo de getSnapshot y causaría loop infinito).
  const layer =
    selected?.type === 'node' && selected.node.kind === 'table'
      ? selected.node.layer
      : null
  const tableId =
    selected?.type === 'node' && selected.node.kind === 'table'
      ? selected.node.id
      : null
  const table = useProcessStore((s) =>
    layer !== null && tableId !== null
      ? s.process.tables[layer].find((t) => t.id === tableId) ?? null
      : null,
  )

  if (
    !selected ||
    selected.type !== 'node' ||
    selected.node.kind !== 'table' ||
    !table ||
    layer === null
  )
    return null
  const patch = (p: Partial<Table>) =>
    updateTable(layer, table.id, (t) => ({ ...t, ...p }))

  const title = table.table || 'Tabla sin nombre'

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) clearSelection()
      }}
    >
      <DialogContent className="flex max-h-[90vh] w-[720px] max-w-[90vw] flex-col gap-0 p-0 sm:max-w-[90vw]">
        <header className="flex items-center gap-3 border-b px-6 py-4">
          <DialogTitle className="text-base font-medium">{title}</DialogTitle>
          <span
            className={`rounded px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${LAYER_BADGE[layer]}`}
          >
            {LAYER_LABEL[layer]}
          </span>
          {table.schema ? (
            <span className="text-xs text-muted-foreground">
              {table.schema}
              {table.table ? `.${table.table}` : ''}
            </span>
          ) : null}
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-auto p-6">
          <FormSection title="Identificación">
            <FormGrid>
              <Field
                label="Schema"
                hint="Se emite como {{ config(schema='...') }} en el modelo dbt."
              >
                <Input
                  value={table.schema}
                  onChange={(e) => patch({ schema: e.target.value })}
                  placeholder="c360_temp"
                />
              </Field>
              <Field label="Tabla" hint="También es el nombre del archivo .sql.">
                <Input
                  value={table.table}
                  onChange={(e) => patch({ table: e.target.value })}
                  placeholder="nv_party_indiv"
                />
              </Field>
            </FormGrid>
          </FormSection>

          <FormSection title="Config Redshift">
            <FormGrid>
              <Field
                label="Distribution key"
                hint="Se emite en {{ config(dist='...') }}."
              >
                <Input
                  value={table.distributionKey ?? ''}
                  onChange={(e) =>
                    patch({ distributionKey: e.target.value || undefined })
                  }
                  placeholder="party_id"
                />
              </Field>
              <Field
                label="Sort key"
                hint="Lista separada por coma. Se emite en {{ config(sort=[...]) }}."
              >
                <Input
                  value={table.sortKey ?? ''}
                  onChange={(e) =>
                    patch({ sortKey: e.target.value || undefined })
                  }
                  placeholder="party_id, proceso_fc"
                />
              </Field>
              <Field label="Encode">
                <Input
                  value={table.encode ?? ''}
                  onChange={(e) =>
                    patch({ encode: e.target.value || undefined })
                  }
                  placeholder="auto"
                />
              </Field>
            </FormGrid>
          </FormSection>

          <p className="text-xs text-muted-foreground">
            Los <strong>mappings</strong> se definen en las flechas (conexiones)
            que entran a esta tabla — no acá.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
