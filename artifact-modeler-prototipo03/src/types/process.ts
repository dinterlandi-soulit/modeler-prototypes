/**
 * Tipos del estado en memoria de la app (prototipo03).
 *
 * Cambio de arquitectura respecto de prototipo02:
 *   - Los nodos del DAG ahora son **Origin** (en el lane Origen) o **Table**
 *     (en Bronze/Silver/Gold). Un nodo NO contiene mappings.
 *   - Las relaciones entre nodos son **Connection** (flechas). Cada Connection
 *     lleva los mappings y los pre_hooks (before) entre los dos nodos unidos.
 *
 * Items diferidos del shape (NO modelados acá hasta que se retomen):
 *   - destination.materialized por tabla (default 'table' en MVP)
 *   - destination.description / origin.description completas
 *   - destination.field.description por mapping
 *   - validations.validCode como objeto con values: string[]
 */

export type Layer = 'bronze' | 'silver' | 'gold'

export type NodeKind = 'origin' | 'table'

export type Process = {
  name: string
  description: string
  /** ISO YYYY-MM-DD. Auto-actualizado en cada save. */
  lastUpdate: string
  responsible: string
  changeHistory: ChangeHistoryEntry[]
  origins: Origin[]
  tables: {
    bronze: Table[]
    silver: Table[]
    gold: Table[]
  }
  connections: Connection[]
}

export type ChangeHistoryEntry = {
  version: string
  date: string
  author: string
  details: string
}

// ─── Origin (lane Origen — fuera del WH) ─────────────────────────────────────

export type BronzeSourceType = 'TEXT' | 'DATABASE' | 'BINARY'

type OriginBase = {
  id: number
  name: string
  system: string
  description: string
  contact: string
}

export type Origin =
  | (OriginBase & { type: 'TEXT'; text: TextSourceMetadata })
  | (OriginBase & { type: 'DATABASE'; database: DatabaseSourceMetadata })
  | (OriginBase & { type: 'BINARY' })

export type RecordType = 'Fixed Width' | 'Delimited'

export type TextSourceMetadata = {
  description?: string
  server: string
  path: string
  file: string
  /** Ej. TXT, CSV. Texto libre. */
  fileType: string
  recordType: RecordType
  /** Sólo si recordType = 'Delimited'. */
  delimiter?: string
  headerLines: number
  footerLines: number
  containsFieldTitles: boolean
  /** Frecuencia del archivo (Daily, Weekly, OnDemand...). Texto libre por ahora. */
  frequency: string
}

export type DatabaseSourceMetadata = {
  description?: string
  server: string
  database: string
}

// ─── Table (lanes Bronze/Silver/Gold) ────────────────────────────────────────

export type Table = {
  id: number
  schema: string
  table: string
  /** Redshift DISTKEY. Se emite en {{ config(dist=...) }}. */
  distributionKey?: string
  /** Redshift SORTKEY. Si trae lista separada por coma, se parsea al emitir. */
  sortKey?: string
  /** Redshift ENCODE. Default 'auto'. */
  encode?: string
}

// ─── NodeRef — referencia a un Origin o a una Table ──────────────────────────

export type NodeRef =
  | { kind: 'origin'; id: number }
  | { kind: 'table'; layer: Layer; id: number }

export function nodeRefKey(ref: NodeRef): string {
  return ref.kind === 'origin'
    ? `origin:${ref.id}`
    : `table:${ref.layer}:${ref.id}`
}

export function nodeRefEquals(a: NodeRef, b: NodeRef): boolean {
  if (a.kind !== b.kind) return false
  if (a.kind === 'origin' && b.kind === 'origin') return a.id === b.id
  if (a.kind === 'table' && b.kind === 'table')
    return a.layer === b.layer && a.id === b.id
  return false
}

// ─── Connection (flechas del DAG, llevan los mappings) ───────────────────────

export type Connection = {
  id: number
  from: NodeRef
  to: NodeRef
  mappings: Mapping[]
  before: BeforeItem[]
  /** WHERE opcional aplicado al SELECT del source. */
  filter?: string
}

// ─── Mappings ────────────────────────────────────────────────────────────────

export type MappingType = 'DIRECT_MAPPING' | 'TRANSFORMATION' | 'FUNCTION'

export type Mapping = DirectMapping | TransformationMapping | FunctionMapping

type MappingBase = {
  id: number
  destination: MappingDestination
  validations?: Validations
}

export type MappingDestination = {
  field: string
  /** Tipo SQL del destino, ej. VARCHAR(10), DECIMAL(18,0). */
  type: string
  nullable: boolean
  isKey: boolean
}

export type DirectMapping = MappingBase & {
  type: 'DIRECT_MAPPING'
  source: MappingSource
}

export type TransformationMapping = MappingBase & {
  type: 'TRANSFORMATION'
  /** Opcional: si la transformación referencia una columna del source, queda acá. */
  source?: MappingSource
  /** DSL en español o SQL crudo. Se traduce a SQL al exportar. */
  transformation: string
}

export type FunctionMapping = MappingBase & {
  type: 'FUNCTION'
  /** Función que no involucra columnas del source. Ej. ODATE, CURRENT_DATE. */
  function: string
}

export type MappingSource = {
  field: string
  /** Tipo SQL del source, ej. CHAR(2), VARCHAR(10). */
  type: string
  length?: number
  /** Sólo si el archivo origen es Fixed Width. */
  indexStart?: number
  indexEnd?: number
  /** Sólo si el archivo origen es Delimited. Número de columna 1-based. */
  number?: number
  description?: string
  nullable?: boolean
  isKey?: boolean
  isMultibyte?: boolean
}

export type Validations = {
  format?: boolean
  nullOrEmpty?: boolean
  /** Booleano por ahora. Diferido: objeto con values: string[] para accepted_values. */
  validCode?: boolean
}

// ─── Before / pre_hooks ──────────────────────────────────────────────────────

export type BeforeItem = {
  id: number
  description: string
  /** SQL libre. Se emite como pre_hook del {{ config() }} del modelo dbt. */
  sql: string
}

// ─── Factories ───────────────────────────────────────────────────────────────

export function createEmptyProcess(): Process {
  return {
    name: 'Nuevo proceso',
    description: '',
    lastUpdate: new Date().toISOString().slice(0, 10),
    responsible: '',
    changeHistory: [],
    origins: [],
    tables: { bronze: [], silver: [], gold: [] },
    connections: [],
  }
}

export function createStubOrigin(id: number): Origin {
  return {
    id,
    name: '',
    system: '',
    description: '',
    contact: '',
    type: 'TEXT',
    text: {
      server: '',
      path: '',
      file: '',
      fileType: 'TXT',
      recordType: 'Fixed Width',
      headerLines: 0,
      footerLines: 0,
      containsFieldTitles: false,
      frequency: '',
    },
  }
}

export function createStubTable(id: number): Table {
  return { id, schema: '', table: '' }
}

export function createStubConnection(
  id: number,
  from: NodeRef,
  to: NodeRef,
): Connection {
  return { id, from, to, mappings: [], before: [] }
}
