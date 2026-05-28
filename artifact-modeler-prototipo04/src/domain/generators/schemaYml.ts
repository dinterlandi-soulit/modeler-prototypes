import yaml from 'js-yaml';
import type { Process, SilverGoldStep, StageKey } from '../../schema/process';

interface ColumnTest {
  not_null?: true;
  unique?: true;
  accepted_values?: { arguments: { values: string[] } };
}

interface Column {
  name: string;
  description?: string;
  tests?: (string | ColumnTest)[];
}

interface Model {
  name: string;
  description: string;
  columns: Column[];
}

interface SchemaDoc {
  version: 2;
  models: Model[];
}

function isIntermediateSchema(schema: string): boolean {
  return /inter/i.test(schema);
}

function stepToModel(step: SilverGoldStep): Model {
  return {
    name: step.destination.table,
    description:
      step.destination.description ||
      `Modelo ${step.destination.table} generado desde el proceso de mapeo.`,
    columns: step.mappings.map((m) => {
      const tests: (string | ColumnTest)[] = [];
      if (m.destination.isKey) {
        tests.push('not_null', 'unique');
      } else if (m.destination.nullable === false) {
        tests.push('not_null');
      }
      const col: Column = {
        name: m.destination.field,
        description:
          m.destination.description ||
          (m.destination.type ? `Campo de tipo ${m.destination.type}` : ''),
      };
      if (tests.length > 0) col.tests = tests;
      return col;
    }),
  };
}

/**
 * Genera schema.yml por carpeta destino (marts/ o intermediate/).
 * Devuelve un map { 'marts/schema.yml': '...', 'intermediate/schema.yml': '...' }.
 */
export function generateSchemaYml(process: Process): Record<string, string> {
  const buckets: Record<'marts' | 'intermediate', Model[]> = {
    marts: [],
    intermediate: [],
  };

  const collect = (stage: StageKey) => {
    if (stage === 'bronze') return;
    for (const step of process.stages[stage]) {
      const folder = isIntermediateSchema(step.destination.schema) ? 'intermediate' : 'marts';
      buckets[folder].push(stepToModel(step));
    }
  };
  collect('silver');
  collect('gold');

  const out: Record<string, string> = {};
  for (const [folder, models] of Object.entries(buckets) as ['marts' | 'intermediate', Model[]][]) {
    if (models.length === 0) continue;
    const doc: SchemaDoc = { version: 2, models };
    out[`${folder}/schema.yml`] = yaml.dump(doc, { lineWidth: 120, noRefs: true });
  }

  return out;
}
