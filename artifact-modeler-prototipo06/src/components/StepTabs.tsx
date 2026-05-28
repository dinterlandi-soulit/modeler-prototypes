import { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useProcessStore } from '@/store/process';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import type { StageKind } from '@/domain/types';

const stageStyle: Record<StageKind, string> = {
  bronze: 'bg-bronze text-bronze-foreground',
  silver: 'bg-silver text-silver-foreground',
  gold: 'bg-gold text-gold-foreground',
};

const stageLabel: Record<StageKind, string> = {
  bronze: 'B',
  silver: 'S',
  gold: 'G',
};

export function StepTabs() {
  const proc = useProcessStore((s) => s.proc);
  const activeStepId = useProcessStore((s) => s.activeStepId);
  const setActiveStep = useProcessStore((s) => s.setActiveStep);
  const addStep = useProcessStore((s) => s.addStep);
  const removeStep = useProcessStore((s) => s.removeStep);
  const renameStep = useProcessStore((s) => s.renameStep);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingId]);

  if (!proc) return null;

  function commit() {
    if (editingId) {
      const trimmed = draft.trim();
      if (trimmed) renameStep(editingId, trimmed);
      setEditingId(null);
      setDraft('');
    }
  }

  function startRename(id: string, current: string) {
    setEditingId(id);
    setDraft(current);
  }

  function onDeleteClick(id: string, name: string) {
    if (confirm(`Eliminar el step "${name}"?`)) {
      removeStep(id);
    }
  }

  return (
    <div className="flex items-center border-t border-border bg-muted/50 overflow-x-auto overflow-y-hidden px-1 h-10 shrink-0">
      {proc.steps.map((step) => {
        const isActive = step.id === activeStepId;
        const editing = step.id === editingId;
        return (
          <div
            key={step.id}
            className={cn(
              'group flex items-center gap-1.5 h-full px-2.5 -mb-px border-r border-border cursor-pointer',
              'text-sm select-none',
              isActive
                ? 'bg-background border-b-2 border-b-primary -mb-[1px] text-foreground font-medium'
                : 'text-muted-foreground hover:text-foreground hover:bg-background/60',
            )}
            onClick={() => !editing && setActiveStep(step.id)}
            onDoubleClick={() => startRename(step.id, step.name)}
            title={`${step.stage} · ${step.destination.schema}.${step.destination.table || step.name}`}
          >
            <span
              className={cn(
                'inline-flex h-4 w-4 items-center justify-center rounded text-[10px] font-bold uppercase shrink-0',
                stageStyle[step.stage],
              )}
            >
              {stageLabel[step.stage]}
            </span>
            {editing ? (
              <input
                ref={inputRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commit();
                  if (e.key === 'Escape') {
                    setEditingId(null);
                    setDraft('');
                  }
                }}
                className="h-6 px-1 text-sm bg-background border border-input rounded outline-none focus:ring-2 focus:ring-ring max-w-[200px]"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span className="truncate max-w-[200px]">{step.name}</span>
            )}
            {!editing && (
              <button
                className={cn(
                  'inline-flex h-4 w-4 items-center justify-center rounded hover:bg-destructive/20',
                  isActive ? 'opacity-60 hover:opacity-100' : 'opacity-0 group-hover:opacity-60',
                )}
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteClick(step.id, step.name);
                }}
                title="Eliminar step"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        );
      })}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="inline-flex h-7 w-7 items-center justify-center rounded hover:bg-background/60 text-muted-foreground hover:text-foreground ml-1"
            title="Agregar step"
          >
            <Plus className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onSelect={() => addStep('bronze')}>
            <span className="inline-block h-3 w-3 rounded mr-2 bg-bronze" />
            Bronze step
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => addStep('silver')}>
            <span className="inline-block h-3 w-3 rounded mr-2 bg-silver" />
            Silver step
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => addStep('gold')}>
            <span className="inline-block h-3 w-3 rounded mr-2 bg-gold" />
            Gold step
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
