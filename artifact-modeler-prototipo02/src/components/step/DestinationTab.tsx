import { Input } from '@/components/ui/input'
import { useProcessStore } from '@/state/store'
import type {
  BronzeStep,
  Destination,
  Layer,
  NonBronzeStep,
} from '@/types/process'
import { useValidationReport } from '@/validation/useValidation'
import { findFieldError } from '@/validation/validate'
import { Field, FormGrid, FormSection } from './Field'

export function DestinationTab({
  step,
  layer,
}: {
  step: BronzeStep | NonBronzeStep
  layer: Layer
}) {
  const updateBronze = useProcessStore((s) => s.updateBronzeStep)
  const updateNon = useProcessStore((s) => s.updateNonBronzeStep)
  const report = useValidationReport()
  const stepIssues = report.byStep.get(`${layer}:${step.id}`) ?? []
  const schemaError = findFieldError(stepIssues, 'destination.schema')
  const tableError = findFieldError(stepIssues, 'destination.table')

  const patch = (p: Partial<Destination>) => {
    if (layer === 'bronze') {
      updateBronze(step.id, (s) => ({
        ...s,
        destination: { ...s.destination, ...p },
      }))
    } else {
      updateNon(layer, step.id, (s) => ({
        ...s,
        destination: { ...s.destination, ...p },
      }))
    }
  }

  return (
    <FormSection>
      <FormGrid>
        <Field
          label="Schema"
          hint="Se emite como {{ config(schema='...') }} en el modelo dbt."
          error={schemaError}
        >
          <Input
            value={step.destination.schema}
            onChange={(e) => patch({ schema: e.target.value })}
            placeholder="c360_temp"
            aria-invalid={!!schemaError}
            className={schemaError ? 'border-destructive' : undefined}
          />
        </Field>
        <Field
          label="Tabla"
          hint="También es el nombre del archivo .sql."
          error={tableError}
        >
          <Input
            value={step.destination.table}
            onChange={(e) => patch({ table: e.target.value })}
            placeholder="nv_party_indiv"
            aria-invalid={!!tableError}
            className={tableError ? 'border-destructive' : undefined}
          />
        </Field>
      </FormGrid>
      <FormSection title="Config Redshift">
        <FormGrid>
          <Field
            label="Distribution key"
            hint="Se emite en {{ config(dist='...') }}."
          >
            <Input
              value={step.destination.distributionKey ?? ''}
              onChange={(e) =>
                patch({ distributionKey: e.target.value || undefined })
              }
              placeholder="party_id"
            />
          </Field>
          <Field
            label="Sort key"
            hint="Lista separada por coma. Se emite en {{ config(sort=[...]) }}."
          >
            <Input
              value={step.destination.sortKey ?? ''}
              onChange={(e) =>
                patch({ sortKey: e.target.value || undefined })
              }
              placeholder="party_id, proceso_fc"
            />
          </Field>
          <Field label="Encode">
            <Input
              value={step.destination.encode ?? ''}
              onChange={(e) =>
                patch({ encode: e.target.value || undefined })
              }
              placeholder="auto"
            />
          </Field>
        </FormGrid>
      </FormSection>
    </FormSection>
  )
}
