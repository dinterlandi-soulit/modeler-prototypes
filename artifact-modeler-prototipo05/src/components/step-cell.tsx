import { useState } from "react";
import {
  Database,
  FileText,
  Hexagon,
  ChevronDown,
  ChevronRight,
  Trash2,
  Plus,
  PlugZap,
  ArrowDown,
} from "lucide-react";
import { useProcessStore } from "@/store/process-store";
import {
  type Layer,
  type BronzeStep,
  type SilverGoldStep,
  type AnyStep,
  type SourceType,
  type RecordType,
  SOURCE_TYPES,
  RECORD_TYPES,
  LAYER_LABEL,
} from "@/types/process";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { pad2 } from "@/lib/utils";
import { MappingsTable } from "./mappings-table";
import { SqlPreview } from "./sql-preview";
import { useCommandPalette } from "./command-palette";

export function StepCell({
  layer,
  stepId,
  index,
}: {
  layer: Layer;
  stepId: number;
  index: number;
}) {
  const step = useProcessStore((s) =>
    s.process?.stages[layer].find((x) => x.id === stepId)
  );
  const removeStep = useProcessStore((s) => s.removeStep);

  if (!step) return null;

  const sourceLabel =
    layer === "bronze"
      ? (step as BronzeStep).source.name || "—"
      : `${(step as SilverGoldStep).source.schema || "schema"}.${
          (step as SilverGoldStep).source.table || "table"
        }`;
  const destLabel = `${step.destination.schema || "schema"}.${
    step.destination.table || "table"
  }`;

  return (
    <article
      id={`step-${layer}-${step.id}`}
      className="group/step relative animate-fade-up scroll-mt-[7rem]"
    >
      {/* header — sticky con full-bleed para que el bg/border lleguen al borde del viewport */}
      <header
        className="
          sticky top-[6.25rem] z-20
          ml-[calc(50%-50vw)] mr-[calc(50%-50vw)]
          pl-[calc(50vw-50%)] pr-[calc(50vw-50%)]
          bg-paper/90 backdrop-blur-md
          flex items-center justify-between gap-4
          py-4 border-b border-line
        "
      >
        <div className="flex items-center gap-5 min-w-0">
          <span
            className="num-display text-5xl text-ink/20 tabular-nums leading-none shrink-0"
            aria-hidden
          >
            {pad2(step.id)}
          </span>
          <span className={`layer-chip layer-chip--${layer} shrink-0`}>
            <span>{LAYER_LABEL[layer]}</span>
          </span>
          <h3 className="font-serif text-2xl tracking-tightest text-ink leading-tight flex items-baseline gap-3 min-w-0 truncate">
            <span className="truncate">{sourceLabel}</span>
            <span className="text-muted-foreground/60 font-sans text-xl shrink-0">
              →
            </span>
            <span className="truncate">{destLabel}</span>
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => {
              if (confirm("¿Eliminar este step?")) removeStep(layer, stepId);
            }}
            aria-label="Eliminar step"
            title="Eliminar step"
          >
            <Trash2 />
          </Button>
        </div>
      </header>

      <div className="pt-7 space-y-10">
        {layer === "bronze" ? (
          <BronzeConnectionPanel step={step as BronzeStep} />
        ) : (
          <SilverGoldSourcePanel
            step={step as SilverGoldStep}
            layer={layer as "silver" | "gold"}
          />
        )}

        <FlowArrow />

        <DestinationPanel step={step} layer={layer} />

        <MappingsTable layer={layer} stepId={stepId} />

        <BeforeHooks layer={layer} stepId={stepId} />

        <SqlPreview layer={layer} stepId={stepId} />
      </div>
    </article>
  );
}

function FlowArrow() {
  return (
    <div className="flex items-center gap-3 -my-4">
      <div className="h-px flex-1 bg-line" />
      <ArrowDown className="size-3.5 text-muted-foreground/60" />
      <div className="h-px flex-1 bg-line" />
    </div>
  );
}

// ============================================================
// BRONZE source connection panel
// ============================================================
function BronzeConnectionPanel({ step }: { step: BronzeStep }) {
  const updateStep = useProcessStore((s) => s.updateStep);
  const patch = (mut: (s: BronzeStep) => void) =>
    updateStep("bronze", step.id, (raw) => mut(raw as BronzeStep));

  const type = step.source.type;

  return (
    <section className="border border-line rounded-md bg-surface">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PlugZap className="size-3.5 text-muted-foreground" />
          <span className="label-eyebrow">Origen / Connection</span>
        </div>
        <div className="flex items-center gap-1.5">
          {SOURCE_TYPES.map((t) => (
            <button
              key={t}
              onClick={() => patch((s) => (s.source.type = t))}
              className={`px-2.5 py-1 rounded-sm text-2xs uppercase tracking-label font-medium border transition-colors ${
                t === type
                  ? "bg-ink text-paper border-ink"
                  : "bg-paper text-muted-foreground border-line-strong hover:text-ink"
              }`}
            >
              {t === "TEXT" ? "Texto" : t === "DATABASE" ? "Base de datos" : "Binario"}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 grid grid-cols-12 gap-x-6 gap-y-5">
        {/* row 1: name + system */}
        <Field
          className="col-span-12 md:col-span-5"
          label="Nombre del origen"
        >
          <Input
            value={step.source.name}
            placeholder="NV_empresas"
            onChange={(e) => patch((s) => (s.source.name = e.target.value))}
          />
        </Field>
        <Field className="col-span-6 md:col-span-3" label="Sistema">
          <Input
            value={step.source.system ?? ""}
            placeholder="NV"
            onChange={(e) => patch((s) => (s.source.system = e.target.value))}
          />
        </Field>
        <Field className="col-span-6 md:col-span-4" label="Contacto">
          <Input
            value={step.source.contact ?? ""}
            placeholder="Juan Pérez"
            onChange={(e) => patch((s) => (s.source.contact = e.target.value))}
          />
        </Field>

        <Field className="col-span-12" label="Descripción">
          <Input
            value={step.source.description ?? ""}
            placeholder="Novedades de Clientes Empresas"
            onChange={(e) =>
              patch((s) => (s.source.description = e.target.value))
            }
          />
        </Field>

        {/* type-specific block */}
        {type === "TEXT" && (
          <TextSourceFields step={step} patch={patch} />
        )}
        {type === "DATABASE" && (
          <DatabaseSourceFields step={step} patch={patch} />
        )}
        {type === "BINARY" && (
          <div className="col-span-12 text-sm text-muted-foreground italic">
            Origen binario · sin parámetros adicionales por ahora.
          </div>
        )}
      </div>
    </section>
  );
}

function TextSourceFields({
  step,
  patch,
}: {
  step: BronzeStep;
  patch: (mut: (s: BronzeStep) => void) => void;
}) {
  const text = step.source.text ?? {};
  return (
    <>
      <div className="col-span-12 border-t border-line -mx-5 px-5 pt-5">
        <div className="label-eyebrow mb-4 inline-flex items-center gap-1.5">
          <FileText className="size-3.5" /> Archivo
        </div>
      </div>
      <Field className="col-span-12 md:col-span-4" label="Servidor">
        <Input
          mono
          value={text.server ?? ""}
          placeholder="powercenter03"
          onChange={(e) =>
            patch((s) => ((s.source.text ??= {}).server = e.target.value))
          }
        />
      </Field>
      <Field className="col-span-12 md:col-span-8" label="Path">
        <Input
          mono
          value={text.path ?? ""}
          placeholder="\\\\powercenter03\\FTPRoot\\..."
          onChange={(e) =>
            patch((s) => ((s.source.text ??= {}).path = e.target.value))
          }
        />
      </Field>
      <Field className="col-span-8 md:col-span-4" label="Archivo">
        <Input
          mono
          value={text.file ?? ""}
          placeholder="NV_empresas"
          onChange={(e) =>
            patch((s) => ((s.source.text ??= {}).file = e.target.value))
          }
        />
      </Field>
      <Field className="col-span-4 md:col-span-2" label="Ext">
        <Input
          mono
          value={text.fileType ?? ""}
          placeholder="TXT"
          onChange={(e) =>
            patch((s) => ((s.source.text ??= {}).fileType = e.target.value))
          }
        />
      </Field>
      <Field className="col-span-6 md:col-span-3" label="Formato">
        <Select
          value={text.recordType ?? "Fixed Width"}
          onValueChange={(v) =>
            patch((s) => ((s.source.text ??= {}).recordType = v as RecordType))
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RECORD_TYPES.map((r) => (
              <SelectItem key={r} value={r}>
                {r === "Fixed Width" ? "Ancho fijo" : "Delimitado"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {text.recordType === "Delimited" && (
        <Field className="col-span-6 md:col-span-3" label="Delimitador">
          <Input
            mono
            value={text.delimiter ?? ""}
            maxLength={3}
            placeholder=","
            onChange={(e) =>
              patch((s) => ((s.source.text ??= {}).delimiter = e.target.value))
            }
          />
        </Field>
      )}
      <Field className="col-span-4 md:col-span-2" label="Header lines">
        <Input
          mono
          type="number"
          min={0}
          value={text.headerLines ?? 0}
          onChange={(e) =>
            patch(
              (s) =>
                ((s.source.text ??= {}).headerLines = Number(e.target.value))
            )
          }
        />
      </Field>
      <Field className="col-span-4 md:col-span-2" label="Footer lines">
        <Input
          mono
          type="number"
          min={0}
          value={text.footerLines ?? 0}
          onChange={(e) =>
            patch(
              (s) =>
                ((s.source.text ??= {}).footerLines = Number(e.target.value))
            )
          }
        />
      </Field>
      <Field className="col-span-4 md:col-span-2" label="Frecuencia">
        <Input
          value={text.frequency ?? ""}
          placeholder="Daily"
          onChange={(e) =>
            patch((s) => ((s.source.text ??= {}).frequency = e.target.value))
          }
        />
      </Field>
      <div className="col-span-12 flex items-center gap-3 pt-1">
        <Switch
          checked={Boolean(text.containsFieldTitles)}
          onCheckedChange={(v) =>
            patch(
              (s) =>
                ((s.source.text ??= {}).containsFieldTitles = Boolean(v))
            )
          }
          id={`fields-${step.id}`}
        />
        <label
          htmlFor={`fields-${step.id}`}
          className="text-sm cursor-pointer select-none"
        >
          La primera línea contiene títulos de campo
        </label>
      </div>
    </>
  );
}

function DatabaseSourceFields({
  step,
  patch,
}: {
  step: BronzeStep;
  patch: (mut: (s: BronzeStep) => void) => void;
}) {
  const db = step.source.database ?? {};
  return (
    <>
      <div className="col-span-12 border-t border-line -mx-5 px-5 pt-5">
        <div className="label-eyebrow mb-4 inline-flex items-center gap-1.5">
          <Database className="size-3.5" /> Base de datos
        </div>
      </div>
      <Field className="col-span-12 md:col-span-6" label="Servidor">
        <Input
          mono
          value={db.server ?? ""}
          placeholder="servidor_bd"
          onChange={(e) =>
            patch((s) => ((s.source.database ??= {}).server = e.target.value))
          }
        />
      </Field>
      <Field className="col-span-12 md:col-span-6" label="Database">
        <Input
          mono
          value={db.database ?? ""}
          placeholder="db_nv"
          onChange={(e) =>
            patch((s) => ((s.source.database ??= {}).database = e.target.value))
          }
        />
      </Field>
      <Field className="col-span-12" label="Descripción">
        <Input
          value={db.description ?? ""}
          onChange={(e) =>
            patch(
              (s) => ((s.source.database ??= {}).description = e.target.value)
            )
          }
        />
      </Field>
    </>
  );
}

// ============================================================
// SILVER / GOLD source ref
// ============================================================
function SilverGoldSourcePanel({
  step,
  layer,
}: {
  step: SilverGoldStep;
  layer: "silver" | "gold";
}) {
  const updateStep = useProcessStore((s) => s.updateStep);
  const open = useCommandPalette();
  const patch = (mut: (s: SilverGoldStep) => void) =>
    updateStep(layer, step.id, (raw) => mut(raw as SilverGoldStep));

  return (
    <section className="border border-line rounded-md bg-surface">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Hexagon className="size-3.5 text-muted-foreground" />
          <span className="label-eyebrow">Fuente upstream</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            open({
              forLayer: layer,
              onPick: (sel) =>
                patch((s) => {
                  s.source.schema = sel.schema;
                  s.source.table = sel.table;
                }),
            })
          }
        >
          Buscar...
          <kbd className="ml-1 mono text-2xs text-muted-foreground border border-line-strong rounded-sm px-1 py-0.5">
            ⌘K
          </kbd>
        </Button>
      </div>
      <div className="p-5 grid grid-cols-12 gap-x-6 gap-y-5">
        <Field className="col-span-6 md:col-span-4" label="Schema">
          <Input
            mono
            value={step.source.schema}
            onChange={(e) => patch((s) => (s.source.schema = e.target.value))}
            placeholder="stg_nv"
          />
        </Field>
        <Field className="col-span-6 md:col-span-4" label="Table">
          <Input
            mono
            value={step.source.table}
            onChange={(e) => patch((s) => (s.source.table = e.target.value))}
            placeholder="nv_empresas"
          />
        </Field>
        <Field className="col-span-12 md:col-span-4" label="Filtro (WHERE)">
          <Input
            mono
            value={step.source.filter ?? ""}
            placeholder="proceso_fc = ODATE"
            onChange={(e) => patch((s) => (s.source.filter = e.target.value))}
          />
        </Field>
      </div>
    </section>
  );
}

// ============================================================
// Destination (shared)
// ============================================================
function DestinationPanel({ step, layer }: { step: AnyStep; layer: Layer }) {
  const updateStep = useProcessStore((s) => s.updateStep);
  const patch = (mut: (s: AnyStep) => void) =>
    updateStep(layer, step.id, mut);

  return (
    <section className="border border-line rounded-md bg-surface">
      <div className="px-5 py-3 border-b border-line flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="label-eyebrow">Destino</span>
          <span className="text-2xs text-muted-foreground mono">
            {step.destination.schema || "?"}.{step.destination.table || "?"}
          </span>
        </div>
        <span className="label-eyebrow text-muted-foreground/60">Redshift</span>
      </div>
      <div className="p-5 grid grid-cols-12 gap-x-6 gap-y-5">
        <Field className="col-span-6 md:col-span-3" label="Schema">
          <Input
            mono
            value={step.destination.schema}
            placeholder="stg_nv"
            onChange={(e) =>
              patch((s) => (s.destination.schema = e.target.value))
            }
          />
        </Field>
        <Field className="col-span-6 md:col-span-3" label="Table">
          <Input
            mono
            value={step.destination.table}
            placeholder="nv_empresas"
            onChange={(e) =>
              patch((s) => (s.destination.table = e.target.value))
            }
          />
        </Field>
        <Field className="col-span-6 md:col-span-3" label="Distribution key">
          <Input
            mono
            value={step.destination.distributionKey ?? ""}
            onChange={(e) =>
              patch((s) => (s.destination.distributionKey = e.target.value))
            }
          />
        </Field>
        <Field className="col-span-6 md:col-span-3" label="Sort key">
          <Input
            mono
            value={step.destination.sortKey ?? ""}
            onChange={(e) =>
              patch((s) => (s.destination.sortKey = e.target.value))
            }
          />
        </Field>
        <Field className="col-span-6 md:col-span-3" label="Encode">
          <Input
            mono
            value={step.destination.encode ?? ""}
            placeholder="auto"
            onChange={(e) =>
              patch((s) => (s.destination.encode = e.target.value))
            }
          />
        </Field>
        <Field
          className="col-span-6 md:col-span-3"
          label={
            <span className="inline-flex items-center gap-1.5">
              Materialized
              <DeferredTag />
            </span>
          }
        >
          <Select
            value={step.destination.materialized ?? "table"}
            onValueChange={(v) =>
              patch(
                (s) =>
                  (s.destination.materialized = v as
                    | "table"
                    | "view"
                    | "incremental")
              )
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="table">table</SelectItem>
              <SelectItem value="view">view</SelectItem>
              <SelectItem value="incremental">incremental</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field
          className="col-span-12 md:col-span-6"
          label={
            <span className="inline-flex items-center gap-1.5">
              Descripción
              <DeferredTag />
            </span>
          }
        >
          <Input
            value={step.destination.description ?? ""}
            placeholder="(opcional, no se exporta todavía)"
            onChange={(e) =>
              patch((s) => (s.destination.description = e.target.value))
            }
          />
        </Field>
      </div>
    </section>
  );
}

// ============================================================
// Before hooks
// ============================================================
function BeforeHooks({ layer, stepId }: { layer: Layer; stepId: number }) {
  const step = useProcessStore((s) =>
    s.process?.stages[layer].find((x) => x.id === stepId)
  );
  const addHook = useProcessStore((s) => s.addBeforeHook);
  const removeHook = useProcessStore((s) => s.removeBeforeHook);
  const updateHook = useProcessStore((s) => s.updateBeforeHook);
  const [open, setOpen] = useState(true);

  if (!step) return null;
  const list = step.before ?? [];

  return (
    <section>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 hover:text-ink text-muted-foreground transition-colors"
      >
        {open ? (
          <ChevronDown className="size-3.5" />
        ) : (
          <ChevronRight className="size-3.5" />
        )}
        <span className="label-eyebrow">Pre-hooks ({list.length})</span>
      </button>
      {open && (
        <div className="mt-3 space-y-3">
          {list.map((h) => (
            <div
              key={h.id}
              className="border border-line rounded-md bg-surface p-4 group/hook"
            >
              <div className="flex items-start justify-between gap-3">
                <Input
                  value={h.description ?? ""}
                  placeholder="Descripción del pre-hook"
                  className="border-0 bg-transparent px-0 text-sm font-medium focus:border-b focus:border-line"
                  onChange={(e) =>
                    updateHook(layer, stepId, h.id, {
                      description: e.target.value,
                    })
                  }
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => removeHook(layer, stepId, h.id)}
                  className="opacity-0 group-hover/hook:opacity-100 transition-opacity"
                  aria-label="Eliminar pre-hook"
                >
                  <Trash2 />
                </Button>
              </div>
              <Textarea
                mono
                value={h.sql}
                placeholder="DELETE FROM ... WHERE ..."
                className="mt-2 min-h-[60px]"
                onChange={(e) =>
                  updateHook(layer, stepId, h.id, { sql: e.target.value })
                }
              />
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => addHook(layer, stepId)}
          >
            <Plus />
            Agregar pre-hook
          </Button>
        </div>
      )}
    </section>
  );
}

// ============================================================
// Helpers
// ============================================================
function Field({
  label,
  className,
  children,
}: {
  label: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function DeferredTag() {
  return (
    <Badge variant="outline" className="normal-case py-0 px-1 text-[10px]">
      diferido
    </Badge>
  );
}
