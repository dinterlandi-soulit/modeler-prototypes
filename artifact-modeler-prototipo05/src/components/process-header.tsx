import { CalendarDays, User2, History } from "lucide-react";
import { useProcessStore } from "@/store/process-store";
import { formatDate } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function ProcessHeader() {
  const process = useProcessStore((s) => s.process)!;
  const updateProcessMeta = useProcessStore((s) => s.updateProcessMeta);

  const totalSteps =
    process.stages.bronze.length +
    process.stages.silver.length +
    process.stages.gold.length;
  const totalMappings =
    process.stages.bronze.reduce((a, s) => a + s.mappings.length, 0) +
    process.stages.silver.reduce((a, s) => a + s.mappings.length, 0) +
    process.stages.gold.reduce((a, s) => a + s.mappings.length, 0);

  return (
    <section className="grid grid-cols-12 gap-10 animate-fade-up">
      <div className="col-span-12 lg:col-span-8">
        <div className="label-eyebrow mb-3">Proceso</div>
        <h1 className="font-serif text-4xl text-ink tracking-tightest leading-[1.06] text-balance">
          {process.name}
        </h1>
        <Textarea
          value={process.description ?? ""}
          onChange={(e) => updateProcessMeta({ description: e.target.value })}
          placeholder="Describ&iacute; brevemente este proceso..."
          className="mt-5 border-0 border-b border-line bg-transparent rounded-none px-0 min-h-[44px] text-[15px] leading-relaxed text-muted-foreground focus:border-ink/40 resize-none"
          rows={2}
        />
      </div>

      <aside className="col-span-12 lg:col-span-4 lg:border-l lg:border-line lg:pl-8 space-y-5">
        <FieldRow
          icon={<User2 className="size-3.5" />}
          label="Responsable"
          value={process.responsible ?? ""}
          onChange={(v) => updateProcessMeta({ responsible: v })}
        />
        <FieldRow
          icon={<CalendarDays className="size-3.5" />}
          label="Última actualización"
          value={process.lastUpdate ?? ""}
          onChange={(v) => updateProcessMeta({ lastUpdate: v })}
          type="date"
        />

        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger className="label-eyebrow inline-flex items-center gap-1.5 text-muted-foreground hover:text-ink transition-colors">
              <History className="size-3.5" />
              Historial ({process.changeHistory?.length ?? 0})
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80 p-0">
              <ChangeHistory />
            </PopoverContent>
          </Popover>
        </div>

        <div className="border-t border-line pt-4 grid grid-cols-2 gap-3 text-2xs uppercase tracking-label">
          <Stat n={totalSteps} label="Steps" />
          <Stat n={totalMappings} label="Mappings" />
        </div>
      </aside>
    </section>
  );
}

function FieldRow({
  icon,
  label,
  value,
  onChange,
  type = "text",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div>
      <Label className="flex items-center gap-1.5">
        <span className="text-muted-foreground/80">{icon}</span>
        {label}
      </Label>
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 border-0 border-b border-line bg-transparent rounded-none px-0 focus:border-ink/40 text-sm"
      />
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div>
      <div className="num-display text-2xl text-ink leading-none mb-1">
        {n.toString().padStart(2, "0")}
      </div>
      <div className="text-muted-foreground">{label}</div>
    </div>
  );
}

function ChangeHistory() {
  const history = useProcessStore((s) => s.process?.changeHistory ?? []);
  if (history.length === 0) {
    return (
      <div className="px-4 py-6 text-center text-sm text-muted-foreground">
        Sin entradas todavía.
      </div>
    );
  }
  return (
    <div className="max-h-72 overflow-y-auto scrollbar-clean">
      {history.map((h, idx) => (
        <div
          key={`${h.version}-${idx}`}
          className="px-4 py-3 border-b border-line last:border-b-0"
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="mono text-2xs uppercase tracking-label text-ink">
              v{h.version}
            </span>
            <span className="text-2xs text-muted-foreground">
              {formatDate(h.date)}
            </span>
          </div>
          <div className="mt-1 text-[13px] text-ink">{h.details}</div>
          <div className="mt-0.5 text-2xs text-muted-foreground">
            {h.author}
          </div>
        </div>
      ))}
    </div>
  );
}
