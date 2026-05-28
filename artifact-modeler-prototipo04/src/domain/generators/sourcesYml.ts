import yaml from 'js-yaml';
import type { Process } from '../../schema/process';

interface SourceTable {
  name: string;
  description?: string;
}

interface Source {
  name: string;
  schema: string;
  tables: SourceTable[];
}

interface SourcesDoc {
  version: 2;
  sources: Source[];
}

/**
 * Genera sources.yml a partir de los pasos Bronze.
 * Un `source:` por schema. Sus tablas son las `destination.table` de los pasos Bronze
 * que apuntan a ese schema.
 */
export function generateSourcesYml(process: Process): string {
  const bySchema = new Map<string, SourceTable[]>();

  for (const step of process.stages.bronze) {
    const schema = step.destination.schema;
    const table = step.destination.table;
    if (!schema || !table) continue;
    const list = bySchema.get(schema) ?? [];
    if (!list.some((t) => t.name === table)) {
      list.push({
        name: table,
        ...(step.source.description ? { description: step.source.description } : {}),
      });
    }
    bySchema.set(schema, list);
  }

  const doc: SourcesDoc = {
    version: 2,
    sources: Array.from(bySchema.entries()).map(([schema, tables]) => ({
      name: schema,
      schema,
      tables,
    })),
  };

  return yaml.dump(doc, { lineWidth: 120, noRefs: true });
}
