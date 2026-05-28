/**
 * Tipos del estado en memoria de la app.
 *
 * Replica el shape de SoulIT/process.json (versión vigente del análisis).
 * Items diferidos del shape (NO modelados acá hasta que se retomen):
 *   - destination.materialized por step (default 'table' en MVP)
 *   - destination.description del table
 *   - destination.field.description por mapping
 *   - validations.validCode como objeto con values: string[]
 */

export type Layer = 'bronze' | 'silver' | 'gold'

export type Process = {
  name: string
  description: string
  /** ISO YYYY-MM-DD. Auto-actualizado en cada save. */
  lastUpdate: string
  responsible: string
  changeHistory: ChangeHistoryEntry[]
  stages: {
    bronze: BronzeStep[]
    silver: NonBronzeStep[]
    gold: NonBronzeStep[]
  }
}

export type ChangeHistoryEntry = {
  version: string
  date: string
  author: string
  details: string
}

// ─── Steps ──────────────────────────────────────────────────────────────────

export type Step = BronzeStep | NonBronzeStep

export type BronzeStep = {
  id: number
  source: BronzeSource
  destination: Destination
  mappings: Mapping[]
  before: BeforeItem[]
}

/** Silver y Gold: el source es la destination de otro step previo o una fuente externa. */
export type NonBronzeStep = {
  id: number
  source: NonBronzeSource
  destination: Destination
  mappings: Mapping[]
  before: BeforeItem[]
}

// ─── Source (Bronze) ─────────────────────────────────────────────────────────

export type BronzeSourceType = 'TEXT' | 'DATABASE' | 'BINARY'

type BronzeSourceBase = {
  name: string
  system: string
  description: string
  contact: string
}

export type BronzeSource =
  | (BronzeSourceBase & { type: 'TEXT'; text: TextSourceMetadata })
  | (BronzeSourceBase & { type: 'DATABASE'; database: DatabaseSourceMetadata })
  | (BronzeSourceBase & { type: 'BINARY' })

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

// ─── Source (Silver/Gold) ────────────────────────────────────────────────────

export type NonBronzeSource = {
  schema: string
  table: string
  /** WHERE opcional para el SELECT del modelo. */
  filter?: string
}

// ─── Destination ─────────────────────────────────────────────────────────────

export type Destination = {
  schema: string
  table: string
  /** Redshift DISTKEY. Se emite en {{ config(dist=...) }}. */
  distributionKey?: string
  /** Redshift SORTKEY. Si trae lista separada por coma, se parsea al emitir. */
  sortKey?: string
  /** Redshift ENCODE. Default 'auto'. */
  encode?: string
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

// ─── Factory ─────────────────────────────────────────────────────────────────

export function createEmptyProcess(): Process {
  return {
    name: 'Nuevo proceso',
    description: '',
    lastUpdate: new Date().toISOString().slice(0, 10),
    responsible: '',
    changeHistory: [],
    stages: {
      bronze: [],
      silver: [],
      gold: [],
    },
  }
}
