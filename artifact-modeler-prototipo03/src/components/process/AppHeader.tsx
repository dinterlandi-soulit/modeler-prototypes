import { useRef, useState } from 'react'
import { FileDown, FilePlus, Settings2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import { toSlug } from '@/lib/slug'
import {
  downloadProcessJson,
  loadProcessFromFile,
  type ImportResult,
} from '@/state/io'
import { useProcessStore } from '@/state/store'
import { ProcessPropertiesModal } from './ProcessPropertiesModal'

export function AppHeader() {
  const process = useProcessStore((s) => s.process)
  const setProcess = useProcessStore((s) => s.setProcess)
  const resetProcess = useProcessStore((s) => s.resetProcess)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [propsOpen, setPropsOpen] = useState(false)
  const [importDialog, setImportDialog] = useState<ImportResult | null>(null)

  const totalNodes =
    process.origins.length +
    process.tables.bronze.length +
    process.tables.silver.length +
    process.tables.gold.length

  const totalConnections = process.connections.length

  const handleNewProcess = () => {
    const isEmpty =
      totalNodes === 0 &&
      totalConnections === 0 &&
      !process.description.trim() &&
      process.changeHistory.length === 0
    if (
      !isEmpty &&
      !confirm(
        '¿Crear un proceso nuevo? Se descarta el actual de localStorage. Si querés conservarlo, exportá el JSON primero.',
      )
    ) {
      return
    }
    resetProcess()
    toast.success('Proceso nuevo')
  }

  const handleExportJson = () => {
    const slug = toSlug(process.name)
    downloadProcessJson(process, slug)
    toast.success(`Descargado ${slug}.json`)
  }

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const result = await loadProcessFromFile(file)
    setImportDialog(result)
  }

  const confirmImport = () => {
    if (importDialog?.ok) {
      setProcess(importDialog.process)
      const warnings = importDialog.warnings.length
      toast.success(
        warnings > 0
          ? `Importado con ${warnings} ${warnings === 1 ? 'advertencia' : 'advertencias'}`
          : 'Proceso importado',
      )
    }
    setImportDialog(null)
  }

  return (
    <header className="flex items-center justify-between border-b px-6 py-3">
      <div className="flex items-center gap-3">
        <input
          value={process.name}
          onChange={(e) => setProcess({ ...process, name: e.target.value })}
          placeholder="Nombre del proceso"
          aria-label="Nombre del proceso"
          className="bg-transparent text-base font-medium tracking-tight outline-none transition focus:ring-1 focus:ring-ring rounded px-1"
        />
        <span className="text-xs text-muted-foreground">
          Última actualización · {process.lastUpdate}
        </span>
        <span className="text-xs text-muted-foreground">
          · {totalNodes} {totalNodes === 1 ? 'nodo' : 'nodos'}
        </span>
        <span className="text-xs text-muted-foreground">
          · {totalConnections}{' '}
          {totalConnections === 1 ? 'conexión' : 'conexiones'}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleNewProcess}
          title="Empezar un proceso nuevo (descarta el actual)"
        >
          <FilePlus className="h-3.5 w-3.5" />
          Nuevo
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setPropsOpen(true)}
          title="Propiedades del proceso"
        >
          <Settings2 className="h-3.5 w-3.5" />
          Propiedades
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          title="Importar process.json"
        >
          <Upload className="h-3.5 w-3.5" />
          Importar
        </Button>
        <Button
          variant="default"
          size="sm"
          onClick={handleExportJson}
          title="Descargar el state como JSON"
        >
          <FileDown className="h-3.5 w-3.5" />
          Exportar JSON
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      <ProcessPropertiesModal
        open={propsOpen}
        onClose={() => setPropsOpen(false)}
      />

      <ImportFeedbackDialog
        result={importDialog}
        onConfirm={confirmImport}
        onCancel={() => setImportDialog(null)}
      />
    </header>
  )
}

function ImportFeedbackDialog({
  result,
  onConfirm,
  onCancel,
}: {
  result: ImportResult | null
  onConfirm: () => void
  onCancel: () => void
}) {
  if (!result) return null
  const isError = !result.ok
  const items = result.ok ? result.warnings : result.errors

  return (
    <Dialog open onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogTitle className="text-base font-medium">
          {isError ? 'Error al importar' : 'Importación con advertencias'}
        </DialogTitle>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            El JSON parece bien formado. Lo importamos sin modificaciones.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {isError
                ? 'El archivo no se puede importar:'
                : 'Algunas piezas se completaron con defaults:'}
            </p>
            <ul className="flex flex-col gap-1 rounded border bg-muted/30 p-3 text-xs">
              {items.map((it, i) => (
                <li key={i} className="font-mono">
                  · {it}
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={onCancel}>
            Cancelar
          </Button>
          {!isError ? (
            <Button size="sm" onClick={onConfirm}>
              {items.length === 0 ? 'Importar' : 'Importar igual'}
            </Button>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
