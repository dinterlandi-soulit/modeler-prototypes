import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Code, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Mapping } from '@/domain/types';

interface Props {
  open: boolean;
  onClose: () => void;
  mapping: Mapping;
  onUpdate: (mut: (m: Mapping) => void) => void;
}

type BuilderKind = 'CONSTANT' | 'IF_THEN_ELSE' | 'HASH' | 'CAST' | 'CONCAT' | 'CUSTOM';

interface ParsedBuilder {
  kind: BuilderKind;
  constantValue?: string;
  ifCondition?: string;
  ifThen?: string;
  ifElse?: string;
  hashFields?: string;
  castField?: string;
  castType?: string;
  concatFields?: string;
}

// Detección heurística básica del DSL (es solo el primer cut — la fase 3 amplía).
function parse(text: string): ParsedBuilder {
  const t = text.trim();
  if (!t) return { kind: 'CONSTANT', constantValue: '' };

  // Constante literal entre comillas
  const constMatch = t.match(/^['"](.+)['"]$/);
  if (constMatch) return { kind: 'CONSTANT', constantValue: constMatch[1] };

  // SI ... ENTONCES ... SINO ...
  const ifMatch = t.match(/^SI\s+(.+?)\s+ENTONCES\s+(.+?)\s+SINO\s+(.+)$/i);
  if (ifMatch) {
    return { kind: 'IF_THEN_ELSE', ifCondition: ifMatch[1], ifThen: ifMatch[2], ifElse: ifMatch[3] };
  }

  // hash(...) o MD5(...)
  const hashMatch = t.match(/^(?:hash|MD5)\s*\(\s*(.+)\s*\)$/i);
  if (hashMatch) return { kind: 'HASH', hashFields: hashMatch[1] };

  // CAST(x AS type)
  const castMatch = t.match(/^CAST\s*\(\s*(\S+)\s+AS\s+(\S+)\s*\)$/i);
  if (castMatch) return { kind: 'CAST', castField: castMatch[1], castType: castMatch[2] };

  // concat(a, b, c) o a + b + c
  if (/^[\w_\.]+(\s*\+\s*[\w_\.\(\)']+)+$/.test(t) || /^CONCAT\s*\(/i.test(t)) {
    return { kind: 'CONCAT', concatFields: t.replace(/^CONCAT\s*\(|\)$/gi, '') };
  }

  return { kind: 'CUSTOM' };
}

function build(p: ParsedBuilder): string {
  switch (p.kind) {
    case 'CONSTANT':
      return p.constantValue ? `'${p.constantValue.replace(/'/g, "''")}'` : '';
    case 'IF_THEN_ELSE':
      return `SI ${p.ifCondition ?? ''} ENTONCES ${p.ifThen ?? ''} SINO ${p.ifElse ?? ''}`;
    case 'HASH':
      return `hash(${p.hashFields ?? ''})`;
    case 'CAST':
      return `CAST(${p.castField ?? ''} AS ${p.castType ?? ''})`;
    case 'CONCAT':
      return `CONCAT(${p.concatFields ?? ''})`;
    case 'CUSTOM':
      return '';
  }
}

export function TransformationDialog({ open, onClose, mapping, onUpdate }: Props) {
  const isFunction = mapping.kind === 'FUNCTION';
  const initial = isFunction ? mapping.function ?? '' : mapping.transformation ?? '';

  const [text, setText] = useState(initial);
  const [advanced, setAdvanced] = useState(false);
  const [builder, setBuilder] = useState<ParsedBuilder>(() => parse(initial));

  useEffect(() => {
    if (open) {
      const t = isFunction ? mapping.function ?? '' : mapping.transformation ?? '';
      setText(t);
      const p = parse(t);
      setBuilder(p);
      setAdvanced(p.kind === 'CUSTOM' && !!t);
    }
  }, [open, mapping, isFunction]);

  // Cuando se edita en builder, regenera el texto.
  useEffect(() => {
    if (!advanced) {
      const next = build(builder);
      setText(next);
    }
  }, [builder, advanced]);

  function save() {
    onUpdate((m) => {
      if (isFunction) {
        m.function = text;
        m.transformation = undefined;
      } else {
        m.transformation = text;
        m.function = undefined;
      }
    });
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isFunction ? (
              <>
                <Sparkles className="h-4 w-4 text-amber-500" />
                Editar función
              </>
            ) : (
              <>
                <Code className="h-4 w-4 text-violet-500" />
                Editar transformación
              </>
            )}
          </DialogTitle>
          <div className="text-xs text-muted-foreground font-mono">
            destino: <span className="text-foreground">{mapping.destination.field || '<sin campo>'}</span>
            {mapping.source?.field && (
              <>
                {'  ·  '}origen: <span className="text-foreground">{mapping.source.field}</span>
              </>
            )}
          </div>
        </DialogHeader>

        <div className="flex items-center gap-2 mb-2">
          <Button
            variant={advanced ? 'ghost' : 'secondary'}
            size="sm"
            onClick={() => setAdvanced(false)}
            disabled={isFunction}
          >
            Builder
          </Button>
          <Button
            variant={advanced ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setAdvanced(true)}
          >
            Modo avanzado
          </Button>
          <div className="text-[11px] text-muted-foreground ml-auto">
            DSL: SI / ENTONCES / SINO · hash() · CAST(x AS type) · CONCAT(a, b)
          </div>
        </div>

        {!advanced && !isFunction ? (
          <BuilderForm value={builder} onChange={setBuilder} />
        ) : (
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            className={cn(
              'w-full min-h-[180px] font-mono text-sm rounded-md border border-input bg-background px-3 py-2',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            )}
            placeholder={isFunction ? 'p.ej. ODATE fecha del proceso' : "SI campo = 'A' ENTONCES 1 SINO 0"}
          />
        )}

        <div className="mt-3 rounded-md border border-border bg-muted/40 p-3">
          <div className="text-[11px] uppercase tracking-widest text-muted-foreground mb-1">
            Vista previa
          </div>
          <pre className="font-mono text-xs whitespace-pre-wrap text-foreground">
            {text || <span className="text-muted-foreground italic">(vacío)</span>}
          </pre>
        </div>

        <DialogFooter className="mt-4 gap-2">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={save}>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface BuilderProps {
  value: ParsedBuilder;
  onChange: (p: ParsedBuilder) => void;
}

function BuilderForm({ value, onChange }: BuilderProps) {
  function patch(p: Partial<ParsedBuilder>) {
    onChange({ ...value, ...p });
  }
  return (
    <div className="grid gap-3">
      <div>
        <label className="text-xs text-muted-foreground">Tipo</label>
        <Select value={value.kind} onValueChange={(v) => onChange({ kind: v as BuilderKind })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="CONSTANT">Constante</SelectItem>
            <SelectItem value="IF_THEN_ELSE">SI / ENTONCES / SINO</SelectItem>
            <SelectItem value="HASH">Hash</SelectItem>
            <SelectItem value="CAST">Cast de tipo</SelectItem>
            <SelectItem value="CONCAT">Concatenación</SelectItem>
            <SelectItem value="CUSTOM">Personalizada (modo avanzado)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {value.kind === 'CONSTANT' && (
        <Field label="Valor">
          <Input
            value={value.constantValue ?? ''}
            onChange={(e) => patch({ constantValue: e.target.value })}
            placeholder="p.ej. ARG"
          />
        </Field>
      )}

      {value.kind === 'IF_THEN_ELSE' && (
        <div className="grid gap-2">
          <Field label="SI (condición)">
            <Input
              value={value.ifCondition ?? ''}
              onChange={(e) => patch({ ifCondition: e.target.value })}
              placeholder="p.ej. estado = 'A'"
            />
          </Field>
          <Field label="ENTONCES">
            <Input
              value={value.ifThen ?? ''}
              onChange={(e) => patch({ ifThen: e.target.value })}
              placeholder="p.ej. 'ACTIVO'"
            />
          </Field>
          <Field label="SINO">
            <Input
              value={value.ifElse ?? ''}
              onChange={(e) => patch({ ifElse: e.target.value })}
              placeholder="p.ej. 'INACTIVO'"
            />
          </Field>
        </div>
      )}

      {value.kind === 'HASH' && (
        <Field label="Campos a hashear (separados por coma)">
          <Input
            value={value.hashFields ?? ''}
            onChange={(e) => patch({ hashFields: e.target.value })}
            placeholder="p.ej. num_clie, sucursal"
          />
        </Field>
      )}

      {value.kind === 'CAST' && (
        <div className="grid grid-cols-2 gap-2">
          <Field label="Campo">
            <Input
              value={value.castField ?? ''}
              onChange={(e) => patch({ castField: e.target.value })}
              placeholder="num_clie"
            />
          </Field>
          <Field label="Tipo destino">
            <Input
              value={value.castType ?? ''}
              onChange={(e) => patch({ castType: e.target.value })}
              placeholder="INT"
            />
          </Field>
        </div>
      )}

      {value.kind === 'CONCAT' && (
        <Field label="Campos (separados por coma)">
          <Input
            value={value.concatFields ?? ''}
            onChange={(e) => patch({ concatFields: e.target.value })}
            placeholder="apellido, ', ', nombre"
          />
        </Field>
      )}

      {value.kind === 'CUSTOM' && (
        <div className="text-sm text-muted-foreground">
          Usá el <strong>Modo avanzado</strong> para escribir el DSL manualmente.
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1 text-xs text-muted-foreground">
      <span>{label}</span>
      {children}
    </label>
  );
}
