import { useMemo } from 'react'
import {
  generateModelSql,
  generateSourceYamlSnippet,
} from '@/generator/sql'
import { useProcessStore } from '@/state/store'
import type {
  BronzeStep,
  Layer,
  NonBronzeStep,
} from '@/types/process'

export function PreviewPane({
  step,
  layer,
}: {
  step: BronzeStep | NonBronzeStep
  layer: Layer
}) {
  const process = useProcessStore((s) => s.process)

  const { kind, content, fileHint } = useMemo(() => {
    if (layer === 'bronze') {
      const yaml = generateSourceYamlSnippet(step as BronzeStep)
      return {
        kind: 'yaml' as const,
        content: yaml,
        fileHint: 'sources.yml (snippet)',
      }
    }
    const sql = generateModelSql(step as NonBronzeStep, process)
    const file = step.destination.table
      ? `${step.destination.table}.sql`
      : 'model.sql'
    return {
      kind: 'sql' as const,
      content: sql,
      fileHint: file,
    }
  }, [layer, step, process])

  return (
    <aside className="flex min-h-0 flex-col overflow-hidden border-l bg-muted/30">
      <div className="flex items-center justify-between border-b px-4 py-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Preview {kind.toUpperCase()}
        </h3>
        <span className="font-mono text-[10px] text-muted-foreground">
          {fileHint}
        </span>
      </div>
      <pre className="min-h-0 flex-1 overflow-auto p-4 font-mono text-[11px] leading-relaxed text-foreground/80">
        {content}
      </pre>
    </aside>
  )
}
