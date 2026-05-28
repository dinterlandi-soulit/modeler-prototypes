import { useMemo } from 'react'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type SqlType = {
  value: string
  params: number
  paramLabels?: string[]
}

const SQL_TYPES: SqlType[] = [
  { value: 'VARCHAR', params: 1, paramLabels: ['length'] },
  { value: 'CHAR', params: 1, paramLabels: ['length'] },
  { value: 'DECIMAL', params: 2, paramLabels: ['p', 's'] },
  { value: 'NUMERIC', params: 2, paramLabels: ['p', 's'] },
  { value: 'INTEGER', params: 0 },
  { value: 'SMALLINT', params: 0 },
  { value: 'BIGINT', params: 0 },
  { value: 'DATE', params: 0 },
  { value: 'TIMESTAMP', params: 0 },
  { value: 'BOOLEAN', params: 0 },
  { value: 'FLOAT', params: 0 },
  { value: 'REAL', params: 0 },
  { value: 'TEXT', params: 0 },
]

function parseType(s: string): { base: string; params: string[] } {
  const t = s.trim()
  if (!t) return { base: '', params: [] }
  const m = /^(\w+)\s*(?:\((.*)\))?$/.exec(t)
  if (!m) return { base: t.toUpperCase(), params: [] }
  return {
    base: m[1]!.toUpperCase(),
    params: m[2] ? m[2].split(',').map((p) => p.trim()) : [],
  }
}

function formatType(base: string, params: string[]): string {
  if (!base) return ''
  const clean = params.filter(Boolean)
  return clean.length === 0 ? base : `${base}(${clean.join(',')})`
}

type Props = {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}

export function FieldTypeInput({ value, onChange, placeholder }: Props) {
  const parsed = useMemo(() => parseType(value), [value])
  const def = SQL_TYPES.find((t) => t.value === parsed.base)
  const arity = def?.params ?? 0

  const setBase = (base: string) => {
    const t = SQL_TYPES.find((x) => x.value === base)
    onChange(formatType(base, parsed.params.slice(0, t?.params ?? 0)))
  }

  const setParam = (idx: number, p: string) => {
    const params = [...parsed.params]
    params[idx] = p
    onChange(formatType(parsed.base, params))
  }

  return (
    <div className="flex gap-1.5">
      <Select
        value={parsed.base || undefined}
        onValueChange={setBase}
      >
        <SelectTrigger className="flex-1">
          <SelectValue placeholder={placeholder ?? 'Tipo'} />
        </SelectTrigger>
        <SelectContent>
          {SQL_TYPES.map((t) => (
            <SelectItem key={t.value} value={t.value}>
              {t.value}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {Array.from({ length: arity }).map((_, i) => (
        <Input
          key={i}
          type="number"
          min={0}
          value={parsed.params[i] ?? ''}
          onChange={(e) => setParam(i, e.target.value)}
          placeholder={def?.paramLabels?.[i]}
          className="w-16"
        />
      ))}
    </div>
  )
}
