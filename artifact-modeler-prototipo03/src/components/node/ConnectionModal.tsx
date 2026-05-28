import { ArrowRight, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BeforeTab } from '@/components/step/BeforeTab'
import { MappingsTab } from '@/components/step/MappingsTab'
import { useProcessStore } from '@/state/store'
import type { Connection, NodeRef, Process } from '@/types/process'

function describeNode(ref: NodeRef, process: Process): string {
  if (ref.kind === 'origin') {
    const o = process.origins.find((x) => x.id === ref.id)
    return o ? `Origen · ${o.name || `#${o.id}`}` : `Origen #${ref.id}`
  }
  const t = process.tables[ref.layer].find((x) => x.id === ref.id)
  const layerLabel =
    ref.layer === 'bronze' ? 'Bronze' : ref.layer === 'silver' ? 'Silver' : 'Gold'
  if (!t) return `${layerLabel} #${ref.id}`
  const name = t.table || `#${t.id}`
  return t.schema ? `${layerLabel} · ${t.schema}.${name}` : `${layerLabel} · ${name}`
}

export default function ConnectionModal() {
  const selected = useProcessStore((s) => s.selected)
  const clearSelection = useProcessStore((s) => s.clearSelection)
  const removeConnection = useProcessStore((s) => s.removeConnection)

  const connection = useProcessStore<Connection | null>((s) => {
    if (s.selected?.type !== 'connection') return null
    const id = s.selected.id
    return s.process.connections.find((c) => c.id === id) ?? null
  })
  const process = useProcessStore((s) => s.process)

  if (!selected || selected.type !== 'connection' || !connection) return null

  const fromLabel = describeNode(connection.from, process)
  const toLabel = describeNode(connection.to, process)

  const handleDelete = () => {
    if (
      confirm(
        `¿Borrar la conexión ${fromLabel} → ${toLabel}? Se pierden ${connection.mappings.length} mappings y ${connection.before.length} pre-hooks.`,
      )
    ) {
      removeConnection(connection.id)
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) clearSelection()
      }}
    >
      <DialogContent className="flex h-[95vh] w-[95vw] max-w-[95vw] flex-col gap-0 p-0 sm:max-w-[95vw]">
        <header className="flex items-center gap-3 border-b px-6 py-4">
          <DialogTitle className="flex items-center gap-2 text-base font-medium">
            <span>{fromLabel}</span>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
            <span>{toLabel}</span>
          </DialogTitle>
          <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Conexión #{connection.id}
          </span>
          <div className="ml-auto">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDelete}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="mr-1 h-3.5 w-3.5" />
              Borrar conexión
            </Button>
          </div>
        </header>

        <Tabs
          defaultValue="mappings"
          className="flex min-h-0 flex-1 flex-col gap-0"
        >
          <div className="border-b px-4">
            <TabsList className="bg-transparent p-0">
              <TabsTrigger value="mappings">
                Mappings
                <span className="ml-1.5 text-[10px] text-muted-foreground">
                  {connection.mappings.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="before">
                Before
                <span className="ml-1.5 text-[10px] text-muted-foreground">
                  {connection.before.length}
                </span>
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="min-h-0 flex-1">
            <TabsContent value="mappings" className="m-0 h-full min-h-0">
              <MappingsTab connection={connection} />
            </TabsContent>
            <TabsContent
              value="before"
              className="m-0 h-full min-h-0 overflow-auto p-6"
            >
              <BeforeTab connection={connection} />
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
