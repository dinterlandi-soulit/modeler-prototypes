import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useProcessStore } from '@/state/store'
import type {
  BronzeStep,
  BronzeSourceType,
  NonBronzeStep,
} from '@/types/process'
import { useValidationReport } from '@/validation/useValidation'
import { findFieldError } from '@/validation/validate'
import { Field, FormGrid, FormSection } from './Field'

export function BronzeSourceTab({ step }: { step: BronzeStep }) {
  const update = useProcessStore((s) => s.updateBronzeStep)

  const patchCommon = (
    patch: Partial<Pick<BronzeStep['source'], 'name' | 'system' | 'description' | 'contact'>>,
  ) =>
    update(step.id, (s) => ({
      ...s,
      source: { ...s.source, ...patch },
    }))

  const changeType = (type: BronzeSourceType) =>
    update(step.id, (s) => {
      const common = {
        name: s.source.name,
        system: s.source.system,
        description: s.source.description,
        contact: s.source.contact,
      }
      if (type === 'TEXT')
        return {
          ...s,
          source: {
            ...common,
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
        }
      if (type === 'DATABASE')
        return {
          ...s,
          source: {
            ...common,
            type: 'DATABASE',
            database: { server: '', database: '' },
          },
        }
      return { ...s, source: { ...common, type: 'BINARY' } }
    })

  return (
    <FormSection>
      <FormGrid>
        <Field label="Nombre">
          <Input
            value={step.source.name}
            onChange={(e) => patchCommon({ name: e.target.value })}
            placeholder="NV_empresas"
          />
        </Field>
        <Field label="Sistema">
          <Input
            value={step.source.system}
            onChange={(e) => patchCommon({ system: e.target.value })}
            placeholder="NV"
          />
        </Field>
        <Field label="Contacto">
          <Input
            value={step.source.contact}
            onChange={(e) => patchCommon({ contact: e.target.value })}
            placeholder="Juan Pérez"
          />
        </Field>
        <Field label="Tipo de origen">
          <Select
            value={step.source.type}
            onValueChange={(v) => changeType(v as BronzeSourceType)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TEXT">TEXT — archivo</SelectItem>
              <SelectItem value="DATABASE">DATABASE — base externa</SelectItem>
              <SelectItem value="BINARY">BINARY</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </FormGrid>
      <Field label="Descripción">
        <Textarea
          rows={3}
          value={step.source.description}
          onChange={(e) => patchCommon({ description: e.target.value })}
          placeholder="Novedades de Clientes Empresas"
        />
      </Field>
    </FormSection>
  )
}

export function NonBronzeSourceTab({
  step,
  layer,
}: {
  step: NonBronzeStep
  layer: 'silver' | 'gold'
}) {
  const update = useProcessStore((s) => s.updateNonBronzeStep)
  const report = useValidationReport()
  const stepIssues = report.byStep.get(`${layer}:${step.id}`) ?? []
  const schemaError = findFieldError(stepIssues, 'source.schema')
  const tableError = findFieldError(stepIssues, 'source.table')

  const patch = (
    p: Partial<NonBronzeStep['source']>,
  ) => update(layer, step.id, (s) => ({ ...s, source: { ...s.source, ...p } }))

  return (
    <FormSection>
      <FormGrid>
        <Field
          label="Schema"
          hint="Si coincide con el destination de un step previo, se renderiza con {{ ref(...) }}; si no, con {{ source(...) }} y se agrega a sources.yml."
          error={schemaError}
        >
          <Input
            value={step.source.schema}
            onChange={(e) => patch({ schema: e.target.value })}
            placeholder="stg_nv"
            aria-invalid={!!schemaError}
            className={schemaError ? 'border-destructive' : undefined}
          />
        </Field>
        <Field label="Tabla" error={tableError}>
          <Input
            value={step.source.table}
            onChange={(e) => patch({ table: e.target.value })}
            placeholder="nv_empresas"
            aria-invalid={!!tableError}
            className={tableError ? 'border-destructive' : undefined}
          />
        </Field>
      </FormGrid>
      <Field label="Filtro (WHERE opcional)">
        <Textarea
          rows={3}
          value={step.source.filter ?? ''}
          onChange={(e) =>
            patch({ filter: e.target.value || undefined })
          }
          placeholder="proceso_fc = FechaProceso(ODATE)"
        />
      </Field>
    </FormSection>
  )
}
