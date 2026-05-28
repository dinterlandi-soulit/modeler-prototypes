import type { NonBronzeStep, Process } from '@/types/process'
import { toSlug } from '@/lib/slug'
import { generateModelSql } from './sql'
import { generateSchemaYaml, generateSourcesYaml } from './yaml'

export type GeneratedOutput = {
  slug: string
  files: Record<string, string>
}

/**
 * Arma el árbol completo de archivos del proyecto dbt a partir del Process.
 *
 * Estructura emitida (alineada con `Banco Galicia/Ejemplo de respuesta/`):
 *
 *   <slug>.zip
 *   ├── sources.yml                    (si hay Bronze steps)
 *   ├── <slug>.json                    (spec intermedio, mismo shape que process.json)
 *   └── marts/
 *       ├── schema.yml                 (si hay Silver/Gold steps)
 *       └── <model>.sql                (uno por step Silver/Gold)
 *
 * `intermediate/`, seeds y UNION ALL para sub-mapeos están fuera del MVP.
 */
export function generateOutput(process: Process): GeneratedOutput {
  const slug = toSlug(process.name)
  const files: Record<string, string> = {}

  if (process.stages.bronze.length > 0) {
    const sourcesYaml = generateSourcesYaml(process)
    if (sourcesYaml.trim()) files['sources.yml'] = sourcesYaml
  }

  files[`${slug}.json`] = JSON.stringify(process, null, 2) + '\n'

  const martsSteps: NonBronzeStep[] = [
    ...process.stages.silver,
    ...process.stages.gold,
  ]

  if (martsSteps.length > 0) {
    files['marts/schema.yml'] = generateSchemaYaml(martsSteps)
    for (const step of martsSteps) {
      const name = step.destination.table || `model_${step.id}`
      files[`marts/${name}.sql`] = generateModelSql(step, process) + '\n'
    }
  }

  return { slug, files }
}

export { generateSourcesYaml, generateSchemaYaml } from './yaml'
export { generateModelSql, generateSourceYamlSnippet } from './sql'
