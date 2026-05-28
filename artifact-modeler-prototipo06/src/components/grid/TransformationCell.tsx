import { useState } from 'react';
import { Code, ExternalLink, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TransformationDialog } from '../TransformationDialog';
import type { Mapping } from '@/domain/types';

interface Props {
  mapping: Mapping;
  onUpdate: (mut: (m: Mapping) => void) => void;
}

// Resume el contenido del mapping según su kind.
// Doble-click sobre el resumen abre el modal con el editor completo.
export function TransformationCell({ mapping, onUpdate }: Props) {
  const [open, setOpen] = useState(false);

  if (mapping.kind === 'DIRECT_MAPPING') {
    return (
      <div className="px-2 py-1 text-xs text-muted-foreground italic select-none">
        — (mapeo directo)
      </div>
    );
  }

  const isFn = mapping.kind === 'FUNCTION';
  const text = isFn ? mapping.function ?? '' : mapping.transformation ?? '';
  const empty = !text.trim();

  return (
    <>
      <button
        onDoubleClick={() => setOpen(true)}
        onClick={(e) => {
          if (e.detail === 2) return; // dejá que onDoubleClick maneje
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === 'F2') {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={cn(
          'group w-full h-full text-left px-2 py-1 flex items-center gap-2',
          'hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          empty && 'text-muted-foreground italic',
        )}
        title="Doble-click para editar"
      >
        {isFn ? (
          <Zap className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
        ) : (
          <Code className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-400" />
        )}
        <span className="font-mono text-xs truncate flex-1">
          {empty ? '(doble-click para editar)' : text}
        </span>
        <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-50 shrink-0" />
      </button>

      <TransformationDialog
        open={open}
        onClose={() => setOpen(false)}
        mapping={mapping}
        onUpdate={onUpdate}
      />
    </>
  );
}
