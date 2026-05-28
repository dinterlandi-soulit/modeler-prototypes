import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Field, FormGrid } from './Field'
import { FieldTypeInput } from './FieldTypeInput'
import { SiEntoncesSinoBuilder } from './SiEntoncesSinoBuilder'

type TransformKind =
  | 'raw'
  | 'constant'
  | 'cast'
  | 'concat'
  | 'hash'
  | 'condition'

const KIND_LABELS: Record<TransformKind, string> = {
  raw: 'SQL crudo',
  constant: 'Constante',
  cast: 'CAST',
  concat: 'Concat (||)',
  hash: 'Hash subrogada',
  condition: 'Si-Entonces-Sino (DSL)',
}

function detectKind(value: string): TransformKind {
  const t = value.trim()
  if (!t) return 'raw'
  if (/^Constante\s*=/i.test(t)) return 'constant'
  if (/^clave\s+subrogada\s+hash\s*\(/i.test(t)) return 'hash'
  if (/^CAST\s*\(.*\)\s*$/i.test(t)) return 'cast'
  if (/^Si\s/i.test(t)) return 'condition'
  return 'raw'
}

type FormProps = {
  value: string
  onChange: (v: string) => void
}

function ConstantForm({ value, onChange }: FormProps) {
  const m = /^Constante\s*=\s*['"]?(.*?)['"]?\s*$/i.exec(value.trim())
  const constVal = m?.[1] ?? ''
  return (
    <Field
      label="Valor constante"
      hint="Se emite como literal SQL entre comillas simples."
    >
      <Input
        value={constVal}
        onChange={(e) => onChange(`Constante = '${e.target.value}'`)}
        placeholder="N"
      />
    </Field>
  )
}

function HashForm({ value, onChange }: FormProps) {
  const m = /^clave\s+subrogada\s+hash\s*\((.*)\)\s*$/i.exec(value.trim())
  const cols = m?.[1] ?? ''
  return (
    <Field
      label="Columnas (separadas por coma)"
      hint="Genera MD5(COALESCE(CAST(... AS VARCHAR),'') || '-' || ...) por cada columna."
    >
      <Input
        value={cols}
        onChange={(e) =>
          onChange(`clave subrogada hash(${e.target.value})`)
        }
        placeholder="num_clie, proceso_fc"
      />
    </Field>
  )
}

function CastForm({ value, onChange }: FormProps) {
  const m = /^CAST\s*\(\s*(.*?)\s+AS\s+(.*?)\s*\)\s*$/i.exec(value.trim())
  const col = m?.[1] ?? ''
  const targetType = m?.[2] ?? ''
  return (
    <FormGrid>
      <Field label="Columna source">
        <Input
          value={col}
          onChange={(e) =>
            onChange(`CAST(${e.target.value} AS ${targetType})`)
          }
          placeholder="num_clie"
        />
      </Field>
      <Field label="Tipo destino">
        <FieldTypeInput
          value={targetType}
          onChange={(t) => onChange(`CAST(${col} AS ${t})`)}
        />
      </Field>
    </FormGrid>
  )
}

function ConcatForm({ value, onChange }: FormProps) {
  return (
    <Field
      label="Expresión con ||"
      hint="Cada parte separada por || (literal entre comillas o columna). El traductor preserva la expresión tal cual."
    >
      <Textarea
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="font-mono text-xs"
        placeholder="COALESCE(col1, '') || '-' || COALESCE(col2, '')"
      />
    </Field>
  )
}

function ConditionForm({ value, onChange }: FormProps) {
  return <SiEntoncesSinoBuilder value={value} onChange={onChange} />
}

function RawForm({ value, onChange }: FormProps) {
  return (
    <Field
      label="SQL crudo"
      hint="Se inserta tal cual en el SELECT como expresión de la columna."
    >
      <Textarea
        rows={5}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="font-mono text-xs"
        placeholder="MD5(...) || ..."
      />
    </Field>
  )
}

type Props = {
  value: string
  onChange: (v: string) => void
}

export function TransformBuilder({ value, onChange }: Props) {
  const detected = detectKind(value)
  const [override, setOverride] = useState<TransformKind | null>(null)
  const kind = override ?? detected

  const changeKind = (k: TransformKind) => {
    setOverride(k)
    onChange('')
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border bg-card p-3">
      <Field
        label="Tipo de transformación"
        hint={
          override
            ? 'Tipo elegido manualmente.'
            : 'Auto-detectado a partir del contenido.'
        }
      >
        <Select value={kind} onValueChange={(v) => changeKind(v as TransformKind)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(KIND_LABELS) as TransformKind[]).map((k) => (
              <SelectItem key={k} value={k}>
                {KIND_LABELS[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {kind === 'constant' && <ConstantForm value={value} onChange={onChange} />}
      {kind === 'hash' && <HashForm value={value} onChange={onChange} />}
      {kind === 'cast' && <CastForm value={value} onChange={onChange} />}
      {kind === 'concat' && <ConcatForm value={value} onChange={onChange} />}
      {kind === 'condition' && (
        <ConditionForm value={value} onChange={onChange} />
      )}
      {kind === 'raw' && <RawForm value={value} onChange={onChange} />}
    </div>
  )
}
