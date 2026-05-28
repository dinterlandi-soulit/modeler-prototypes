import type {
  Process,
  SilverGoldStep,
  StageKey,
  Mapping,
} from '../../schema/process';
import { translateDsl } from '../dsl/toSql';

function isIntermediateSchema(schema: string): boolean {
  return /inter/i.test(schema);
}

function isBronzeSource(process: Process, schema: string, table: string): boolean {
  return process.stages.bronze.some(
    (b) => b.destination.schema === schema && b.destination.table === table,
  );
}

function selectExpression(m: Mapping): string {
  if (m.type === 'FUNCTION') {
    // El "function" del DSL es una expresión libre; pasarla tal cual
    return m.function ?? 'NULL';
  }
  if (m.type === 'DIRECT_MAPPING') {
    // Asignación directa: si no hay transformation explícita, usar el nombre del campo origen
    if (m.transformation && m.transformation.trim()) {
      return translateDsl(m.transformation).sql;
    }
    return m.source?.field ?? 'NULL';
  }
  // TRANSFORMATION
  return translateDsl(m.transformation).sql || (m.source?.field ?? 'NULL');
}

function renderConfig(opts: {
  materialized: string;
  schema: string;
  preHooks: string[];
  indexes: { columns: string[]; type: 'btree' }[];
}): string {
  const lines: string[] = [];
  lines.push(`        materialized='${opts.materialized}',`);
  lines.push(`        schema='${opts.schema}',`);
  if (opts.preHooks.length > 0) {
    const hooks = opts.preHooks.map((h) => `            "${h.replace(/"/g, '\\"')}"`).join(',\n');
    lines.push(`        pre_hook=[\n${hooks}\n        ],`);
  }
  if (opts.indexes.length > 0) {
    const idxLines = opts.indexes
      .map(
        (i) =>
          `            {'columns': [${i.columns.map((c) => `'${c}'`).join(', ')}], 'type': '${i.type}'}`,
      )
      .join(',\n');
    lines.push(`        indexes=[\n${idxLines}\n        ]`);
  } else {
    // remover coma trailing del último
    lines[lines.length - 1] = lines[lines.length - 1].replace(/,\s*$/, '');
  }
  return `{{\n    config(\n${lines.join('\n')}\n    )\n}}`;
}

function renderStep(process: Process, stage: 'silver' | 'gold', step: SilverGoldStep): string {
  const layerLabel = stage === 'silver' ? 'Silver' : 'Marts';
  const folder = isIntermediateSchema(step.destination.schema) ? 'Intermediate' : layerLabel;
  const materialized = step.destination.materialized || (folder === 'Intermediate' ? 'view' : 'table');

  const sourceSchema = step.source.schema;
  const sourceTable = step.source.table;
  const fromExpr = isBronzeSource(process, sourceSchema, sourceTable)
    ? `{{ source('${sourceSchema}', '${sourceTable}') }}`
    : `{{ ref('${sourceTable}') }}`;

  const keyColumns = step.mappings
    .filter((m) => m.destination.isKey)
    .map((m) => m.destination.field);
  const indexes = keyColumns.map((c) => ({ columns: [c], type: 'btree' as const }));

  const preHooks = step.before.map((b) => b.sql).filter(Boolean);

  const config = renderConfig({
    materialized,
    schema: step.destination.schema,
    preHooks,
    indexes,
  });

  const selectLines = step.mappings.map((m) => {
    const expr = selectExpression(m);
    return `    ${expr} AS ${m.destination.field}`;
  });

  const lines: string[] = [];
  lines.push(`-- ${folder} layer: Modelo ${step.destination.table}`);
  lines.push(`-- Materialización: ${materialized}`);
  lines.push('');
  lines.push(config);
  lines.push('');
  lines.push('SELECT');
  lines.push(selectLines.length > 0 ? selectLines.join(',\n') : '    1 AS placeholder_column');
  lines.push(`FROM ${fromExpr}`);
  if (step.source.filter) {
    lines.push(`WHERE ${step.source.filter}`);
  }
  return lines.join('\n') + '\n';
}

/**
 * Devuelve un map { 'marts/<table>.sql': '...', 'intermediate/<table>.sql': '...' }.
 */
export function generateModelSql(process: Process): Record<string, string> {
  const out: Record<string, string> = {};
  const stages: ('silver' | 'gold')[] = ['silver', 'gold'];
  for (const stage of stages) {
    for (const step of process.stages[stage]) {
      const folder = isIntermediateSchema(step.destination.schema) ? 'intermediate' : 'marts';
      out[`${folder}/${step.destination.table}.sql`] = renderStep(process, stage, step);
    }
  }
  // Suppress unused warning for StageKey type
  void (null as unknown as StageKey);
  return out;
}
