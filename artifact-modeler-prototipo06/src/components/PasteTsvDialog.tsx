import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { ClipboardPaste } from 'lucide-react';
import { useProcessStore } from '@/store/process';
import type { Mapping, MappingKind, Step } from '@/domain/types';

interface Props {
  open: boolean;
  onClose: () => void;
  step: Step;
}

// Parsea TSV/CSV/Excel-paste:
// - separador: tab por default (Excel paste); coma si no hay tabs.
// - primera fila puede ser header (heurística: si la celda 0 matchea encabezados conocidos).
//
// Columnas reconocidas en orden o por header:
//   kind, source.field, source.type, dst.field, dst.type, isKey, nullable, transformation,
//   validations.format, validations.nullOrEmpty, validations.validCode, validations.unique

const COLUMN_ALIASES: Record<string, string> = {
  kind: 'kind',
  tipo: 'kind',
  type: 'kind',
  'source.field': 'src.field',
  'src.field': 'src.field',
  origen: 'src.field',
  'source field': 'src.field',
  'source.type': 'src.type',
  'src.type': 'src.type',
  'source type': 'src.type',
  'dst.field': 'dst.field',
  'destination.field': 'dst.field',
  destino: 'dst.field',
  'destination field': 'dst.field',
  'dst.type': 'dst.type',
  'destination.type': 'dst.type',
  'destination type': 'dst.type',
  iskey: 'dst.isKey',
  key: 'dst.isKey',
  nullable: 'dst.nullable',
  'null?': 'dst.nullable',
  null: 'dst.nullable',
  transformation: 'transformation',
  transformacion: 'transformation',
  transformación: 'transformation',
  formula: 'transformation',
  fórmula: 'transformation',
  format: 'val.format',
  nullorempty: 'val.nullOrEmpty',
  validcode: 'val.validCode',
  unique: 'val.unique',
  función: 'function',
  function: 'function',
};

// Orden default si no hay header (asume orden visual del grid Silver/Gold).
const DEFAULT_ORDER = [
  'kind',
  'src.field',
  'src.type',
  'dst.field',
  'dst.type',
  'dst.isKey',
  'dst.nullable',
  'transformation',
  'val.nullOrEmpty',
  'val.validCode',
  'val.unique',
];

function toBool(v: string): boolean | undefined {
  const x = v.trim().toLowerCase();
  if (!x) return undefined;
  if (['1', 'true', 'sí', 'si', 'yes', '✓', 'x'].includes(x)) return true;
  if (['0', 'false', 'no', '-'].includes(x)) return false;
  return undefined;
}

function parseKind(v: string): MappingKind {
  const x = v.trim().toUpperCase();
  if (x === 'TRANSFORMATION' || x === 'TRANSFORM' || x.startsWith('TRANS')) return 'TRANSFORMATION';
  if (x === 'FUNCTION' || x === 'FUNCIÓN' || x === 'FUNCION') return 'FUNCTION';
  return 'DIRECT_MAPPING';
}

function splitRows(text: string): string[][] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n').filter((l) => l.length > 0);
  // Tab si al menos una línea tiene tabs, sino coma.
  const sep = lines.some((l) => l.includes('\t')) ? '\t' : ',';
  return lines.map((l) => l.split(sep));
}

function detectHeader(firstRow: string[]): string[] | null {
  const lower = firstRow.map((c) => c.trim().toLowerCase());
  const matched = lower.map((c) => COLUMN_ALIASES[c]);
  if (matched.filter(Boolean).length >= Math.min(2, firstRow.length)) {
    return matched.map((m, i) => m ?? `__col${i}`);
  }
  return null;
}

export function PasteTsvDialog({ open, onClose, step }: Props) {
  const updateStep = useProcessStore((s) => s.updateStep);
  const [text, setText] = useState('');
  const [preview, setPreview] = useState<Mapping[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  function rid() {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
    return Math.random().toString(36).slice(2, 12);
  }

  function build() {
    setError(null);
    const rows = splitRows(text);
    if (rows.length === 0) {
      setError('Pegá filas separadas por tabuladores o comas.');
      setPreview(null);
      return;
    }
    let header = detectHeader(rows[0]);
    let dataRows = header ? rows.slice(1) : rows;
    if (!header) header = DEFAULT_ORDER.slice(0, rows[0].length);

    const out: Mapping[] = dataRows.map((cols) => {
      const m: Mapping = {
        id: rid(),
        kind: 'DIRECT_MAPPING',
        source: {},
        destination: { field: '' },
        validations: {},
      };
      header!.forEach((h, i) => {
        const v = (cols[i] ?? '').trim();
        if (!v) return;
        switch (h) {
          case 'kind':
            m.kind = parseKind(v);
            break;
          case 'src.field':
            m.source = { ...m.source, field: v };
            break;
          case 'src.type':
            m.source = { ...m.source, type: v };
            break;
          case 'dst.field':
            m.destination.field = v;
            break;
          case 'dst.type':
            m.destination.type = v;
            break;
          case 'dst.isKey':
            m.destination.isKey = toBool(v);
            break;
          case 'dst.nullable':
            m.destination.nullable = toBool(v);
            break;
          case 'transformation':
            m.transformation = v;
            if (m.kind === 'DIRECT_MAPPING') m.kind = 'TRANSFORMATION';
            break;
          case 'function':
            m.function = v;
            m.kind = 'FUNCTION';
            break;
          case 'val.format':
            m.validations = { ...m.validations, format: toBool(v) };
            break;
          case 'val.nullOrEmpty':
            m.validations = { ...m.validations, nullOrEmpty: toBool(v) };
            break;
          case 'val.validCode':
            m.validations = { ...m.validations, validCode: toBool(v) };
            break;
          case 'val.unique':
            m.validations = { ...m.validations, unique: toBool(v) };
            break;
        }
      });
      return m;
    });
    setPreview(out);
  }

  function apply() {
    if (!preview) return;
    updateStep(step.id, (s) => {
      s.mappings.push(...preview);
    });
    setText('');
    setPreview(null);
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardPaste className="h-4 w-4" />
            Pegar filas desde TSV
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Copiá desde Excel/Google Sheets (Ctrl+C) y pegá acá. La primera fila puede ser un header:{' '}
            <code className="text-foreground">kind, src.field, src.type, dst.field, dst.type, key, null?, transformation, ...</code>
            Si no hay header, se asume el orden visual del grid.
          </p>
        </DialogHeader>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          placeholder={'DIRECT_MAPPING\tnum_clie\tVARCHAR(10)\tparty_id\tDECIMAL(18,0)\ttrue\tfalse'}
          className="w-full min-h-[180px] font-mono text-xs rounded-md border border-input bg-background px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />

        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={build}>
            Previsualizar
          </Button>
          {preview && (
            <div className="text-xs text-muted-foreground self-center">
              {preview.length} filas listas para agregar
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        {preview && preview.length > 0 && (
          <div className="rounded-md border border-border max-h-48 overflow-auto">
            <table className="am-grid">
              <thead>
                <tr>
                  <th>Kind</th>
                  <th>Source</th>
                  <th>→ Destination</th>
                  <th>Transformación</th>
                </tr>
              </thead>
              <tbody>
                {preview.slice(0, 50).map((m) => (
                  <tr key={m.id}>
                    <td className="text-xs">{m.kind}</td>
                    <td className="font-mono text-xs">{m.source?.field || '—'}</td>
                    <td className="font-mono text-xs">{m.destination.field || '—'}</td>
                    <td className="font-mono text-xs truncate max-w-[200px]">
                      {m.transformation || m.function || ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {preview.length > 50 && (
              <div className="text-xs text-muted-foreground text-center py-2 border-t border-border">
                +{preview.length - 50} filas más (se agregan igual)
              </div>
            )}
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={apply} disabled={!preview || preview.length === 0}>
            Agregar {preview ? preview.length : ''} filas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
