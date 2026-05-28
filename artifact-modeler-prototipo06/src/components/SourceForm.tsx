import { Input } from './ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Checkbox } from './ui/checkbox';
import { useProcessStore } from '@/store/process';
import type { Step, BronzeSource, InternalSource } from '@/domain/types';

interface Props {
  step: Step;
}

export function SourceForm({ step }: Props) {
  const updateStep = useProcessStore((s) => s.updateStep);

  if (step.stage === 'bronze') {
    return <BronzeSourceForm step={step} onChange={(mut) => updateStep(step.id, (s) => {
      if (s.stage === 'bronze') mut(s.source);
    })} />;
  }
  return (
    <InternalSourceForm
      source={step.source as InternalSource}
      onChange={(mut) =>
        updateStep(step.id, (s) => {
          if (s.stage !== 'bronze') mut(s.source);
        })
      }
    />
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={'grid gap-1 text-xs font-medium text-muted-foreground ' + (className ?? '')}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <h3 className="text-sm font-semibold mb-3">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{children}</div>
    </section>
  );
}

function BronzeSourceForm({
  step,
  onChange,
}: {
  step: Extract<Step, { stage: 'bronze' }>;
  onChange: (mut: (s: BronzeSource) => void) => void;
}) {
  const src = step.source;
  return (
    <div className="p-3 grid gap-3">
      <Section title="Origen">
        <Field label="Nombre">
          <Input value={src.name} onChange={(e) => onChange((s) => (s.name = e.target.value))} />
        </Field>
        <Field label="Sistema">
          <Input value={src.system} onChange={(e) => onChange((s) => (s.system = e.target.value))} />
        </Field>
        <Field label="Tipo">
          <Select
            value={src.type}
            onValueChange={(v) =>
              onChange((s) => {
                s.type = v as BronzeSource['type'];
              })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TEXT">Archivo de texto</SelectItem>
              <SelectItem value="DATABASE">Base de datos</SelectItem>
              <SelectItem value="BINARY">Binario</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Contacto">
          <Input
            value={src.contact ?? ''}
            onChange={(e) => onChange((s) => (s.contact = e.target.value))}
          />
        </Field>
        <Field label="Descripción" className="md:col-span-2">
          <Input
            value={src.description ?? ''}
            onChange={(e) => onChange((s) => (s.description = e.target.value))}
          />
        </Field>
      </Section>

      {src.type === 'TEXT' && (
        <Section title="Configuración del archivo">
          <Field label="Servidor">
            <Input
              value={src.text?.server ?? ''}
              onChange={(e) =>
                onChange((s) => {
                  s.text = { ...(s.text ?? {}), server: e.target.value };
                })
              }
            />
          </Field>
          <Field label="Path" className="md:col-span-2">
            <Input
              value={src.text?.path ?? ''}
              onChange={(e) =>
                onChange((s) => {
                  s.text = { ...(s.text ?? {}), path: e.target.value };
                })
              }
            />
          </Field>
          <Field label="Archivo">
            <Input
              value={src.text?.file ?? ''}
              onChange={(e) =>
                onChange((s) => {
                  s.text = { ...(s.text ?? {}), file: e.target.value };
                })
              }
            />
          </Field>
          <Field label="Tipo de archivo">
            <Input
              value={src.text?.fileType ?? ''}
              onChange={(e) =>
                onChange((s) => {
                  s.text = { ...(s.text ?? {}), fileType: e.target.value };
                })
              }
              placeholder="TXT, CSV..."
            />
          </Field>
          <Field label="Formato">
            <Select
              value={src.text?.recordType ?? 'Fixed Width'}
              onValueChange={(v) =>
                onChange((s) => {
                  s.text = { ...(s.text ?? {}), recordType: v as 'Fixed Width' | 'Delimited' };
                })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Fixed Width">Ancho fijo</SelectItem>
                <SelectItem value="Delimited">Delimitado</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          {src.text?.recordType === 'Delimited' && (
            <Field label="Delimitador">
              <Input
                value={src.text?.delimiter ?? ''}
                onChange={(e) =>
                  onChange((s) => {
                    s.text = { ...(s.text ?? {}), delimiter: e.target.value };
                  })
                }
                placeholder=","
              />
            </Field>
          )}
          <Field label="Frecuencia">
            <Select
              value={src.text?.frequency ?? 'Daily'}
              onValueChange={(v) =>
                onChange((s) => {
                  s.text = { ...(s.text ?? {}), frequency: v as NonNullable<BronzeSource['text']>['frequency'] };
                })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Hourly">Hourly</SelectItem>
                <SelectItem value="Daily">Daily</SelectItem>
                <SelectItem value="Weekly">Weekly</SelectItem>
                <SelectItem value="Monthly">Monthly</SelectItem>
                <SelectItem value="OnDemand">OnDemand</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Header lines">
            <Input
              type="number"
              value={src.text?.headerLines ?? ''}
              onChange={(e) =>
                onChange((s) => {
                  s.text = {
                    ...(s.text ?? {}),
                    headerLines: e.target.value === '' ? undefined : Number(e.target.value),
                  };
                })
              }
            />
          </Field>
          <Field label="Footer lines">
            <Input
              type="number"
              value={src.text?.footerLines ?? ''}
              onChange={(e) =>
                onChange((s) => {
                  s.text = {
                    ...(s.text ?? {}),
                    footerLines: e.target.value === '' ? undefined : Number(e.target.value),
                  };
                })
              }
            />
          </Field>
          <label className="flex items-center gap-2 text-sm md:col-span-2 mt-1">
            <Checkbox
              checked={!!src.text?.containsFieldTitles}
              onCheckedChange={(v) =>
                onChange((s) => {
                  s.text = { ...(s.text ?? {}), containsFieldTitles: v === true };
                })
              }
            />
            <span>El archivo contiene títulos de columnas</span>
          </label>
        </Section>
      )}

      {src.type === 'DATABASE' && (
        <Section title="Configuración de base de datos">
          <Field label="Servidor">
            <Input
              value={src.database?.server ?? ''}
              onChange={(e) =>
                onChange((s) => {
                  s.database = { ...(s.database ?? {}), server: e.target.value };
                })
              }
            />
          </Field>
          <Field label="Base de datos">
            <Input
              value={src.database?.database ?? ''}
              onChange={(e) =>
                onChange((s) => {
                  s.database = { ...(s.database ?? {}), database: e.target.value };
                })
              }
            />
          </Field>
          <Field label="Descripción" className="md:col-span-2">
            <Input
              value={src.database?.description ?? ''}
              onChange={(e) =>
                onChange((s) => {
                  s.database = { ...(s.database ?? {}), description: e.target.value };
                })
              }
            />
          </Field>
        </Section>
      )}
    </div>
  );
}

function InternalSourceForm({
  source,
  onChange,
}: {
  source: InternalSource;
  onChange: (mut: (s: InternalSource) => void) => void;
}) {
  return (
    <div className="p-3 grid gap-3">
      <Section title="Tabla de origen">
        <Field label="Schema">
          <Input value={source.schema} onChange={(e) => onChange((s) => (s.schema = e.target.value))} />
        </Field>
        <Field label="Tabla">
          <Input value={source.table} onChange={(e) => onChange((s) => (s.table = e.target.value))} />
        </Field>
        <Field label="Filtro WHERE" className="md:col-span-2">
          <Input
            value={source.filter ?? ''}
            placeholder="p.ej. proceso_fc = FechaProceso(ODATE)"
            onChange={(e) => onChange((s) => (s.filter = e.target.value))}
          />
        </Field>
      </Section>
    </div>
  );
}
