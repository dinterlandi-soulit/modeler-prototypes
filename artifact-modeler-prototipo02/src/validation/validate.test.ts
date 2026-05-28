import { describe, expect, it } from 'vitest'
import { createEmptyProcess } from '@/types/process'
import type { BronzeStep, NonBronzeStep, Process } from '@/types/process'
import { validateProcess } from './validate'

const baseBronze = (id: number): BronzeStep => ({
  id,
  source: {
    name: 'NV',
    system: 'NV',
    description: '',
    contact: '',
    type: 'TEXT',
    text: {
      server: '',
      path: '',
      file: '',
      fileType: 'TXT',
      recordType: 'Fixed Width',
      headerLines: 0,
      footerLines: 0,
      containsFieldTitles: false,
      frequency: '',
    },
  },
  destination: { schema: 'stg_nv', table: 'nv_empresas' },
  mappings: [],
  before: [],
})

const baseSilver = (id: number, srcTable = 'nv_empresas'): NonBronzeStep => ({
  id,
  source: { schema: 'stg_nv', table: srcTable },
  destination: { schema: 'c360_temp', table: 'nv_party_indiv' },
  mappings: [],
  before: [],
})

const baseProcess = (): Process => ({
  ...createEmptyProcess(),
  name: 'Test',
})

describe('validateProcess', () => {
  it('proceso vacío warning de nombre + sin steps', () => {
    const p = createEmptyProcess()
    p.name = ''
    const r = validateProcess(p)
    expect(r.errorCount).toBe(0)
    expect(r.warningCount).toBeGreaterThan(0)
    expect(r.processIssues.some((i) => /nombre/.test(i.message))).toBe(true)
  })

  it('step sin destination schema/table → 2 errors', () => {
    const p = baseProcess()
    const step: BronzeStep = {
      ...baseBronze(1),
      destination: { schema: '', table: '' },
    }
    p.stages.bronze.push(step)
    const r = validateProcess(p)
    const stepIssues = r.byStep.get('bronze:1') ?? []
    expect(
      stepIssues.filter((i) => /destination\.schema/.test(i.message)),
    ).toHaveLength(1)
    expect(
      stepIssues.filter((i) => /destination\.table/.test(i.message)),
    ).toHaveLength(1)
  })

  it('silver sin source → errors', () => {
    const p = baseProcess()
    const step: NonBronzeStep = {
      ...baseSilver(1),
      source: { schema: '', table: '' },
    }
    p.stages.silver.push(step)
    const r = validateProcess(p)
    const stepIssues = r.byStep.get('silver:1') ?? []
    expect(
      stepIssues.some((i) => /source\.schema/.test(i.message)),
    ).toBe(true)
    expect(
      stepIssues.some((i) => /source\.table/.test(i.message)),
    ).toBe(true)
  })

  it('mapping DIRECT_MAPPING sin source.field → error', () => {
    const p = baseProcess()
    const step = baseSilver(1)
    step.mappings.push({
      id: 1,
      type: 'DIRECT_MAPPING',
      source: { field: '', type: '' },
      destination: { field: 'party_id', type: 'DECIMAL', nullable: false, isKey: true },
    })
    p.stages.silver.push(step)
    const r = validateProcess(p)
    const issues = r.byMapping.get('silver:1:1') ?? []
    expect(
      issues.some((i) => /source\.field/.test(i.message)),
    ).toBe(true)
  })

  it('mapping sin destination.field → error', () => {
    const p = baseProcess()
    const step = baseSilver(1)
    step.mappings.push({
      id: 1,
      type: 'DIRECT_MAPPING',
      source: { field: 'num_clie', type: 'VARCHAR(10)' },
      destination: { field: '', type: '', nullable: true, isKey: false },
    })
    p.stages.silver.push(step)
    const r = validateProcess(p)
    const issues = r.byMapping.get('silver:1:1') ?? []
    expect(
      issues.some((i) => /destination\.field/.test(i.message)),
    ).toBe(true)
    expect(
      issues.some((i) => /destination\.type/.test(i.message)),
    ).toBe(true)
  })

  it('destinations duplicados → error en ambos', () => {
    const p = baseProcess()
    p.stages.bronze.push(baseBronze(1))
    p.stages.bronze.push({ ...baseBronze(2) })
    const r = validateProcess(p)
    const issues1 = r.byStep.get('bronze:1') ?? []
    const issues2 = r.byStep.get('bronze:2') ?? []
    expect(issues1.some((i) => /colisión|colision/.test(i.message))).toBe(true)
    expect(issues2.some((i) => /colisión|colision/.test(i.message))).toBe(true)
  })

  it('mappings con destination.field duplicado dentro del mismo step', () => {
    const p = baseProcess()
    const step = baseSilver(1)
    step.mappings.push({
      id: 1,
      type: 'DIRECT_MAPPING',
      source: { field: 'a', type: 'INTEGER' },
      destination: { field: 'col_x', type: 'INTEGER', nullable: false, isKey: false },
    })
    step.mappings.push({
      id: 2,
      type: 'DIRECT_MAPPING',
      source: { field: 'b', type: 'INTEGER' },
      destination: { field: 'col_x', type: 'INTEGER', nullable: false, isKey: false },
    })
    p.stages.silver.push(step)
    const r = validateProcess(p)
    const stepIssues = r.byStep.get('silver:1') ?? []
    expect(
      stepIssues.some((i) => /col_x/.test(i.message)),
    ).toBe(true)
  })

  it('proceso completo válido → 0 errors', () => {
    const p = baseProcess()
    const bronze = baseBronze(1)
    bronze.mappings.push({
      id: 1,
      type: 'DIRECT_MAPPING',
      source: { field: 'empresa_id', type: 'VARCHAR(10)' },
      destination: { field: 'empresa_id', type: 'VARCHAR(10)', nullable: false, isKey: true },
    })
    p.stages.bronze.push(bronze)

    const silver = baseSilver(1)
    silver.mappings.push({
      id: 1,
      type: 'DIRECT_MAPPING',
      source: { field: 'empresa_id', type: 'VARCHAR(10)' },
      destination: { field: 'party_id', type: 'DECIMAL(18,0)', nullable: false, isKey: true },
    })
    p.stages.silver.push(silver)

    const r = validateProcess(p)
    expect(r.errorCount).toBe(0)
  })
})
