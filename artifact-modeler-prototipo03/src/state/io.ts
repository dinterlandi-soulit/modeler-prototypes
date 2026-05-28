import type {
  BeforeItem,
  Connection,
  Layer,
  Mapping,
  NodeRef,
  Origin,
  Process,
  Table,
} from '@/types/process'
import { createEmptyProcess } from '@/types/process'

export type ImportResult =
  | { ok: true; process: Process; warnings: string[] }
  | { ok: false; errors: string[] }

/**
 * Lee un archivo JSON y lo valida contra el shape de Process (prototipo03).
 * Modo permisivo: completa con defaults los top-level faltantes; sólo falla si
 * la estructura raíz no es un objeto JSON.
 *
 * Soporta también el shape legacy de prototipo02 (`stages.bronze/silver/gold`):
 * lo migra a `origins / tables / connections` automáticamente.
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

  // ─── Detectar shape legacy (stages.*) y migrar ─────────────────────────────
  const hasLegacyStages =
    obj.stages !== undefined &&
    typeof obj.stages === 'object' &&
    !Array.isArray(obj.stages)
  const hasNewShape =
    obj.origins !== undefined ||
    obj.tables !== undefined ||
    obj.connections !== undefined

  let origins: Origin[]
  let tables: Process['tables']
  let connections: Connection[]

  if (hasLegacyStages && !hasNewShape) {
    const migrated = migrateLegacyStages(
      obj.stages as Record<string, unknown>,
      warnings,
    )
    origins = migrated.origins
    tables = migrated.tables
    connections = migrated.connections
  } else {
    const parsed = parseNewShape(obj, warnings)
    origins = parsed.origins
    tables = parsed.tables
    connections = parsed.connections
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
    origins,
    tables,
    connections,
  }

  if (typeof obj.name !== 'string') {
    warnings.push('Falta `name`; se usó default.')
  }

  return { ok: true, process, warnings }
}

// ─── Shape nuevo (origins/tables/connections) ────────────────────────────────

function parseNewShape(
  obj: Record<string, unknown>,
  warnings: string[],
): { origins: Origin[]; tables: Process['tables']; connections: Connection[] } {
  let origins: Origin[] = []
  if (Array.isArray(obj.origins)) {
    origins = obj.origins as Origin[]
  } else if (obj.origins === undefined) {
    warnings.push('`origins` no estaba presente; se usó lista vacía.')
  } else {
    warnings.push('`origins` no es un array; se ignoró.')
  }

  const tablesRaw = obj.tables as Record<string, unknown> | undefined
  const tables: Process['tables'] = { bronze: [], silver: [], gold: [] }
  if (tablesRaw && typeof tablesRaw === 'object') {
    for (const layer of ['bronze', 'silver', 'gold'] as Layer[]) {
      const list = tablesRaw[layer]
      if (list === undefined) {
        warnings.push(`tables.${layer} no estaba presente; se usó lista vacía.`)
        continue
      }
      if (!Array.isArray(list)) {
        warnings.push(`tables.${layer} no es un array; se ignoró.`)
        continue
      }
      tables[layer] = list as Table[]
    }
  } else if (obj.tables === undefined) {
    warnings.push('`tables` no estaba presente; se usaron listas vacías.')
  } else {
    warnings.push('`tables` no es un objeto; se ignoró.')
  }

  let connections: Connection[] = []
  if (Array.isArray(obj.connections)) {
    connections = obj.connections as Connection[]
  } else if (obj.connections === undefined) {
    warnings.push('`connections` no estaba presente; se usó lista vacía.')
  } else {
    warnings.push('`connections` no es un array; se ignoró.')
  }

  return { origins, tables, connections }
}

// ─── Migración del shape legacy (prototipo02) ────────────────────────────────

type LegacyMapping = Mapping
type LegacyBeforeItem = BeforeItem

type LegacyBronzeSource = {
  name?: string
  system?: string
  description?: string
  contact?: string
  type?: 'TEXT' | 'DATABASE' | 'BINARY'
  text?: unknown
  database?: unknown
}

type LegacyDestination = {
  schema?: string
  table?: string
  distributionKey?: string
  sortKey?: string
  encode?: string
}

type LegacyNonBronzeSource = {
  schema?: string
  table?: string
  filter?: string
}

type LegacyBronzeStep = {
  id?: number
  source?: LegacyBronzeSource
  destination?: LegacyDestination
  mappings?: LegacyMapping[]
  before?: LegacyBeforeItem[]
}

type LegacyNonBronzeStep = {
  id?: number
  source?: LegacyNonBronzeSource
  destination?: LegacyDestination
  mappings?: LegacyMapping[]
  before?: LegacyBeforeItem[]
}

function migrateLegacyStages(
  stages: Record<string, unknown>,
  warnings: string[],
): { origins: Origin[]; tables: Process['tables']; connections: Connection[] } {
  const origins: Origin[] = []
  const tables: Process['tables'] = { bronze: [], silver: [], gold: [] }
  const connections: Connection[] = []

  // Map de "schema.table" del destination de cada tabla creada → NodeRef.
  // Se usa para resolver el source de los silver/gold (que matchea por destino previo).
  const destIndex = new Map<string, NodeRef>()

  let originId = 1
  let connectionId = 1
  const nextTableId: Record<Layer, number> = { bronze: 1, silver: 1, gold: 1 }

  // ─── Bronze: cada step se parte en Origin + Table bronze + Connection ────
  const bronzeList = Array.isArray(stages.bronze) ? (stages.bronze as LegacyBronzeStep[]) : []
  if (stages.bronze !== undefined && !Array.isArray(stages.bronze)) {
    warnings.push('stages.bronze no es un array; se ignoró.')
  }
  for (const step of bronzeList) {
    const src = step.source ?? {}
    const dst = step.destination ?? {}

    const origin = buildOriginFromLegacy(originId++, src)
    origins.push(origin)

    const tableId = nextTableId.bronze++
    const table: Table = {
      id: tableId,
      schema: dst.schema ?? '',
      table: dst.table ?? '',
      distributionKey: dst.distributionKey,
      sortKey: dst.sortKey,
      encode: dst.encode,
    }
    tables.bronze.push(table)
    const tableRef: NodeRef = { kind: 'table', layer: 'bronze', id: tableId }
    if (dst.schema && dst.table) {
      destIndex.set(`${dst.schema}.${dst.table}`, tableRef)
    }

    connections.push({
      id: connectionId++,
      from: { kind: 'origin', id: origin.id },
      to: tableRef,
      mappings: step.mappings ?? [],
      before: step.before ?? [],
    })
  }

  // ─── Silver / Gold: cada step = Table + Connection desde el destino previo ─
  for (const layer of ['silver', 'gold'] as const) {
    const list = Array.isArray(stages[layer]) ? (stages[layer] as LegacyNonBronzeStep[]) : []
    if (stages[layer] !== undefined && !Array.isArray(stages[layer])) {
      warnings.push(`stages.${layer} no es un array; se ignoró.`)
    }
    for (const step of list) {
      const src = step.source ?? {}
      const dst = step.destination ?? {}

      const tableId = nextTableId[layer]++
      const table: Table = {
        id: tableId,
        schema: dst.schema ?? '',
        table: dst.table ?? '',
        distributionKey: dst.distributionKey,
        sortKey: dst.sortKey,
        encode: dst.encode,
      }
      tables[layer].push(table)
      const tableRef: NodeRef = { kind: 'table', layer, id: tableId }
      if (dst.schema && dst.table) {
        destIndex.set(`${dst.schema}.${dst.table}`, tableRef)
      }

      const srcKey = src.schema && src.table ? `${src.schema}.${src.table}` : ''
      const fromRef = srcKey ? destIndex.get(srcKey) : undefined

      if (!fromRef) {
        warnings.push(
          `stages.${layer} step #${step.id ?? '?'}: no se encontró el source ${srcKey || '(vacío)'}; la conexión no se creó.`,
        )
        continue
      }

      connections.push({
        id: connectionId++,
        from: fromRef,
        to: tableRef,
        mappings: step.mappings ?? [],
        before: step.before ?? [],
        filter: src.filter,
      })
    }
  }

  return { origins, tables, connections }
}

function buildOriginFromLegacy(id: number, src: LegacyBronzeSource): Origin {
  const common = {
    id,
    name: src.name ?? '',
    system: src.system ?? '',
    description: src.description ?? '',
    contact: src.contact ?? '',
  }
  if (src.type === 'DATABASE') {
    const db = (src.database ?? {}) as {
      server?: string
      database?: string
      description?: string
    }
    return {
      ...common,
      type: 'DATABASE',
      database: {
        server: db.server ?? '',
        database: db.database ?? '',
        description: db.description,
      },
    }
  }
  if (src.type === 'BINARY') {
    return { ...common, type: 'BINARY' }
  }
  // Default y type === 'TEXT'
  const text = (src.text ?? {}) as {
    description?: string
    server?: string
    path?: string
    file?: string
    fileType?: string
    recordType?: 'Fixed Width' | 'Delimited'
    delimiter?: string
    headerLines?: number
    footerLines?: number
    containsFieldTitles?: boolean
    frequency?: string
  }
  return {
    ...common,
    type: 'TEXT',
    text: {
      description: text.description,
      server: text.server ?? '',
      path: text.path ?? '',
      file: text.file ?? '',
      fileType: text.fileType ?? 'TXT',
      recordType: text.recordType ?? 'Fixed Width',
      delimiter: text.delimiter,
      headerLines: text.headerLines ?? 0,
      footerLines: text.footerLines ?? 0,
      containsFieldTitles: text.containsFieldTitles ?? false,
      frequency: text.frequency ?? '',
    },
  }
}

// ─── Exportar ────────────────────────────────────────────────────────────────

export function downloadProcessJson(process: Process, slug: string) {
  const json = JSON.stringify(process, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${slug}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
