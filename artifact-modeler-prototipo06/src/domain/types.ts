// Tipos del dominio Artifact Modeler.
// Reflejan SoulIT/process.json (shape vigente, todavía iterando con Daniel).

export type StageKind = 'bronze' | 'silver' | 'gold';

export type MappingKind = 'DIRECT_MAPPING' | 'TRANSFORMATION' | 'FUNCTION';

export type SourceRecordType = 'Fixed Width' | 'Delimited';
export type SourceFileFrequency = 'Daily' | 'Weekly' | 'Monthly' | 'Hourly' | 'OnDemand';

export interface ChangeHistoryEntry {
  version: string;
  date: string;
  author: string;
  details: string;
}

// --- Source descriptors ---------------------------------------------------

// Bronze ingiere archivos/DB externos. Silver/Gold leen tablas Redshift internas.

export type BronzeSourceType = 'TEXT' | 'DATABASE' | 'BINARY';

export interface BronzeTextSource {
  description?: string;
  server?: string;
  path?: string;
  file?: string;
  fileType?: string;
  recordType?: SourceRecordType;
  delimiter?: string;
  headerLines?: number;
  footerLines?: number;
  containsFieldTitles?: boolean;
  frequency?: SourceFileFrequency;
}

export interface BronzeDatabaseSource {
  description?: string;
  server?: string;
  database?: string;
}

export interface BronzeSource {
  name: string;
  system: string;
  description?: string;
  contact?: string;
  type: BronzeSourceType;
  text?: BronzeTextSource;
  database?: BronzeDatabaseSource;
}

export interface InternalSource {
  schema: string;
  table: string;
  filter?: string;
}

// --- Destination ---------------------------------------------------------

export interface Destination {
  schema: string;
  table: string;
  distributionKey?: string;
  sortKey?: string;
  encode?: string;
}

// --- Mapping (rows del grid principal) -----------------------------------

export interface MappingSourceField {
  field?: string;
  type?: string;
  length?: number;
  indexStart?: number;
  indexEnd?: number;
  number?: number;
  description?: string;
  nullable?: boolean;
  isKey?: boolean;
  isMultibyte?: boolean;
}

export interface MappingDestinationField {
  field: string;
  type?: string;
  nullable?: boolean;
  isKey?: boolean;
}

export interface MappingValidations {
  format?: boolean;
  nullOrEmpty?: boolean;
  validCode?: boolean;
  unique?: boolean;
}

export interface Mapping {
  id: string;
  kind: MappingKind;
  source?: MappingSourceField;       // DIRECT_MAPPING o TRANSFORMATION
  destination: MappingDestinationField;
  transformation?: string;            // si kind === TRANSFORMATION
  function?: string;                  // si kind === FUNCTION
  validations?: MappingValidations;
}

// --- Pre-hooks (before[]) ------------------------------------------------

export interface PreHook {
  id: string;
  description: string;
  sql: string;
}

// --- Step ----------------------------------------------------------------

interface StepBase {
  id: string;
  name: string;
  stage: StageKind;
  destination: Destination;
  mappings: Mapping[];
  before?: PreHook[];
}

export interface BronzeStep extends StepBase {
  stage: 'bronze';
  source: BronzeSource;
}

export interface SilverStep extends StepBase {
  stage: 'silver';
  source: InternalSource;
}

export interface GoldStep extends StepBase {
  stage: 'gold';
  source: InternalSource;
}

export type Step = BronzeStep | SilverStep | GoldStep;

// --- Process root --------------------------------------------------------

export interface Process {
  name: string;
  description?: string;
  lastUpdate?: string;
  responsible?: string;
  changeHistory?: ChangeHistoryEntry[];
  steps: Step[]; // mantenemos un array plano ordenado, con `stage` en cada step.
}

// --- Helpers de factory --------------------------------------------------

export function emptyDestination(): Destination {
  return { schema: '', table: '' };
}

export function emptyBronzeSource(): BronzeSource {
  return { name: '', system: '', type: 'TEXT', text: {} };
}

export function emptyInternalSource(): InternalSource {
  return { schema: '', table: '' };
}

export function emptyMapping(): Mapping {
  return {
    id: cryptoRandomId(),
    kind: 'DIRECT_MAPPING',
    source: { field: '' },
    destination: { field: '' },
    validations: {},
  };
}

export function emptyStep(stage: StageKind, name = 'nuevo_step'): Step {
  const base = {
    id: cryptoRandomId(),
    name,
    destination: emptyDestination(),
    mappings: [],
    before: [],
  };
  if (stage === 'bronze') {
    return { ...base, stage, source: emptyBronzeSource() };
  }
  if (stage === 'silver') {
    return { ...base, stage, source: emptyInternalSource() };
  }
  return { ...base, stage, source: emptyInternalSource() };
}

export function emptyProcess(name = 'Nuevo proceso'): Process {
  return {
    name,
    description: '',
    steps: [],
  };
}

function cryptoRandomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2, 12);
}
