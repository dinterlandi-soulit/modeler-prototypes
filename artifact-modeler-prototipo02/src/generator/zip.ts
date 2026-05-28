import JSZip from 'jszip'
import type { GeneratedOutput } from './index'

/**
 * Empaqueta los archivos generados en un ZIP y dispara la descarga en el navegador.
 */
export async function downloadOutputZip(output: GeneratedOutput): Promise<void> {
  const zip = new JSZip()
  for (const [path, content] of Object.entries(output.files)) {
    zip.file(path, content)
  }
  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  })
  triggerBrowserDownload(blob, `${output.slug}.zip`)
}

/**
 * Descarga el state portable como JSON (sin generar artefactos dbt).
 */
export function downloadProcessJson(json: string, fileName: string): void {
  const blob = new Blob([json], { type: 'application/json' })
  triggerBrowserDownload(
    blob,
    fileName.endsWith('.json') ? fileName : `${fileName}.json`,
  )
}

function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
