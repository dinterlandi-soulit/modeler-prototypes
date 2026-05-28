import type {
  BronzeStep,
  Layer,
  NonBronzeStep,
  Process,
} from '@/types/process'
import { createEmptyProcess } from '@/types/process'

export type ImportResult =
  | { ok: true; process: Process; warnings: string[] }
  | { ok: false; errors: string[] }

/**
 * Lee un archivo JSON y lo valida contra el shape de Process.
 * Permite "modo permisivo": si faltan campos top-level se completan con defaults.
 * Sólo falla si la estructura es genuinamente inválida (no es JSON, no es objeto,
 * o faltan piezas estructurales como `stages`).
 */
export async function loadProcessFromFile(file: File): Promise<ImportResult> {
  let text: string
  try {
    text = await file.text()
  } catch {
    return { ok: false, errors: ['No se pudo leer el archivo.'] }
  }
  return parseProcessJson(text)
}

export function parseProcessJson(text: string): ImportResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch (e) {
    return {
      ok: false,
      errors: [`JSON inválido: ${(e as Error).message}`],
    }
  }

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['El JSON no es un objeto.'] }
  }

  const obj = raw as Record<string, unknown>
  const warnings: string[] = []
  const empty = createEmptyProcess()

  const stagesRaw = obj.stages as Record<string, unknown> | undefined
  if (!stagesRaw || typeof stagesRaw !== 'object') {
    return {
      ok: false,
      errors: ['Falta el objeto `stages` (bronze/silver/gold).'],
    }
  }

  const stages: Process['stages'] = {
    bronze: [],
    silver: [],
    gold: [],
  }

  for (const layer of ['bronze', 'silver', 'gold'] as Layer[]) {
    const list = stagesRaw[layer]
    if (list === undefined) {
      warnings.push(`stages.${layer} no estaba presente; se usó lista vacía.`)
      continue
    }
    if (!Array.isArray(list)) {
      warnings.push(`stages.${layer} no es un array; se ignoró.`)
      continue
    }
    if (layer === 'bronze') {
      stages.bronze = list as BronzeStep[]
    } else {
      stages[layer] = list as NonBronzeStep[]
    }
  }

  const process: Process = {
    name: typeof obj.name === 'string' ? obj.name : empty.name,
    description:
      typeof obj.description === 'string' ? obj.description : empty.description,
    lastUpdate:
      typeof obj.lastUpdate === 'string' ? obj.lastUpdate : empty.lastUpdate,
    responsible:
      typeof obj.responsible === 'string' ? obj.responsible : empty.responsible,
    changeHistory: Array.isArray(obj.changeHistory)
      ? (obj.changeHistory as Process['changeHistory'])
      : [],
    stages,
  }

  if (typeof obj.name !== 'string') {
    warnings.push('Falta `name`; se usó default.')
  }

  return { ok: true, process, warnings }
}
