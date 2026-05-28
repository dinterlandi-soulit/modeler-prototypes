// Generación de artefactos por step.
// - Bronze: bloque YAML que se inserta en sources.yml.
// - Silver/Gold: archivo .sql del modelo dbt.

import yaml from 'js-yaml';
import { dslToSql, functionToSql } from './dsl';
import type { Process, Step, BronzeStep, Mapping } from '@/domain/types';

// Slug seguro para nombres de archivo / refs dbt.
export function slug(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function processSlug(p: Process): string {
  return slug(p.name) || 'process';
}

export function stepModelName(step: Step): string {
  // Convención: schema_table → si el schema empieza con stg_, lo mantenemos.
  return slug(`${step.destination.table || step.name}`);
}

// --- SQL por step (Silver/Gold) ----------------------------------------

export function stepToSql(step: Step): string {
  if (step.stage === 'bronze') {
    return bronzeAsPlaceholderSql(step);
  }

  const cfgLines: string[] = [];
  cfgLines.push(`    materialized='${isIntermediate(step) ? 'view' : 'table'}'`);
  if (step.before && step.before.length > 0) {
    const hooks = step.before
      .map((b) => `        ${JSON.stringify(b.sql)}`)
      .join(',\n');
    cfgLines.push(`    pre_hook=[\n${hooks}\n    ]`);
  }

  const config = `{{ config(\n${cfgLines.join(',\n')}\n) }}`;

  // SELECT body
  const selectLines = step.mappings.map((m) => mappingToSelectLine(m)).filter(Boolean);
  const select = selectLines.length
    ? selectLines.join(',\n')
    : '    NULL  -- sin mappings definidos';

  // FROM clause: por ahora un source(...) — la fase 3 puede mejorar referenciando ref(...) según procedencia.
  const srcSchema = step.source.schema;
  const srcTable = step.source.table;
  const fromClause = `FROM {{ source('${srcSchema}', '${srcTable}') }}`;
  const whereClause = step.source.filter ? `WHERE ${step.source.filter}` : '';

  return [
    config,
    '',
    'SELECT',
    select,
    fromClause,
    whereClause,
  ]
    .filter(Boolean)
    .join('\n');
}

function mappingToSelectLine(m: Mapping): string {
  const dst = m.destination.field || '__sin_destino__';
  if (m.kind === 'DIRECT_MAPPING') {
    const src = m.source?.field || 'NULL';
    return `    ${src} AS ${dst}`;
  }
  if (m.kind === 'FUNCTION') {
    return `    ${functionToSql(m.function ?? '')} AS ${dst}`;
  }
  // TRANSFORMATION
  const expr = dslToSql(m.transformation ?? '');
  return `    ${expr || 'NULL'} AS ${dst}`;
}

function bronzeAsPlaceholderSql(step: BronzeStep): string {
  // Bronze no produce SQL en dbt — produce un bloque en sources.yml.
  return [
    `-- BRONZE step: ${step.destination.schema}.${step.destination.table}`,
    `-- Este step no genera un .sql de dbt. Su definición se exporta en sources.yml.`,
    `--`,
    bronzeToSourcesYamlBlock(step).trimEnd(),
  ].join('\n');
}

function isIntermediate(step: Step): boolean {
  return /inter/i.test(step.destination.schema);
}

// --- sources.yml --------------------------------------------------------

export function bronzeToSourcesYamlBlock(step: BronzeStep): string {
  // Devuelve un fragmento parcial del sources.yml para este step (la composición full pasa por buildSourcesYaml).
  const fragment = {
    sources: [
      {
        name: step.destination.schema,
        description: `Datos crudos provenientes de ${step.source.system}`,
        tables: [
          {
            name: step.destination.table,
            description: step.source.description ?? step.source.name ?? '',
            ...(step.mappings.length
              ? {
                  columns: step.mappings.map((m) => ({
                    name: m.destination.field,
                    ...(m.destination.type ? { data_type: m.destination.type } : {}),
                    ...(m.source?.description ? { description: m.source.description } : {}),
                  })),
                }
              : {}),
          },
        ],
      },
    ],
  };
  return yaml.dump(fragment, { lineWidth: 120 });
}

export function buildSourcesYaml(p: Process): string {
  const bySchema = new Map<string, { name: string; tables: any[] }>();
  p.steps
    .filter((s): s is BronzeStep => s.stage === 'bronze')
    .forEach((step) => {
      const schemaName = step.destination.schema;
      if (!bySchema.has(schemaName)) bySchema.set(schemaName, { name: schemaName, tables: [] });
      bySchema.get(schemaName)!.tables.push({
        name: step.destination.table,
        description: step.source.description ?? step.source.name ?? '',
        ...(step.mappings.length
          ? {
              columns: step.mappings.map((m) => ({
                name: m.destination.field,
                ...(m.destination.type ? { data_type: m.destination.type } : {}),
                ...(m.source?.description ? { description: m.source.description } : {}),
              })),
            }
          : {}),
      });
    });
  return yaml.dump({ version: 2, sources: Array.from(bySchema.values()) }, { lineWidth: 120 });
}

// --- schema.yml (tests + descriptions de marts) -------------------------

export function buildSchemaYaml(p: Process): string {
  const models = p.steps
    .filter((s) => s.stage !== 'bronze')
    .map((step) => {
      const columns = step.mappings.map((m) => {
        const tests: string[] = [];
        if (m.destination.isKey || m.validations?.unique) tests.push('unique');
        if (m.destination.nullable === false || m.validations?.nullOrEmpty) tests.push('not_null');
        return {
          name: m.destination.field,
          ...(m.destination.type ? { data_type: m.destination.type } : {}),
          ...(tests.length ? { tests } : {}),
        };
      });
      return {
        name: stepModelName(step),
        ...(step.destination.table ? { description: `Modelo ${step.stage} ${step.destination.table}` } : {}),
        columns,
      };
    });
  return yaml.dump({ version: 2, models }, { lineWidth: 120 });
}
