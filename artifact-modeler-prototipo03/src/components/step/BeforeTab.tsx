import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useProcessStore } from '@/state/store'
import type { BeforeItem, Connection } from '@/types/process'
import { FormSection } from './Field'

export function BeforeTab({ connection }: { connection: Connection }) {
  const updateConnection = useProcessStore((s) => s.updateConnection)

  const updateBefore = (
    updater: (items: BeforeItem[]) => BeforeItem[],
  ) =>
    updateConnection(connection.id, (c) => ({
      ...c,
      before: updater(c.before),
    }))

  const addItem = () =>
    updateBefore((list) => {
      const nextId = list.reduce((m, x) => Math.max(m, x.id), 0) + 1
      return [...list, { id: nextId, description: '', sql: '' }]
    })

  const patchItem = (id: number, patch: Partial<BeforeItem>) =>
    updateBefore((list) =>
      list.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    )

  const removeItem = (id: number) =>
    updateBefore((list) => list.filter((b) => b.id !== id))

  return (
    <FormSection>
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Before / pre-hooks ({connection.before.length})
        </h3>
        <Button size="sm" variant="outline" onClick={addItem}>
          <Plus className="mr-1 h-3 w-3" />
          Pre-hook
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Cada item se emite como entrada del array <code>pre_hook</code> del{' '}
        <code>{'{{ config(...) }}'}</code> del modelo dbt destino.
      </p>
      {connection.before.length === 0 ? (
        <p className="rounded border border-dashed bg-muted/30 px-4 py-6 text-center text-xs text-muted-foreground">
          Sin pre-hooks.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {connection.before.map((b) => (
            <li
              key={b.id}
              className="flex flex-col gap-2 rounded border bg-card p-3"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">
                  #{b.id}
                </span>
                <Input
                  value={b.description}
                  onChange={(e) =>
                    patchItem(b.id, { description: e.target.value })
                  }
                  placeholder="Descripción del pre-hook"
                  className="flex-1"
                />
                <button
                  type="button"
                  aria-label="Borrar pre-hook"
                  onClick={() => removeItem(b.id)}
                  className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <Textarea
                rows={3}
                value={b.sql}
                onChange={(e) => patchItem(b.id, { sql: e.target.value })}
                placeholder="DELETE FROM ..."
                className="font-mono text-xs"
              />
            </li>
          ))}
        </ul>
      )}
    </FormSection>
  )
}
