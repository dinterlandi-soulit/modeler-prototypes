// Serializa el estado de la app al shape JSON del contrato del banco
// (recíproco de domain/importJson.ts).

import type { Process, Step, Mapping } from '@/domain/types';

interface RawMapping {
  id: number;
  type: 'DIRECT_MAPPING' | 'TRANSFORMATION' | 'FUNCTION';
  source?: Record<string, unknown>;
  destination: Record<string, unknown>;
  transformation?: string;
  function?: string;
  validations?: Record<string, boolean>;
}

interface RawStep {
  id: number;
  source: unknown;
  destination: unknown;
  mappings: RawMapping[];
  before?: { id: number; description: string; sql: string }[];
}

export function exportProcessSpec(p: Process): unknown {
  return {
    name: p.name,
    description: p.description ?? '',
    lastUpdate: p.lastUpdate,
    responsible: p.responsible,
    changeHistory: p.changeHistory ?? [],
    stages: {
      bronze: p.steps.filter((s) => s.stage === 'bronze').map(stepToRaw),
      silver: p.steps.filter((s) => s.stage === 'silver').map(stepToRaw),
      gold: p.steps.filter((s) => s.stage === 'gold').map(stepToRaw),
    },
  };
}

function stepToRaw(step: Step, index: number): RawStep {
  return {
    id: index + 1,
    source: step.source,
    destination: step.destination,
    mappings: step.mappings.map(mappingToRaw),
    before: (step.before ?? []).map((b, i) => ({
      id: i + 1,
      description: b.description,
      sql: b.sql,
    })),
  };
}

function mappingToRaw(m: Mapping, idx: number): RawMapping {
  const raw: RawMapping = {
    id: idx + 1,
    type: m.kind,
    destination: clean({ ...m.destination }),
  };
  if (m.kind === 'FUNCTION') {
    raw.function = m.function;
  } else {
    if (m.source) raw.source = clean({ ...m.source });
    if (m.transformation) raw.transformation = m.transformation;
  }
  if (m.validations && Object.values(m.validations).some((v) => typeof v === 'boolean')) {
    raw.validations = clean(m.validations as Record<string, boolean>);
  }
  return raw;
}

function clean<T extends Record<string, unknown>>(obj: T): T {
  for (const k of Object.keys(obj)) {
    if (obj[k] === undefined) delete obj[k];
  }
  return obj;
}
