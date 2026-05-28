import { useRef, useState } from 'react'
import {
  AlertTriangle,
  Download,
  FileDown,
  FilePlus,
  Settings2,
  Upload,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import { generateOutput } from '@/generator'
import { downloadOutputZip, downloadProcessJson } from '@/generator/zip'
import { toSlug } from '@/lib/slug'
import { loadProcessFromFile, type ImportResult } from '@/state/io'
import { useProcessStore } from '@/state/store'
import { useValidationReport } from '@/validation/useValidation'
import type { ValidationReport } from '@/validation/validate'
import { ProcessPropertiesModal } from './ProcessPropertiesModal'

export function AppHeader() {
  const process = useProcessStore((s) => s.process)
  const setProcess = useProcessStore((s) => s.setProcess)
  const resetProcess = useProcessStore((s) => s.resetProcess)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [propsOpen, setPropsOpen] = useState(false)
  const [importDialog, setImportDialog] = useState<ImportResult | null>(null)
  const [exportPreflight, setExportPreflight] = useState(false)

  const report = useValidationReport()

  const totalSteps =
    process.stages.bronze.length +
    process.stages.silver.length +
    process.stages.gold.length

  const handleNewProcess = () => {
    const isEmpty =
      totalSteps === 0 &&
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

  const doExport = async () => {
    try {
      const output = generateOutput(process)
      await downloadOutputZip(output)
      toast.success(`Descargado ${output.slug}.zip`, {
        description: `${Object.keys(output.files).length} archivos generados.`,
      })
    } catch (e) {
      toast.error('Error al exportar artefactos', {
        description: (e as Error).message,
      })
    }
  }

  const handleExportArtifacts = async () => {
    if (report.errorCount > 0) {
      setExportPreflight(true)
      return
    }
    await doExport()
  }

  const confirmExportAnyway = async () => {
    setExportPreflight(false)
    await doExport()
  }

  const handleExportJson = () => {
    const slug = toSlug(process.name)
    const json = JSON.stringify(process, null, 2)
    downloadProcessJson(json, slug)
    toast.success(`Descargado ${slug}.json`)
  }

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0]
    e.target.value = '' // reset so el mismo archivo dispara onChange otra vez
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
          · {totalSteps} {totalSteps === 1 ? 'step' : 'steps'}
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
          variant="ghost"
          size="sm"
          onClick={handleExportJson}
          title="Descargar el state como JSON"
        >
          <FileDown className="h-3.5 w-3.5" />
          Exportar JSON
        </Button>
        <Button
          variant="default"
          size="sm"
          onClick={handleExportArtifacts}
          title={
            report.errorCount > 0
              ? `${report.errorCount} errores de validación — se va a pedir confirmación.`
              : 'Descargar ZIP con artefactos dbt'
          }
        >
          <Download className="h-3.5 w-3.5" />
          Exportar artefactos
          {report.errorCount > 0 ? (
            <span className="ml-1 flex items-center gap-0.5 rounded bg-destructive/20 px-1 py-0.5 text-[10px] font-medium text-destructive">
              <AlertTriangle className="h-2.5 w-2.5" />
              {report.errorCount}
            </span>
          ) : null}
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

      <ExportPreflightDialog
        open={exportPreflight}
        report={report}
        onConfirm={confirmExportAnyway}
        onCancel={() => setExportPreflight(false)}
      />
    </header>
  )
}

function ExportPreflightDialog({
  open,
  report,
  onConfirm,
  onCancel,
}: {
  open: boolean
  report: ValidationReport
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-2xl">
        <DialogTitle className="flex items-center gap-2 text-base font-medium">
          <AlertTriangle className="h-4 w-4 text-destructive" />
          Exportar con errores
        </DialogTitle>
        <p className="text-sm text-muted-foreground">
          El proceso tiene{' '}
          <strong className="text-destructive">
            {report.errorCount} {report.errorCount === 1 ? 'error' : 'errores'}
          </strong>{' '}
          y {report.warningCount}{' '}
          {report.warningCount === 1 ? 'warning' : 'warnings'}. Los artefactos
          generados pueden no compilar en dbt.
        </p>
        <ul className="flex max-h-[50vh] flex-col gap-1 overflow-auto rounded border bg-muted/30 p-3 text-xs">
          {report.issues.map((issue, idx) => (
            <li key={idx} className="flex items-start gap-2 font-mono">
              <span
                className={`mt-0.5 inline-block w-12 shrink-0 text-[10px] font-semibold uppercase ${
                  issue.severity === 'error'
                    ? 'text-destructive'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {issue.severity}
              </span>
              <span className="flex-1">
                <span className="text-muted-foreground">
                  {scopeLabel(issue.scope)}
                </span>{' '}
                {issue.message}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={onCancel}>
            Cancelar
          </Button>
          <Button size="sm" onClick={onConfirm}>
            Exportar igual
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function scopeLabel(scope: ValidationReport['issues'][number]['scope']): string {
  if (scope.kind === 'process') return 'proceso ·'
  if (scope.kind === 'step') return `${scope.layer} step #${scope.stepId} ·`
  return `${scope.layer} step #${scope.stepId} / mapping #${scope.mappingId} ·`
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
