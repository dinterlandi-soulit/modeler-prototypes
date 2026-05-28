import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useProcessStore } from '@/state/store'
import type { ChangeHistoryEntry, Process } from '@/types/process'

type Props = {
  open: boolean
  onClose: () => void
}

export function ProcessPropertiesModal({ open, onClose }: Props) {
  const process = useProcessStore((s) => s.process)
  const setProcess = useProcessStore((s) => s.setProcess)

  const patch = (p: Partial<Process>) => setProcess({ ...process, ...p })

  const addEntry = () => {
    const nextVersion = `${process.changeHistory.length + 1}.0`
    const today = new Date().toISOString().slice(0, 10)
    patch({
      changeHistory: [
        ...process.changeHistory,
        { version: nextVersion, date: today, author: '', details: '' },
      ],
    })
  }

  const patchEntry = (idx: number, p: Partial<ChangeHistoryEntry>) => {
    patch({
      changeHistory: process.changeHistory.map((e, i) =>
        i === idx ? { ...e, ...p } : e,
      ),
    })
  }

  const removeEntry = (idx: number) => {
    patch({
      changeHistory: process.changeHistory.filter((_, i) => i !== idx),
    })
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[90vh] w-[90vw] max-w-3xl flex-col gap-0 p-0 sm:max-w-3xl">
        <header className="border-b px-6 py-4">
          <DialogTitle className="text-base font-medium">
            Propiedades del proceso
          </DialogTitle>
        </header>

        <div className="flex flex-col gap-5 overflow-auto p-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="prop-name" className="text-xs font-medium">
                Nombre
              </Label>
              <Input
                id="prop-name"
                value={process.name}
                onChange={(e) => patch({ name: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="prop-resp" className="text-xs font-medium">
                Responsable
              </Label>
              <Input
                id="prop-resp"
                value={process.responsible}
                onChange={(e) => patch({ responsible: e.target.value })}
                placeholder="Mariana Barneda"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prop-desc" className="text-xs font-medium">
              Descripción
            </Label>
            <Textarea
              id="prop-desc"
              rows={3}
              value={process.description}
              onChange={(e) => patch({ description: e.target.value })}
            />
          </div>

          <p className="text-xs text-muted-foreground">
            Última actualización · {process.lastUpdate} (auto)
          </p>

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Historial de cambios · {process.changeHistory.length}
              </h3>
              <Button size="sm" variant="outline" onClick={addEntry}>
                <Plus className="mr-1 h-3 w-3" />
                Entry
              </Button>
            </div>

            {process.changeHistory.length === 0 ? (
              <p className="rounded border border-dashed bg-muted/30 px-4 py-6 text-center text-xs text-muted-foreground">
                Sin entries de historial.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {process.changeHistory.map((entry, idx) => (
                  <li
                    key={idx}
                    className="flex flex-col gap-2 rounded border bg-card p-3"
                  >
                    <div className="grid grid-cols-3 gap-2">
                      <Input
                        value={entry.version}
                        onChange={(e) =>
                          patchEntry(idx, { version: e.target.value })
                        }
                        placeholder="1.0"
                      />
                      <Input
                        type="date"
                        value={entry.date}
                        onChange={(e) =>
                          patchEntry(idx, { date: e.target.value })
                        }
                      />
                      <div className="flex items-center gap-2">
                        <Input
                          value={entry.author}
                          onChange={(e) =>
                            patchEntry(idx, { author: e.target.value })
                          }
                          placeholder="Autor"
                          className="flex-1"
                        />
                        <button
                          type="button"
                          aria-label="Borrar entry"
                          onClick={() => removeEntry(idx)}
                          className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <Textarea
                      rows={2}
                      value={entry.details}
                      onChange={(e) =>
                        patchEntry(idx, { details: e.target.value })
                      }
                      placeholder="Detalles del cambio"
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </DialogContent>
    </Dialog>
  )
}
