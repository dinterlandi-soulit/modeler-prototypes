import { useMemo, useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { ClipboardPaste, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditableTextCell } from './grid/EditableTextCell';
import { CheckCell } from './grid/CheckCell';
import { KindCell } from './grid/KindCell';
import { TransformationCell } from './grid/TransformationCell';
import { PasteTsvDialog } from './PasteTsvDialog';
import { useProcessStore } from '@/store/process';
import { cn } from '@/lib/utils';
import type { Mapping, Step } from '@/domain/types';

interface Props {
  step: Step;
}

export function MappingsGrid({ step }: Props) {
  const updateMapping = useProcessStore((s) => s.updateMapping);
  const removeMapping = useProcessStore((s) => s.removeMapping);
  const addMapping = useProcessStore((s) => s.addMapping);
  const [pasteOpen, setPasteOpen] = useState(false);

  const columns = useMemo<ColumnDef<Mapping, any>[]>(() => buildColumns(step), [step]);

  const table = useReactTable({
    data: step.mappings,
    columns,
    getCoreRowModel: getCoreRowModel(),
    meta: {
      updateMapping: (mappingId: string, mut: (m: Mapping) => void) =>
        updateMapping(step.id, mappingId, mut),
      removeMapping: (mappingId: string) => removeMapping(step.id, mappingId),
    },
  });

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-muted/20 shrink-0">
        <div className="text-xs text-muted-foreground">
          {step.mappings.length === 0
            ? 'Sin mappings — agregá el primero.'
            : `${step.mappings.length} mappings · doble-click en transformación para editar`}
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={() => setPasteOpen(true)} title="Pegar filas desde Excel/Sheets">
            <ClipboardPaste className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Pegar TSV</span>
          </Button>
          <Button size="sm" variant="secondary" onClick={() => addMapping(step.id)}>
            <Plus className="h-3.5 w-3.5" />
            Mapping
          </Button>
        </div>
      </div>
      <PasteTsvDialog open={pasteOpen} onClose={() => setPasteOpen(false)} step={step} />

      <div className="flex-1 overflow-auto">
        <table className="am-grid">
          <colgroup>
            <col style={{ width: 36 }} />
            {table.getAllColumns().slice(1).map((c) => (
              <col key={c.id} style={{ width: c.getSize() }} />
            ))}
            <col style={{ width: 36 }} />
          </colgroup>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                <th className="am-row-number">#</th>
                {group.headers.slice(1).map((header) => (
                  <th key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
                <th />
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="text-center text-muted-foreground py-8">
                  Sin filas. Click en <strong>+ Mapping</strong>.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row, idx) => (
                <tr key={row.id} className="group">
                  <td className="am-row-number">{idx + 1}</td>
                  {row.getVisibleCells().slice(1).map((cell) => (
                    <td key={cell.id} className={cn(cell.column.columnDef.meta?.tdClass)}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                  <td className="text-center">
                    <button
                      onClick={() => removeMapping(step.id, row.original.id)}
                      className="opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity"
                      title="Eliminar fila"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- Columnas según stage ----------------------------------------------------

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData, TValue> {
    tdClass?: string;
  }
  interface TableMeta<TData> {
    updateMapping: (mappingId: string, mut: (m: Mapping) => void) => void;
    removeMapping: (mappingId: string) => void;
  }
}

const colHelper = createColumnHelper<Mapping>();

function buildColumns(step: Step): ColumnDef<Mapping, any>[] {
  // dummy column[0] usado como filler — el renderer corta `slice(1)` para usar la columna `#`.
  const filler: ColumnDef<Mapping, any> = colHelper.display({
    id: '__row',
    header: '#',
    cell: () => null,
    size: 36,
  }) as ColumnDef<Mapping, any>;

  const cols: ColumnDef<Mapping, any>[] = [
    filler,
    colHelper.accessor('kind', {
      header: 'Tipo',
      size: 110,
      cell: ({ row, table }) => (
        <KindCell
          value={row.original.kind}
          onChange={(k) =>
            table.options.meta!.updateMapping(row.original.id, (m) => {
              m.kind = k;
              if (k === 'DIRECT_MAPPING') {
                m.transformation = undefined;
                m.function = undefined;
              } else if (k === 'FUNCTION') {
                m.transformation = undefined;
              } else {
                m.function = undefined;
              }
            })
          }
        />
      ),
    }),
    colHelper.accessor((m) => m.source?.field ?? '', {
      id: 'src.field',
      header: 'Source · field',
      size: 160,
      cell: ({ row, table }) => (
        <EditableTextCell
          monoFont
          value={row.original.source?.field}
          onChange={(v) =>
            table.options.meta!.updateMapping(row.original.id, (m) => {
              m.source = { ...(m.source ?? {}), field: v };
            })
          }
          placeholder="campo_origen"
        />
      ),
      meta: { tdClass: 'p-0' },
    }),
    colHelper.accessor((m) => m.source?.type ?? '', {
      id: 'src.type',
      header: 'Source · type',
      size: 120,
      cell: ({ row, table }) => (
        <EditableTextCell
          monoFont
          value={row.original.source?.type}
          onChange={(v) =>
            table.options.meta!.updateMapping(row.original.id, (m) => {
              m.source = { ...(m.source ?? {}), type: v };
            })
          }
          placeholder="VARCHAR(10)"
        />
      ),
      meta: { tdClass: 'p-0' },
    }),
  ];

  if (step.stage === 'bronze') {
    cols.push(
      colHelper.accessor((m) => m.source?.length ?? '', {
        id: 'src.length',
        header: 'Len',
        size: 60,
        cell: ({ row, table }) => (
          <EditableTextCell
            type="number"
            value={row.original.source?.length?.toString()}
            onChange={(v) =>
              table.options.meta!.updateMapping(row.original.id, (m) => {
                m.source = { ...(m.source ?? {}), length: v === '' ? undefined : Number(v) };
              })
            }
          />
        ),
        meta: { tdClass: 'p-0' },
      }),
      colHelper.accessor((m) => m.source?.indexStart ?? '', {
        id: 'src.idxStart',
        header: 'Idx·start',
        size: 70,
        cell: ({ row, table }) => (
          <EditableTextCell
            type="number"
            value={row.original.source?.indexStart?.toString()}
            onChange={(v) =>
              table.options.meta!.updateMapping(row.original.id, (m) => {
                m.source = { ...(m.source ?? {}), indexStart: v === '' ? undefined : Number(v) };
              })
            }
          />
        ),
        meta: { tdClass: 'p-0' },
      }),
      colHelper.accessor((m) => m.source?.indexEnd ?? '', {
        id: 'src.idxEnd',
        header: 'Idx·end',
        size: 70,
        cell: ({ row, table }) => (
          <EditableTextCell
            type="number"
            value={row.original.source?.indexEnd?.toString()}
            onChange={(v) =>
              table.options.meta!.updateMapping(row.original.id, (m) => {
                m.source = { ...(m.source ?? {}), indexEnd: v === '' ? undefined : Number(v) };
              })
            }
          />
        ),
        meta: { tdClass: 'p-0' },
      }),
    );
  }

  cols.push(
    colHelper.accessor((m) => m.destination.field, {
      id: 'dst.field',
      header: 'Destination · field',
      size: 170,
      cell: ({ row, table }) => (
        <EditableTextCell
          monoFont
          value={row.original.destination.field}
          onChange={(v) =>
            table.options.meta!.updateMapping(row.original.id, (m) => {
              m.destination.field = v;
            })
          }
          placeholder="campo_destino"
        />
      ),
      meta: { tdClass: 'p-0' },
    }),
    colHelper.accessor((m) => m.destination.type ?? '', {
      id: 'dst.type',
      header: 'Destination · type',
      size: 140,
      cell: ({ row, table }) => (
        <EditableTextCell
          monoFont
          value={row.original.destination.type}
          onChange={(v) =>
            table.options.meta!.updateMapping(row.original.id, (m) => {
              m.destination.type = v;
            })
          }
          placeholder="VARCHAR(10)"
        />
      ),
      meta: { tdClass: 'p-0' },
    }),
    colHelper.display({
      id: 'dst.isKey',
      header: 'Key',
      size: 50,
      cell: ({ row, table }) => (
        <CheckCell
          checked={row.original.destination.isKey}
          onChange={(v) =>
            table.options.meta!.updateMapping(row.original.id, (m) => {
              m.destination.isKey = v;
            })
          }
        />
      ),
      meta: { tdClass: 'p-0' },
    }),
    colHelper.display({
      id: 'dst.nullable',
      header: 'Null?',
      size: 56,
      cell: ({ row, table }) => (
        <CheckCell
          checked={row.original.destination.nullable}
          onChange={(v) =>
            table.options.meta!.updateMapping(row.original.id, (m) => {
              m.destination.nullable = v;
            })
          }
        />
      ),
      meta: { tdClass: 'p-0' },
    }),
    colHelper.display({
      id: 'transform',
      header: 'Transformación / Función',
      size: 320,
      cell: ({ row, table }) => (
        <TransformationCell
          mapping={row.original}
          onUpdate={(mut) => table.options.meta!.updateMapping(row.original.id, mut)}
        />
      ),
      meta: { tdClass: 'p-0' },
    }),
  );

  // Validations: cambian un poco según stage.
  const valKeys: { key: keyof Required<Mapping>['validations']; label: string }[] =
    step.stage === 'bronze'
      ? [
          { key: 'format', label: 'format' },
          { key: 'nullOrEmpty', label: 'nullOrEmpty' },
          { key: 'validCode', label: 'validCode' },
        ]
      : [
          { key: 'nullOrEmpty', label: 'nullOrEmpty' },
          { key: 'validCode', label: 'validCode' },
          { key: 'unique', label: 'unique' },
        ];

  valKeys.forEach(({ key, label }) => {
    cols.push(
      colHelper.display({
        id: `val.${key}`,
        header: label,
        size: 80,
        cell: ({ row, table }) => (
          <CheckCell
            checked={row.original.validations?.[key]}
            onChange={(v) =>
              table.options.meta!.updateMapping(row.original.id, (m) => {
                if (!m.validations) m.validations = {};
                m.validations[key] = v;
              })
            }
          />
        ),
        meta: { tdClass: 'p-0' },
      }),
    );
  });

  return cols;
}
