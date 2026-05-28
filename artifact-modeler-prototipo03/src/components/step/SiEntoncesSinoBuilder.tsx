import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  buildConditionDsl,
  parseCondition,
  type ParsedCondition,
} from '@/dsl/translate'
import { Field } from './Field'

type Props = {
  value: string
  onChange: (v: string) => void
}

export function SiEntoncesSinoBuilder({ value, onChange }: Props) {
  const trimmed = value.trim()
  const parsed = parseCondition(value)
  const isInvalid = !parsed && trimmed.length > 0

  if (isInvalid) {
    return (
      <div className="flex flex-col gap-2">
        <p className="rounded border border-amber-500/40 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          El DSL actual no se puede interpretar como Si-Entonces-Sino estructurado.
          Podés editar el texto directamente, o limpiar y arrancar con el builder.
        </p>
        <Textarea
          rows={4}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="font-mono text-xs"
        />
        <Button
          size="sm"
          variant="outline"
          onClick={() => onChange('')}
          className="self-start"
        >
          Limpiar y usar builder
        </Button>
      </div>
    )
  }

  const current: ParsedCondition = parsed ?? { branches: [], elseExpr: '' }

  const update = (next: ParsedCondition) => onChange(buildConditionDsl(next))

  const patchBranch = (
    idx: number,
    p: Partial<{ cond: string; then: string }>,
  ) =>
    update({
      ...current,
      branches: current.branches.map((b, i) =>
        i === idx ? { ...b, ...p } : b,
      ),
    })

  const addBranch = () =>
    update({
      ...current,
      branches: [...current.branches, { cond: '', then: '' }],
    })

  const removeBranch = (idx: number) =>
    update({
      ...current,
      branches: current.branches.filter((_, i) => i !== idx),
    })

  const patchElse = (v: string) => update({ ...current, elseExpr: v })

  if (current.branches.length === 0) {
    return (
      <div className="flex flex-col items-start gap-2 rounded border border-dashed bg-muted/20 px-3 py-4">
        <p className="text-xs text-muted-foreground">
          Sin condiciones todavía.
        </p>
        <Button size="sm" variant="outline" onClick={addBranch}>
          <Plus className="mr-1 h-3 w-3" />
          Si...
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {current.branches.map((b, idx) => (
        <div
          key={idx}
          className="flex flex-col gap-2 rounded border bg-muted/20 p-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {idx === 0 ? 'Si' : 'Sino si'}
            </span>
            {current.branches.length > 1 ? (
              <button
                type="button"
                aria-label="Borrar rama"
                onClick={() => removeBranch(idx)}
                className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>
          <Field label="Condición">
            <Input
              value={b.cond}
              onChange={(e) => patchBranch(idx, { cond: e.target.value })}
              placeholder="CAST(num_clie AS INT) < 1000"
              className="font-mono text-xs"
            />
          </Field>
          <Field label="Entonces">
            <Input
              value={b.then}
              onChange={(e) => patchBranch(idx, { then: e.target.value })}
              placeholder="'00000' || num_clie"
              className="font-mono text-xs"
            />
          </Field>
        </div>
      ))}

      <Button
        size="sm"
        variant="outline"
        onClick={addBranch}
        className="self-start"
      >
        <Plus className="mr-1 h-3 w-3" />
        Sino si...
      </Button>

      <Field
        label="Sino (default)"
        hint="Valor cuando ninguna condición matchea. Opcional — si lo dejás vacío, el CASE no emite ELSE (NULL por defecto)."
      >
        <Input
          value={current.elseExpr}
          onChange={(e) => patchElse(e.target.value)}
          placeholder="num_clie"
          className="font-mono text-xs"
        />
      </Field>
    </div>
  )
}
