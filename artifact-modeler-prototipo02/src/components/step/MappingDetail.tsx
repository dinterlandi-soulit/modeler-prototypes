import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useProcessStore } from '@/state/store'
import type {
  Layer,
  Mapping,
  MappingType,
  Validations,
} from '@/types/process'
import { useValidationReport } from '@/validation/useValidation'
import { findFieldError } from '@/validation/validate'
import { Field, FormGrid, FormSection } from './Field'
import { FieldTypeInput } from './FieldTypeInput'
import { TransformBuilder } from './TransformBuilder'

const TYPE_LABELS: Record<MappingType, string> = {
  DIRECT_MAPPING: 'Asignación directa',
  TRANSFORMATION: 'Transformación',
  FUNCTION: 'Función (sin source)',
}

function changeMappingType(m: Mapping, next: MappingType): Mapping {
  const base = {
    id: m.id,
    destination: m.destination,
    validations: m.validations,
  }
  if (next === 'DIRECT_MAPPING') {
    const source =
      'source' in m && m.source ? m.source : { field: '', type: '' }
    return { ...base, type: 'DIRECT_MAPPING', source }
  }
  if (next === 'TRANSFORMATION') {
    const source = 'source' in m ? m.source : undefined
    const transformation =
      'transformation' in m ? m.transformation : ''
    return { ...base, type: 'TRANSFORMATION', source, transformation }
  }
  const fn = 'function' in m ? m.function : ''
  return { ...base, type: 'FUNCTION', function: fn }
}

type Props = {
  layer: Layer
  stepId: number
  mapping: Mapping | null
}

export function MappingDetail({ layer, stepId, mapping }: Props) {
  const updateMapping = useProcessStore((s) => s.updateMapping)
  const report = useValidationReport()
  const issues = mapping
    ? report.byMapping.get(`${layer}:${stepId}:${mapping.id}`) ?? []
    : []
  const dstFieldError = findFieldError(issues, 'destination.field')
  const srcFieldError = findFieldError(issues, 'source.field')
  const transformError = findFieldError(issues, 'transformation')
  const functionError = findFieldError(issues, 'function')

  if (!mapping) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
        Seleccioná un mapping a la izquierda, o agregá uno nuevo.
      </div>
    )
  }

  const patch = (updater: (m: Mapping) => Mapping) =>
    updateMapping(layer, stepId, mapping.id, updater)

  const setType = (t: MappingType) =>
    patch((m) => changeMappingType(m, t))

  const patchDestination = (
    p: Partial<typeof mapping.destination>,
  ) => patch((m) => ({ ...m, destination: { ...m.destination, ...p } }))

  const patchSourceField = (field: string) =>
    patch((m) => {
      if (m.type === 'FUNCTION') return m
      const source = m.source ?? { field: '', type: '' }
      return { ...m, source: { ...source, field } } as Mapping
    })

  const patchSourceType = (typeStr: string) =>
    patch((m) => {
      if (m.type === 'FUNCTION') return m
      const source = m.source ?? { field: '', type: '' }
      return { ...m, source: { ...source, type: typeStr } } as Mapping
    })

  const patchTransformation = (v: string) =>
    patch((m) =>
      m.type === 'TRANSFORMATION' ? { ...m, transformation: v } : m,
    )

  const patchFunction = (v: string) =>
    patch((m) => (m.type === 'FUNCTION' ? { ...m, function: v } : m))

  const patchValidations = (v: Partial<Validations>) =>
    patch((m) => ({
      ...m,
      validations: { ...(m.validations ?? {}), ...v },
    }))

  const hasSource = mapping.type !== 'FUNCTION'
  const sourceField = hasSource ? mapping.source?.field ?? '' : ''
  const sourceType = hasSource ? mapping.source?.type ?? '' : ''

  return (
    <div className="flex h-full flex-col gap-6 overflow-auto p-6">
      <FormSection title="Tipo">
        <Field label="Tipo de mapping">
          <Select
            value={mapping.type}
            onValueChange={(v) => setType(v as MappingType)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(TYPE_LABELS) as MappingType[]).map((t) => (
                <SelectItem key={t} value={t}>
                  {TYPE_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </FormSection>

      {hasSource ? (
        <FormSection title="Source">
          <FormGrid>
            <Field
              label="Campo"
              htmlFor={`src-field-${mapping.id}`}
              error={srcFieldError}
            >
              <Input
                id={`src-field-${mapping.id}`}
                value={sourceField}
                onChange={(e) => patchSourceField(e.target.value)}
                placeholder="num_clie"
                aria-invalid={!!srcFieldError}
                className={srcFieldError ? 'border-destructive' : undefined}
              />
            </Field>
            <Field label="Tipo SQL">
              <FieldTypeInput
                value={sourceType}
                onChange={patchSourceType}
              />
            </Field>
          </FormGrid>
        </FormSection>
      ) : null}

      <FormSection title="Destination">
        <FormGrid>
          <Field
            label="Campo"
            htmlFor={`dst-field-${mapping.id}`}
            error={dstFieldError}
          >
            <Input
              id={`dst-field-${mapping.id}`}
              value={mapping.destination.field}
              onChange={(e) => patchDestination({ field: e.target.value })}
              placeholder="party_id"
              aria-invalid={!!dstFieldError}
              className={dstFieldError ? 'border-destructive' : undefined}
            />
          </Field>
          <Field label="Tipo SQL">
            <FieldTypeInput
              value={mapping.destination.type}
              onChange={(t) => patchDestination({ type: t })}
            />
          </Field>
        </FormGrid>
        <div className="flex gap-6">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={mapping.destination.isKey}
              onCheckedChange={(v) =>
                patchDestination({ isKey: v === true })
              }
            />
            Clave (isKey) — emite test <code>unique</code>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={!mapping.destination.nullable}
              onCheckedChange={(v) =>
                patchDestination({ nullable: v !== true })
              }
            />
            Not Null — emite test <code>not_null</code>
          </label>
        </div>
      </FormSection>

      {mapping.type === 'TRANSFORMATION' ? (
        <FormSection title="Transformación">
          {transformError ? (
            <p className="text-[11px] font-medium text-destructive">
              {transformError}
            </p>
          ) : null}
          <TransformBuilder
            value={mapping.transformation}
            onChange={patchTransformation}
          />
        </FormSection>
      ) : null}

      {mapping.type === 'FUNCTION' ? (
        <FormSection title="Función">
          <Field
            label="Expresión"
            hint="Función que no involucra columnas del source. Ej: CURRENT_DATE, ODATE fecha del proceso."
            error={functionError}
          >
            <Input
              value={mapping.function}
              onChange={(e) => patchFunction(e.target.value)}
              placeholder="ODATE fecha del proceso"
              aria-invalid={!!functionError}
              className={functionError ? 'border-destructive' : undefined}
            />
          </Field>
        </FormSection>
      ) : null}

      <FormSection title="Validaciones">
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={!!mapping.validations?.format}
              onCheckedChange={(v) => patchValidations({ format: v === true })}
            />
            Validar formato
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={!!mapping.validations?.nullOrEmpty}
              onCheckedChange={(v) =>
                patchValidations({ nullOrEmpty: v === true })
              }
            />
            Validar no nulo / no vacío
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={!!mapping.validations?.validCode}
              onCheckedChange={(v) =>
                patchValidations({ validCode: v === true })
              }
            />
            Validar contra lista de códigos válidos
            <span className="text-xs text-muted-foreground">
              (booleano por ahora · lista de valores diferido)
            </span>
          </label>
        </div>
      </FormSection>
    </div>
  )
}
