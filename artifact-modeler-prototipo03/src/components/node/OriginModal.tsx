import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Field, FormGrid, FormSection } from '@/components/step/Field'
import { useProcessStore } from '@/state/store'
import type {
  BronzeSourceType,
  DatabaseSourceMetadata,
  Origin,
  RecordType,
  TextSourceMetadata,
} from '@/types/process'

export default function OriginModal() {
  const selected = useProcessStore((s) => s.selected)
  const clearSelection = useProcessStore((s) => s.clearSelection)
  const origin = useProcessStore((s) => {
    if (s.selected?.type !== 'node' || s.selected.node.kind !== 'origin')
      return null
    const id = s.selected.node.id
    return s.process.origins.find((o) => o.id === id) ?? null
  })
  const updateOrigin = useProcessStore((s) => s.updateOrigin)

  if (
    !selected ||
    selected.type !== 'node' ||
    selected.node.kind !== 'origin' ||
    !origin
  )
    return null

  const patchCommon = (
    p: Partial<Pick<Origin, 'name' | 'system' | 'description' | 'contact'>>,
  ) =>
    updateOrigin(origin.id, (o) => ({ ...o, ...p }))

  const changeType = (type: BronzeSourceType) =>
    updateOrigin(origin.id, (o) => {
      const common = {
        id: o.id,
        name: o.name,
        system: o.system,
        description: o.description,
        contact: o.contact,
      }
      if (type === 'TEXT')
        return {
          ...common,
          type: 'TEXT',
          text: {
            server: '',
            path: '',
            file: '',
            fileType: 'TXT',
            recordType: 'Fixed Width',
            headerLines: 0,
            footerLines: 0,
            containsFieldTitles: false,
            frequency: '',
          },
        }
      if (type === 'DATABASE')
        return {
          ...common,
          type: 'DATABASE',
          database: { server: '', database: '' },
        }
      return { ...common, type: 'BINARY' }
    })

  const title = origin.name || 'Origen sin nombre'

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) clearSelection()
      }}
    >
      <DialogContent className="flex max-h-[90vh] w-[800px] max-w-[90vw] flex-col gap-0 p-0 sm:max-w-[90vw]">
        <header className="flex items-center gap-3 border-b px-6 py-4">
          <DialogTitle className="text-base font-medium">{title}</DialogTitle>
          <span className="rounded bg-sky-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-sky-900 dark:bg-sky-950 dark:text-sky-200">
            Origen
          </span>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-auto p-6">
          <FormSection title="Datos generales">
            <FormGrid>
              <Field label="Nombre">
                <Input
                  value={origin.name}
                  onChange={(e) => patchCommon({ name: e.target.value })}
                  placeholder="NV_empresas"
                />
              </Field>
              <Field label="Sistema">
                <Input
                  value={origin.system}
                  onChange={(e) => patchCommon({ system: e.target.value })}
                  placeholder="NV"
                />
              </Field>
              <Field label="Contacto">
                <Input
                  value={origin.contact}
                  onChange={(e) => patchCommon({ contact: e.target.value })}
                  placeholder="Juan Pérez"
                />
              </Field>
              <Field label="Tipo de origen">
                <Select
                  value={origin.type}
                  onValueChange={(v) => changeType(v as BronzeSourceType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TEXT">TEXT — archivo</SelectItem>
                    <SelectItem value="DATABASE">
                      DATABASE — base externa
                    </SelectItem>
                    <SelectItem value="BINARY">BINARY</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </FormGrid>
            <Field label="Descripción">
              <Textarea
                rows={3}
                value={origin.description}
                onChange={(e) => patchCommon({ description: e.target.value })}
                placeholder="Novedades de Clientes Empresas"
              />
            </Field>
          </FormSection>

          {origin.type === 'TEXT' ? (
            <TextSourceFields origin={origin} />
          ) : null}
          {origin.type === 'DATABASE' ? (
            <DatabaseSourceFields origin={origin} />
          ) : null}
          {origin.type === 'BINARY' ? (
            <p className="text-sm text-muted-foreground">
              El origen es BINARY. No tiene metadata estructurada en el shape
              actual.
            </p>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function TextSourceFields({
  origin,
}: {
  origin: Origin & { type: 'TEXT' }
}) {
  const updateOrigin = useProcessStore((s) => s.updateOrigin)
  const patch = (p: Partial<TextSourceMetadata>) =>
    updateOrigin(origin.id, (o) => {
      if (o.type !== 'TEXT') return o
      return { ...o, text: { ...o.text, ...p } }
    })

  const text = origin.text

  return (
    <FormSection title="Archivo">
      <FormGrid>
        <Field label="Servidor">
          <Input
            value={text.server}
            onChange={(e) => patch({ server: e.target.value })}
            placeholder="powercenter03"
          />
        </Field>
        <Field label="Path">
          <Input
            value={text.path}
            onChange={(e) => patch({ path: e.target.value })}
            placeholder="\\powercenter03\FTPRoot\..."
          />
        </Field>
        <Field label="Archivo">
          <Input
            value={text.file}
            onChange={(e) => patch({ file: e.target.value })}
            placeholder="NV_empresas"
          />
        </Field>
        <Field label="Tipo de archivo">
          <Input
            value={text.fileType}
            onChange={(e) => patch({ fileType: e.target.value })}
            placeholder="TXT"
          />
        </Field>
        <Field label="Formato">
          <Select
            value={text.recordType}
            onValueChange={(v) => patch({ recordType: v as RecordType })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Fixed Width">Fixed Width</SelectItem>
              <SelectItem value="Delimited">Delimited</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        {text.recordType === 'Delimited' ? (
          <Field label="Delimitador">
            <Input
              value={text.delimiter ?? ''}
              onChange={(e) =>
                patch({ delimiter: e.target.value || undefined })
              }
              placeholder=","
            />
          </Field>
        ) : null}
        <Field label="Header lines">
          <Input
            type="number"
            value={text.headerLines}
            onChange={(e) =>
              patch({ headerLines: Number(e.target.value) || 0 })
            }
          />
        </Field>
        <Field label="Footer lines">
          <Input
            type="number"
            value={text.footerLines}
            onChange={(e) =>
              patch({ footerLines: Number(e.target.value) || 0 })
            }
          />
        </Field>
        <Field label="Frecuencia">
          <Input
            value={text.frequency}
            onChange={(e) => patch({ frequency: e.target.value })}
            placeholder="Daily"
          />
        </Field>
      </FormGrid>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox
          checked={text.containsFieldTitles}
          onCheckedChange={(v) =>
            patch({ containsFieldTitles: v === true })
          }
        />
        Contiene títulos de campos en la primera línea
      </label>
    </FormSection>
  )
}

function DatabaseSourceFields({
  origin,
}: {
  origin: Origin & { type: 'DATABASE' }
}) {
  const updateOrigin = useProcessStore((s) => s.updateOrigin)
  const patch = (p: Partial<DatabaseSourceMetadata>) =>
    updateOrigin(origin.id, (o) => {
      if (o.type !== 'DATABASE') return o
      return { ...o, database: { ...o.database, ...p } }
    })

  return (
    <FormSection title="Base externa">
      <FormGrid>
        <Field label="Servidor">
          <Input
            value={origin.database.server}
            onChange={(e) => patch({ server: e.target.value })}
          />
        </Field>
        <Field label="Base">
          <Input
            value={origin.database.database}
            onChange={(e) => patch({ database: e.target.value })}
          />
        </Field>
      </FormGrid>
      <Field label="Descripción">
        <Input
          value={origin.database.description ?? ''}
          onChange={(e) =>
            patch({ description: e.target.value || undefined })
          }
        />
      </Field>
    </FormSection>
  )
}
