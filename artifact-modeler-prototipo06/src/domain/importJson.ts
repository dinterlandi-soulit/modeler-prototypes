// Parser permisivo: acepta el shape de SoulIT/process.json (con stages.bronze/silver/gold[])
// y lo aplana al shape interno (steps[] con `stage` en cada uno y nombre derivado de destination.table).

import {
  type Process,
  type Step,
  type Mapping,
  type StageKind,
  type BronzeSource,
  type InternalSource,
  type Destination,
  type MappingKind,
  emptyProcess,
} from './types';

type Json = Record<string, unknown>;

function asObj(v: unknown): Json | undefined {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : undefined;
}
function asArr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}
function asStr(v: unknown): string | undefined {
  return typeof v === 'string' ? v : undefined;
}
function asNum(v: unknown): number | undefined {
  return typeof v === 'number' ? v : undefined;
}
function asBool(v: unknown): boolean | undefined {
  return typeof v === 'boolean' ? v : undefined;
}
function rid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2, 12);
}

// Convierte JSONC (con // y /* */ y comas trailing, tal como SoulIT/process.json) a JSON estricto,
// respetando strings y escapes para no tocar // dentro de un literal.
export function stripJsonc(src: string): string {
  let out = '';
  let i = 0;
  const n = src.length;
  let inString: '"' | "'" | null = null;
  while (i < n) {
    const ch = src[i];
    const next = src[i + 1];
    if (inString) {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += src[i + 1];
        i += 2;
        continue;
      }
      if (ch === inString) inString = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch as '"' | "'";
      out += ch;
      i++;
      continue;
    }
    // line comment
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    // block comment
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    out += ch;
    i++;
  }
  // limpiar comas trailing antes de } o ]
  out = out.replace(/,(\s*[}\]])/g, '$1');
  return out;
}

function readDestination(d: Json | undefined): Destination {
  if (!d) return { schema: '', table: '' };
  return {
    schema: asStr(d.schema) ?? '',
    table: asStr(d.table) ?? '',
    distributionKey: asStr(d.distributionKey),
    sortKey: asStr(d.sortKey),
    encode: asStr(d.encode),
  };
}

function readBronzeSource(s: Json | undefined): BronzeSource {
  if (!s) return { name: '', system: '', type: 'TEXT', text: {} };
  const typeRaw = asStr(s.type);
  const type =
    typeRaw === 'DATABASE' || typeRaw === 'BINARY' ? typeRaw : 'TEXT';
  const text = asObj(s.text);
  const db = asObj(s.database);
  return {
    name: asStr(s.name) ?? '',
    system: asStr(s.system) ?? '',
    description: asStr(s.description),
    contact: asStr(s.contact),
    type,
    text: text
      ? {
          description: asStr(text.description),
          server: asStr(text.server),
          path: asStr(text.path),
          file: asStr(text.file),
          fileType: asStr(text.fileType),
          recordType:
            asStr(text.recordType) === 'Delimited' ? 'Delimited' : 'Fixed Width',
          delimiter: asStr(text.delimiter),
          headerLines: asNum(text.headerLines),
          footerLines: asNum(text.footerLines),
          containsFieldTitles: asBool(text.containsFieldTitles),
          frequency: asStr(text.frequency) as NonNullable<BronzeSource['text']>['frequency'] | undefined,
        }
      : undefined,
    database: db
      ? {
          description: asStr(db.description),
          server: asStr(db.server),
          database: asStr(db.database),
        }
      : undefined,
  };
}

function readInternalSource(s: Json | undefined): InternalSource {
  if (!s) return { schema: '', table: '' };
  return {
    schema: asStr(s.schema) ?? '',
    table: asStr(s.table) ?? '',
    filter: asStr(s.filter),
  };
}

function readMapping(raw: Json): Mapping {
  const typeStr = asStr(raw.type);
  let kind: MappingKind = 'DIRECT_MAPPING';
  if (typeStr === 'TRANSFORMATION') kind = 'TRANSFORMATION';
  else if (typeStr === 'FUNCTION' || typeStr === 'function') kind = 'FUNCTION';
  else if (typeStr === 'DIRECT_MAPPING') kind = 'DIRECT_MAPPING';
  // si la transformation es no vacía y no DIRECT, asumimos TRANSFORMATION
  if (!typeStr && asStr(raw.transformation)) kind = 'TRANSFORMATION';

  const src = asObj(raw.source);
  const dst = asObj(raw.destination);
  const validations = asObj(raw.validations);

  return {
    id: rid(),
    kind,
    source: src
      ? {
          field: asStr(src.field),
          type: asStr(src.type),
          length: asNum(src.length),
          indexStart: asNum(src.indexStart),
          indexEnd: asNum(src.indexEnd),
          number: asNum(src.number),
          description: asStr(src.description),
          nullable: asBool(src.nullable),
          isKey: asBool(src.isKey),
          isMultibyte: asBool(src.isMultibyte),
        }
      : undefined,
    destination: {
      field: asStr(dst?.field) ?? '',
      type: asStr(dst?.type),
      nullable: asBool(dst?.nullable),
      isKey: asBool(dst?.isKey),
    },
    transformation: kind !== 'FUNCTION' ? asStr(raw.transformation) : undefined,
    function: kind === 'FUNCTION' ? asStr(raw.function) : undefined,
    validations: validations
      ? {
          format: asBool(validations.format),
          nullOrEmpty: asBool(validations.nullOrEmpty),
          validCode: asBool(validations.validCode),
          unique: asBool(validations.unique),
        }
      : {},
  };
}

function readStep(raw: Json, stage: StageKind): Step {
  const destination = readDestination(asObj(raw.destination));
  const mappings = asArr(raw.mappings).map((m) => readMapping(m as Json));
  const before = asArr(raw.before).map((b) => {
    const o = b as Json;
    return {
      id: rid(),
      description: asStr(o.description) ?? '',
      sql: asStr(o.sql) ?? '',
    };
  });
  const name = destination.table || `step_${asStr(raw.id) ?? rid().slice(0, 6)}`;
  if (stage === 'bronze') {
    return {
      id: rid(),
      stage: 'bronze',
      name,
      source: readBronzeSource(asObj(raw.source)),
      destination,
      mappings,
      before,
    };
  }
  return {
    id: rid(),
    stage,
    name,
    source: readInternalSource(asObj(raw.source)),
    destination,
    mappings,
    before,
  } as Step;
}

export function parseProcessJson(text: string): Process {
  let root: unknown;
  try {
    root = JSON.parse(stripJsonc(text));
  } catch (e) {
    throw new Error('JSON inválido: ' + (e as Error).message);
  }
  const obj = asObj(root);
  if (!obj) throw new Error('JSON inválido: se esperaba un objeto en la raíz');

  const proc: Process = {
    ...emptyProcess(asStr(obj.name) ?? 'Proceso importado'),
    description: asStr(obj.description) ?? '',
    lastUpdate: asStr(obj.lastUpdate),
    responsible: asStr(obj.responsible),
    changeHistory: asArr(obj.changeHistory).map((e) => {
      const o = e as Json;
      return {
        version: asStr(o.version) ?? '',
        date: asStr(o.date) ?? '',
        author: asStr(o.author) ?? '',
        details: asStr(o.details) ?? '',
      };
    }),
    steps: [],
  };

  const stages = asObj(obj.stages);
  if (!stages) return proc;

  (['bronze', 'silver', 'gold'] as const).forEach((stage) => {
    asArr(stages[stage]).forEach((raw) => {
      proc.steps.push(readStep(raw as Json, stage));
    });
  });

  return proc;
}
