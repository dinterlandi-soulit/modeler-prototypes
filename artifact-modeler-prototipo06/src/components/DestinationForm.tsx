import { Input } from './ui/input';
import { useProcessStore } from '@/store/process';
import type { Step } from '@/domain/types';

interface Props {
  step: Step;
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

export function DestinationForm({ step }: Props) {
  const updateStep = useProcessStore((s) => s.updateStep);
  const dst = step.destination;

  return (
    <div className="p-3 grid gap-3">
      <Section title="Tabla destino">
        <Field label="Schema">
          <Input
            value={dst.schema}
            onChange={(e) =>
              updateStep(step.id, (s) => {
                s.destination.schema = e.target.value;
              })
            }
          />
        </Field>
        <Field label="Tabla">
          <Input
            value={dst.table}
            onChange={(e) =>
              updateStep(step.id, (s) => {
                s.destination.table = e.target.value;
              })
            }
          />
        </Field>
        <Field label="Distribution key">
          <Input
            value={dst.distributionKey ?? ''}
            onChange={(e) =>
              updateStep(step.id, (s) => {
                s.destination.distributionKey = e.target.value || undefined;
              })
            }
          />
        </Field>
        <Field label="Sort key">
          <Input
            value={dst.sortKey ?? ''}
            onChange={(e) =>
              updateStep(step.id, (s) => {
                s.destination.sortKey = e.target.value || undefined;
              })
            }
          />
        </Field>
        <Field label="Encode">
          <Input
            value={dst.encode ?? ''}
            onChange={(e) =>
              updateStep(step.id, (s) => {
                s.destination.encode = e.target.value || undefined;
              })
            }
            placeholder="auto"
          />
        </Field>
      </Section>
    </div>
  );
}
