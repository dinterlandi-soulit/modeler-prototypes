import type { Process, StageKey, SilverGoldStep } from '../../schema/process';

export interface JsonSpecMapping {
  source_column: string;
  source_type: string;
  transform: string;
  target_column: string;
  target_type: string;
  nullable: string;
  key_flag: string;
}

export interface JsonSpecModel {
  sheet: string;
  model_name: string;
  source_schema: string;
  source_table: string;
  target_schema: string;
  target_table: string;
  raw_source_columns: { column_name: string; data_type: string }[];
  target_columns: { column_name: string; data_type: string }[];
  mappings: JsonSpecMapping[];
}

function stageSheetLabel(stage: StageKey, stepId: number): string {
  switch (stage) {
    case 'silver':
      return `Mapeo · Silver paso ${stepId}`;
    case 'gold':
      return `Mapeo · Gold paso ${stepId}`;
    case 'bronze':
      return `Mapeo · Bronze paso ${stepId}`;
  }
}

function stepToJsonSpec(stage: StageKey, step: SilverGoldStep): JsonSpecModel {
  const src = step.source;
  return {
    sheet: stageSheetLabel(stage, step.id),
    model_name: step.destination.table,
    source_schema: src.schema,
    source_table: src.table,
    target_schema: step.destination.schema,
    target_table: step.destination.table,
    raw_source_columns: step.mappings
      .filter((m) => m.source?.field)
      .map((m) => ({
        column_name: m.source!.field,
        data_type: m.source?.type ?? '',
      })),
    target_columns: step.mappings.map((m) => ({
      column_name: m.destination.field,
      data_type: m.destination.type ?? '',
    })),
    mappings: step.mappings.map((m) => ({
      source_column: m.source?.field ?? '',
      source_type: m.source?.type ?? '',
      transform: m.type === 'FUNCTION' ? (m.function ?? '') : (m.transformation ?? ''),
      target_column: m.destination.field,
      target_type: m.destination.type ?? '',
      nullable: m.destination.nullable === false ? 'NOT NULL' : '',
      key_flag: m.destination.isKey ? 'PK' : '',
    })),
  };
}

export function generateJsonSpec(process: Process): JsonSpecModel[] {
  const out: JsonSpecModel[] = [];
  for (const step of process.stages.silver) out.push(stepToJsonSpec('silver', step));
  for (const step of process.stages.gold) out.push(stepToJsonSpec('gold', step));
  return out;
}
