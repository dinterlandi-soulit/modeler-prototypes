import type {
  BronzeStep,
  Layer,
  Mapping,
  NonBronzeStep,
  Process,
} from '@/types/process'

export type Severity = 'error' | 'warning'

export type IssueScope =
  | { kind: 'process'; field?: string }
  | { kind: 'step'; layer: Layer; stepId: number; field?: string }
  | {
      kind: 'mapping'
      layer: Layer
      stepId: number
      mappingId: number
      field?: string
    }

export type ValidationIssue = {
  severity: Severity
  message: string
  scope: IssueScope
}

export type IssueCount = { errors: number; warnings: number }

export type ValidationReport = {
  issues: ValidationIssue[]
  /** key = `${layer}:${stepId}` — incluye también issues de los mappings del step. */
  byStep: Map<string, ValidationIssue[]>
  /** key = `${layer}:${stepId}:${mappingId}`. */
  byMapping: Map<string, ValidationIssue[]>
  processIssues: ValidationIssue[]
  errorCount: number
  warningCount: number
}

const stepKey = (layer: Layer, stepId: number) => `${layer}:${stepId}`
const mappingKey = (layer: Layer, stepId: number, mid: number) =>
  `${layer}:${stepId}:${mid}`

export function validateProcess(process: Process): ValidationReport {
  const issues: ValidationIssue[] = []

  if (!process.name.trim()) {
    issues.push({
      severity: 'warning',
      message: 'El proceso no tiene nombre.',
      scope: { kind: 'process', field: 'name' },
    })
  }

  // Detectar destinations duplicados a través de todos los steps.
  const dests = new Map<
    string,
    Array<{ layer: Layer; stepId: number }>
  >()
  for (const layer of ['bronze', 'silver', 'gold'] as Layer[]) {
    for (const step of process.stages[layer]) {
      validateStep(step, layer, issues)
      const key = `${step.destination.schema}.${step.destination.table}`
      if (step.destination.schema && step.destination.table) {
        const list = dests.get(key) ?? []
        list.push({ layer, stepId: step.id })
        dests.set(key, list)
      }
    }
  }

  for (const [key, list] of dests) {
    if (list.length > 1) {
      for (const { layer, stepId } of list) {
        issues.push({
          severity: 'error',
          message: `Destination ${key} usada por más de un step (colisión).`,
          scope: { kind: 'step', layer, stepId },
        })
      }
    }
  }

  return aggregate(issues)
}

function validateStep(
  step: BronzeStep | NonBronzeStep,
  layer: Layer,
  issues: ValidationIssue[],
) {
  const stepScope = (field?: string): IssueScope => ({
    kind: 'step',
    layer,
    stepId: step.id,
    ...(field ? { field } : {}),
  })

  if (!step.destination.schema.trim()) {
    issues.push({
      severity: 'error',
      message: 'Falta destination.schema.',
      scope: stepScope('destination.schema'),
    })
  }
  if (!step.destination.table.trim()) {
    issues.push({
      severity: 'error',
      message: 'Falta destination.table.',
      scope: stepScope('destination.table'),
    })
  }

  if (layer !== 'bronze') {
    const ns = step as NonBronzeStep
    if (!ns.source.schema.trim()) {
      issues.push({
        severity: 'error',
        message: 'Falta source.schema.',
        scope: stepScope('source.schema'),
      })
    }
    if (!ns.source.table.trim()) {
      issues.push({
        severity: 'error',
        message: 'Falta source.table.',
        scope: stepScope('source.table'),
      })
    }
  }

  if (step.mappings.length === 0) {
    issues.push({
      severity: 'warning',
      message: 'Step sin mappings.',
      scope: stepScope(),
    })
  }

  const seenFields = new Set<string>()
  const dupFields = new Set<string>()
  for (const m of step.mappings) {
    validateMapping(m, step, layer, issues)
    const f = m.destination.field.trim()
    if (f) {
      if (seenFields.has(f)) dupFields.add(f)
      seenFields.add(f)
    }
  }
  for (const f of dupFields) {
    issues.push({
      severity: 'error',
      message: `Hay más de un mapping con destination.field "${f}".`,
      scope: stepScope(),
    })
  }
}

function validateMapping(
  m: Mapping,
  step: BronzeStep | NonBronzeStep,
  layer: Layer,
  issues: ValidationIssue[],
) {
  const mScope = (field?: string): IssueScope => ({
    kind: 'mapping',
    layer,
    stepId: step.id,
    mappingId: m.id,
    ...(field ? { field } : {}),
  })

  if (!m.destination.field.trim()) {
    issues.push({
      severity: 'error',
      message: 'Falta destination.field.',
      scope: mScope('destination.field'),
    })
  }
  if (!m.destination.type.trim()) {
    issues.push({
      severity: 'warning',
      message: 'Falta destination.type.',
      scope: mScope('destination.type'),
    })
  }

  if (m.type === 'DIRECT_MAPPING') {
    if (!m.source.field.trim()) {
      issues.push({
        severity: 'error',
        message: 'Asignación directa sin source.field.',
        scope: mScope('source.field'),
      })
    }
  } else if (m.type === 'TRANSFORMATION') {
    if (!m.transformation.trim()) {
      issues.push({
        severity: 'error',
        message: 'Transformación vacía.',
        scope: mScope('transformation'),
      })
    }
  } else if (m.type === 'FUNCTION') {
    if (!m.function.trim()) {
      issues.push({
        severity: 'error',
        message: 'Función vacía.',
        scope: mScope('function'),
      })
    }
  }
}

/**
 * Devuelve el mensaje del primer error para un campo dado dentro de una lista de issues.
 * Devuelve null si no hay.
 */
export function findFieldError(
  issues: ValidationIssue[],
  field: string,
): string | null {
  const issue = issues.find(
    (i) =>
      (i.scope.kind === 'step' || i.scope.kind === 'mapping') &&
      i.scope.field === field &&
      i.severity === 'error',
  )
  return issue?.message ?? null
}

function aggregate(issues: ValidationIssue[]): ValidationReport {
  const byStep = new Map<string, ValidationIssue[]>()
  const byMapping = new Map<string, ValidationIssue[]>()
  const processIssues: ValidationIssue[] = []
  let errorCount = 0
  let warningCount = 0

  for (const issue of issues) {
    if (issue.severity === 'error') errorCount++
    else warningCount++

    if (issue.scope.kind === 'process') {
      processIssues.push(issue)
    } else if (issue.scope.kind === 'step') {
      const key = stepKey(issue.scope.layer, issue.scope.stepId)
      const list = byStep.get(key) ?? []
      list.push(issue)
      byStep.set(key, list)
    } else {
      const sKey = stepKey(issue.scope.layer, issue.scope.stepId)
      const sList = byStep.get(sKey) ?? []
      sList.push(issue)
      byStep.set(sKey, sList)

      const mKey = mappingKey(
        issue.scope.layer,
        issue.scope.stepId,
        issue.scope.mappingId,
      )
      const mList = byMapping.get(mKey) ?? []
      mList.push(issue)
      byMapping.set(mKey, mList)
    }
  }

  return {
    issues,
    byStep,
    byMapping,
    processIssues,
    errorCount,
    warningCount,
  }
}

export function countSeverity(issues: ValidationIssue[]): IssueCount {
  let errors = 0
  let warnings = 0
  for (const i of issues) {
    if (i.severity === 'error') errors++
    else warnings++
  }
  return { errors, warnings }
}
