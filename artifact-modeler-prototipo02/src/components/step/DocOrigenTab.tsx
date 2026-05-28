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
  BronzeStep,
  DatabaseSourceMetadata,
  RecordType,
  TextSourceMetadata,
} from '@/types/process'
import { Field, FormGrid, FormSection } from './Field'

export function DocOrigenTab({ step }: { step: BronzeStep }) {
  const update = useProcessStore((s) => s.updateBronzeStep)

  if (step.source.type === 'BINARY') {
    return (
      <p className="text-sm text-muted-foreground">
        El origen es BINARY. No tiene metadata estructurada en el shape actual.
      </p>
    )
  }

  if (step.source.type === 'DATABASE') {
    const patch = (p: Partial<DatabaseSourceMetadata>) =>
      update(step.id, (s) => {
        if (s.source.type !== 'DATABASE') return s
        return { ...s, source: { ...s.source, database: { ...s.source.database, ...p } } }
      })
    return (
      <FormSection title="Origen DATABASE">
        <FormGrid>
          <Field label="Servidor">
            <Input
              value={step.source.database.server}
              onChange={(e) => patch({ server: e.target.value })}
            />
          </Field>
          <Field label="Base">
            <Input
              value={step.source.database.database}
              onChange={(e) => patch({ database: e.target.value })}
            />
          </Field>
        </FormGrid>
        <Field label="Descripción">
          <Input
            value={step.source.database.description ?? ''}
            onChange={(e) => patch({ description: e.target.value || undefined })}
          />
        </Field>
      </FormSection>
    )
  }

  const patch = (p: Partial<TextSourceMetadata>) =>
    update(step.id, (s) => {
      if (s.source.type !== 'TEXT') return s
      return { ...s, source: { ...s.source, text: { ...s.source.text, ...p } } }
    })

  const text = step.source.text

  return (
    <FormSection title="Origen TEXT (archivo)">
      <FormGrid>
        <Field label="Servidor">
          <Input
            value={text.server}
            onChange={(e) => patch({ server: e.target.value })}
            placeholder="powercenter03"
          />
        </Field>
        <Field label="Path">
          <Input
            value={text.path}
            onChange={(e) => patch({ path: e.target.value })}
            placeholder="\\powercenter03\FTPRoot\..."
          />
        </Field>
        <Field label="Archivo">
          <Input
            value={text.file}
            onChange={(e) => patch({ file: e.target.value })}
            placeholder="NV_empresas"
          />
        </Field>
        <Field label="Tipo de archivo">
          <Input
            value={text.fileType}
            onChange={(e) => patch({ fileType: e.target.value })}
            placeholder="TXT"
          />
        </Field>
        <Field label="Formato">
          <Select
            value={text.recordType}
            onValueChange={(v) => patch({ recordType: v as RecordType })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Fixed Width">Fixed Width</SelectItem>
              <SelectItem value="Delimited">Delimited</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        {text.recordType === 'Delimited' ? (
          <Field label="Delimitador">
            <Input
              value={text.delimiter ?? ''}
              onChange={(e) => patch({ delimiter: e.target.value || undefined })}
              placeholder=","
            />
          </Field>
        ) : null}
        <Field label="Header lines">
          <Input
            type="number"
            value={text.headerLines}
            onChange={(e) => patch({ headerLines: Number(e.target.value) || 0 })}
          />
        </Field>
        <Field label="Footer lines">
          <Input
            type="number"
            value={text.footerLines}
            onChange={(e) => patch({ footerLines: Number(e.target.value) || 0 })}
          />
        </Field>
        <Field label="Frecuencia">
          <Input
            value={text.frequency}
            onChange={(e) => patch({ frequency: e.target.value })}
            placeholder="Daily"
          />
        </Field>
      </FormGrid>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox
          checked={text.containsFieldTitles}
          onCheckedChange={(v) => patch({ containsFieldTitles: v === true })}
        />
        Contiene títulos de campos en la primera línea
      </label>
    </FormSection>
  )
}
