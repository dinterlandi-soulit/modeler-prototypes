import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  value: string | undefined;
  onChange: (next: string) => void;
  placeholder?: string;
  className?: string;
  monoFont?: boolean;
  type?: 'text' | 'number';
}

// Celda con dos estados:
// - reposo: span con el valor (o placeholder gris).
// - edición: input que confirma con Enter / Blur, cancela con Escape.
// Click simple entra en edición.
export function EditableTextCell({
  value,
  onChange,
  placeholder,
  className,
  monoFont,
  type = 'text',
}: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      setDraft(value ?? '');
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [editing, value]);

  function commit() {
    if (editing) {
      const next = draft;
      if ((value ?? '') !== next) onChange(next);
      setEditing(false);
    }
  }

  function cancel() {
    setEditing(false);
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        type={type}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            cancel();
          }
        }}
        className={cn(
          'w-full h-full px-1 py-0.5 text-sm bg-background border-0 outline-none',
          'ring-2 ring-primary ring-inset',
          monoFont && 'font-mono',
          className,
        )}
      />
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => setEditing(true)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === 'F2') {
          e.preventDefault();
          setEditing(true);
        }
      }}
      className={cn(
        'am-cell-editable w-full h-full min-h-[24px] px-1 py-0.5 text-sm truncate',
        !value && 'text-muted-foreground/60 italic',
        monoFont && 'font-mono',
        className,
      )}
      title={value || ''}
    >
      {value || placeholder || ' '}
    </div>
  );
}
