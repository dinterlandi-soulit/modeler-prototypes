import { useProcessStore } from '@/store/process';
import { useUiStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { ArrowRight, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { MappingsGrid } from './MappingsGrid';
import { SourceForm } from './SourceForm';
import { DestinationForm } from './DestinationForm';
import { Button } from './ui/button';
import type { Step } from '@/domain/types';

export function StepView() {
  const proc = useProcessStore((s) => s.proc);
  const activeStepId = useProcessStore((s) => s.activeStepId);
  const schemasCollapsed = useUiStore((s) => s.schemasCollapsed);
  const toggleSchemasCollapsed = useUiStore((s) => s.toggleSchemasCollapsed);

  const step = proc?.steps.find((s) => s.id === activeStepId);

  if (!step) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
        No hay step seleccionado. Agregá uno con el botón <span className="font-mono mx-1">+</span>{' '}
        en la barra inferior.
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="border-b border-border bg-card/40 px-4 py-2 flex items-center gap-3 text-sm shrink-0">
        <StageBadge stage={step.stage} />
        <SourceLabel step={step} />
        <ArrowRight className="h-4 w-4 text-muted-foreground" />
        <span className="font-mono">
          {step.destination.schema || '<schema>'}.{step.destination.table || '<table>'}
        </span>
        <span className="ml-auto text-xs text-muted-foreground">
          {step.mappings.length} mappings
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleSchemasCollapsed}
          title={schemasCollapsed ? 'Expandir source/destination schema' : 'Colapsar source/destination schema'}
          className="h-7 px-2 text-xs"
        >
          {schemasCollapsed ? (
            <ChevronsUpDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronsDownUp className="h-3.5 w-3.5" />
          )}
          <span className="hidden md:inline">
            {schemasCollapsed ? 'Mostrar schemas' : 'Ocultar schemas'}
          </span>
        </Button>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden min-h-0">
        {!schemasCollapsed && (
          <div
            className="flex flex-row overflow-hidden border-b border-border"
            style={{ flex: '0 0 40%' }}
          >
            <section className="flex-1 flex flex-col border-r border-border overflow-hidden min-w-0">
              <header className="px-3 h-8 flex items-center text-xs uppercase tracking-widest text-muted-foreground bg-muted/30 border-b border-border shrink-0">
                Source schema
              </header>
              <div className="flex-1 overflow-auto">
                <SourceForm step={step} />
              </div>
            </section>
            <section className="flex-1 flex flex-col overflow-hidden min-w-0">
              <header className="px-3 h-8 flex items-center text-xs uppercase tracking-widest text-muted-foreground bg-muted/30 border-b border-border shrink-0">
                Destination schema
              </header>
              <div className="flex-1 overflow-hidden">
                <DestinationForm step={step} />
              </div>
            </section>
          </div>
        )}

        <div className="flex-1 flex flex-col overflow-hidden min-h-0">
          <header className="px-3 h-8 flex items-center text-xs uppercase tracking-widest text-muted-foreground bg-muted/30 border-b border-border shrink-0">
            Mappings
          </header>
          <div className="flex-1 overflow-hidden">
            <MappingsGrid step={step} />
          </div>
        </div>
      </div>
    </div>
  );
}

function StageBadge({ stage }: { stage: Step['stage'] }) {
  const cls =
    stage === 'bronze'
      ? 'bg-bronze text-bronze-foreground'
      : stage === 'silver'
        ? 'bg-silver text-silver-foreground'
        : 'bg-gold text-gold-foreground';
  return (
    <span className={cn('inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider', cls)}>
      {stage}
    </span>
  );
}

function SourceLabel({ step }: { step: Step }) {
  if (step.stage === 'bronze') {
    const src = step.source;
    if (src.type === 'TEXT') {
      return (
        <span className="font-mono text-muted-foreground">
          archivo · {src.text?.file ?? '<sin archivo>'}
        </span>
      );
    }
    if (src.type === 'DATABASE') {
      return (
        <span className="font-mono text-muted-foreground">
          db · {src.database?.database ?? '<sin database>'}
        </span>
      );
    }
    return <span className="font-mono text-muted-foreground">binary</span>;
  }
  return (
    <span className="font-mono text-muted-foreground">
      {step.source.schema || '<schema>'}.{step.source.table || '<table>'}
    </span>
  );
}
