import { translateMapping } from '@/dsl/translate'
import type {
  BronzeStep,
  Layer,
  NonBronzeStep,
  Process,
} from '@/types/process'

/**
 * Genera el SQL del modelo dbt para un step de Silver o Gold.
 * Bronze NO produce un .sql (va a sources.yml) — usar `generateSourceYamlSnippet`.
 */
export function generateModelSql(
  step: NonBronzeStep,
  process: Process,
): string {
  const lines: string[] = []

  // ─── {{ config(...) }} ───
  const cfg: string[] = []
  if (step.destination.schema) {
    cfg.push(`    schema='${step.destination.schema}'`)
  }
  cfg.push(`    materialized='table'`)
  if (step.destination.distributionKey) {
    cfg.push(`    dist='${step.destination.distributionKey}'`)
  }
  if (step.destination.sortKey) {
    const sortCols = step.destination.sortKey
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
    if (sortCols.length > 0) {
      cfg.push(`    sort=[${sortCols.map((c) => `'${c}'`).join(', ')}]`)
    }
  }
  if (step.destination.encode) {
    cfg.push(`    encode='${step.destination.encode}'`)
  }
  if (step.before.length > 0) {
    const hooks = step.before.map((b) => `        ${jinjaTripleQuoted(b.sql)}`)
    cfg.push(`    pre_hook=[\n${hooks.join(',\n')}\n    ]`)
  }
  lines.push(`{{ config(\n${cfg.join(',\n')}\n) }}`)
  lines.push('')

  // ─── SELECT ───
  if (step.mappings.length === 0) {
    lines.push('SELECT *')
  } else {
    lines.push('SELECT')
    step.mappings.forEach((m, idx) => {
      const expr = translateMapping(m)
      const alias = m.destination.field || `col_${m.id}`
      const comma = idx < step.mappings.length - 1 ? ',' : ''
      lines.push(`    ${expr} AS ${alias}${comma}`)
    })
  }

  // ─── FROM ───
  if (step.source.schema && step.source.table) {
    const ref = isInternalRef(
      step.source.schema,
      step.source.table,
      process,
    )
    lines.push(
      ref
        ? `FROM {{ ref('${step.source.table}') }}`
        : `FROM {{ source('${step.source.schema}', '${step.source.table}') }}`,
    )
    if (step.source.filter) {
      lines.push(`WHERE ${step.source.filter}`)
    }
  } else {
    lines.push('-- FROM: source no definido')
  }

  return lines.join('\n')
}

/**
 * Genera el snippet YAML de un Bronze step para `sources.yml`.
 * Solo representa esta source; el ensamble completo es responsabilidad del generador global.
 */
export function generateSourceYamlSnippet(step: BronzeStep): string {
  const name = step.source.name || 'unnamed_source'
  const schema = step.destination.schema || '<schema>'
  const table = step.destination.table || '<table>'
  const desc = step.source.description.trim()

  const lines: string[] = []
  lines.push(`  - name: ${name}`)
  lines.push(`    schema: ${schema}`)
  lines.push(`    tables:`)
  lines.push(`      - name: ${table}`)
  if (desc) {
    lines.push(`        description: "${desc.replace(/"/g, '\\"')}"`)
  }
  if (step.mappings.length > 0) {
    lines.push(`        columns:`)
    for (const m of step.mappings) {
      const field = m.destination.field
      if (!field) continue
      lines.push(`          - name: ${field}`)
      if (m.destination.type) {
        lines.push(`            data_type: ${m.destination.type}`)
      }
      const tests: string[] = []
      if (!m.destination.nullable) tests.push('not_null')
      if (m.destination.isKey) tests.push('unique')
      if (tests.length > 0) {
        lines.push(`            tests:`)
        for (const t of tests) lines.push(`              - ${t}`)
      }
    }
  }
  return lines.join('\n')
}

function jinjaTripleQuoted(s: string): string {
  // Usa string triple-quoted de Jinja para no escapar comillas.
  return `"""${s}"""`
}

function isInternalRef(
  schema: string,
  table: string,
  process: Process,
): boolean {
  for (const layer of ['bronze', 'silver', 'gold'] as Layer[]) {
    for (const s of process.stages[layer]) {
      if (s.destination.schema === schema && s.destination.table === table) {
        return true
      }
    }
  }
  return false
}
