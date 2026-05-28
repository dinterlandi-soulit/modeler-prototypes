import type {
  BronzeStep,
  NonBronzeStep,
  Process,
} from '@/types/process'

/**
 * Genera el contenido completo de `sources.yml` agrupando todos los Bronze steps
 * por `destination.schema`.
 *
 * En dbt, `{{ source('<group_name>', '<table>') }}` resuelve por el `name` del
 * source group; usamos `destination.schema` como group name (consistente con
 * la convención del Python existente).
 */
export function generateSourcesYaml(process: Process): string {
  const groups = new Map<string, BronzeStep[]>()
  for (const step of process.stages.bronze) {
    const schema = step.destination.schema
    if (!schema) continue
    const list = groups.get(schema) ?? []
    list.push(step)
    groups.set(schema, list)
  }

  const lines: string[] = ['version: 2', '', 'sources:']
  for (const [schema, steps] of groups) {
    lines.push(`  - name: ${schema}`)
    lines.push(`    schema: ${schema}`)
    lines.push(`    tables:`)
    for (const step of steps) {
      const tbl = step.destination.table
      if (!tbl) continue
      lines.push(`      - name: ${tbl}`)
      if (step.source.description.trim()) {
        lines.push(`        description: ${yamlString(step.source.description)}`)
      }
      const cols = renderSourceColumns(step)
      if (cols.length > 0) {
        lines.push(`        columns:`)
        lines.push(...cols)
      }
    }
  }
  return lines.join('\n') + '\n'
}

/**
 * Genera el `schema.yml` para una carpeta dada (marts/intermediate),
 * a partir de los Silver/Gold steps que se materializan en ella.
 */
export function generateSchemaYaml(steps: NonBronzeStep[]): string {
  const lines: string[] = ['version: 2', '', 'models:']
  for (const step of steps) {
    const name = step.destination.table
    if (!name) continue
    lines.push(`  - name: ${name}`)
    const cols = renderModelColumns(step)
    if (cols.length > 0) {
      lines.push(`    columns:`)
      lines.push(...cols)
    }
  }
  return lines.join('\n') + '\n'
}

function renderSourceColumns(step: BronzeStep): string[] {
  const lines: string[] = []
  for (const m of step.mappings) {
    const field = m.destination.field
    if (!field) continue
    lines.push(`          - name: ${field}`)
    if (m.destination.type) {
      lines.push(`            data_type: ${m.destination.type}`)
    }
    const tests = collectTests(m.destination.isKey, m.destination.nullable)
    if (tests.length > 0) {
      lines.push(`            tests:`)
      for (const t of tests) lines.push(`              - ${t}`)
    }
  }
  return lines
}

function renderModelColumns(step: NonBronzeStep): string[] {
  const lines: string[] = []
  for (const m of step.mappings) {
    const field = m.destination.field
    if (!field) continue
    lines.push(`      - name: ${field}`)
    const tests = collectTests(m.destination.isKey, m.destination.nullable)
    if (tests.length > 0) {
      lines.push(`        tests:`)
      for (const t of tests) lines.push(`          - ${t}`)
    }
  }
  return lines
}

function collectTests(isKey: boolean, nullable: boolean): string[] {
  const out: string[] = []
  if (!nullable) out.push('not_null')
  if (isKey) out.push('unique')
  return out
}

function yamlString(s: string): string {
  // Si tiene caracteres especiales o saltos de línea, escapamos con comillas.
  const trimmed = s.trim()
  if (!/[:#\n"'\\]/.test(trimmed)) return trimmed
  const escaped = trimmed.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  return `"${escaped}"`
}
