import { useState } from "react";
import {
  Plus,
  Trash2,
  Key,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Code2,
  ArrowRightToLine,
} from "lucide-react";
import { useProcessStore } from "@/store/process-store";
import {
  type Layer,
  type Mapping,
  type MappingType,
  MAPPING_TYPES,
  isBronzeStep,
} from "@/types/process";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { translateExpression, translateFunction } from "@/translator/dsl-to-sql";
import { cn } from "@/lib/utils";

export function MappingsTable({
  layer,
  stepId,
}: {
  layer: Layer;
  stepId: number;
}) {
  const step = useProcessStore((s) =>
    s.process?.stages[layer].find((x) => x.id === stepId)
  );
  const addMapping = useProcessStore((s) => s.addMapping);
  if (!step) return null;

  const isBronze = layer === "bronze";

  return (
    <section>
      <div className="flex items-baseline justify-between mb-3">
        <div>
          <span className="label-eyebrow">Mappings</span>
          <span className="ml-2 text-2xs text-muted-foreground">
            {step.mappings.length === 0
              ? "ningún campo todavía"
              : `${step.mappings.length} ${step.mappings.length === 1 ? "campo" : "campos"}`}
          </span>
        </div>
      </div>

      {step.mappings.length === 0 ? (
        <div className="border border-dashed border-line-strong rounded-md p-6 text-center">
          <p className="text-sm text-muted-foreground mb-3">
            Mapeá los campos de origen a destino.
          </p>
          <Button size="sm" onClick={() => addMapping(layer, stepId)}>
            <Plus />
            Primer mapping
          </Button>
        </div>
      ) : (
        <div className="border border-line rounded-md bg-surface overflow-hidden">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-line bg-paper/60">
                <th className="w-8 px-3 py-2"></th>
                <th className="w-24 text-left px-3 py-2 label-eyebrow">Tipo</th>
                <th className="text-left px-3 py-2 label-eyebrow">Origen</th>
                <th className="w-8 px-1 py-2"></th>
                <th className="text-left px-3 py-2 label-eyebrow">Destino</th>
                <th className="w-32 text-left px-3 py-2 label-eyebrow">
                  Tipo SQL
                </th>
                <th className="w-20 text-left px-3 py-2 label-eyebrow">
                  Flags
                </th>
                <th className="w-12 px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {step.mappings.map((m) => (
                <MappingRow
                  key={m.id}
                  layer={layer}
                  stepId={stepId}
                  mapping={m}
                  isBronze={isBronze}
                />
              ))}
            </tbody>
          </table>
          <div className="border-t border-line bg-paper/40 px-3 py-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => addMapping(layer, stepId)}
            >
              <Plus />
              Agregar mapping
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

function MappingRow({
  layer,
  stepId,
  mapping,
  isBronze,
}: {
  layer: Layer;
  stepId: number;
  mapping: Mapping;
  isBronze: boolean;
}) {
  const updateMapping = useProcessStore((s) => s.updateMapping);
  const removeMapping = useProcessStore((s) => s.removeMapping);
  const [open, setOpen] = useState(false);

  const patch = (mut: (m: Mapping) => void) =>
    updateMapping(layer, stepId, mapping.id, mut);

  const typeChip = TYPE_CHIPS[mapping.type];

  return (
    <>
      <tr
        className={cn(
          "border-b border-line last:border-b-0 hover:bg-paper/60 transition-colors",
          open && "bg-paper/40"
        )}
      >
        <td className="px-2 py-1.5 align-middle">
          <button
            onClick={() => setOpen((v) => !v)}
            className="text-muted-foreground hover:text-ink"
            aria-label={open ? "Cerrar fila" : "Abrir fila"}
          >
            {open ? (
              <ChevronDown className="size-3.5" />
            ) : (
              <ChevronRight className="size-3.5" />
            )}
          </button>
        </td>
        <td className="px-3 py-1.5 align-middle">
          <Select
            value={mapping.type}
            onValueChange={(v) =>
              patch((m) => {
                m.type = v as MappingType;
                // Reset incompatible fields
                if (m.type === "DIRECT_MAPPING") {
                  m.transformation = undefined;
                  m.function = undefined;
                  if (!m.source) m.source = { field: "" };
                } else if (m.type === "FUNCTION") {
                  m.transformation = undefined;
                  m.source = undefined;
                } else {
                  m.function = undefined;
                  if (!m.source) m.source = { field: "" };
                }
              })
            }
          >
            <SelectTrigger className="h-7 border-0 bg-transparent px-1 hover:bg-paper/80">
              <Badge variant={typeChip.badge} className="-ml-1">
                {typeChip.icon}
                {typeChip.short}
              </Badge>
            </SelectTrigger>
            <SelectContent>
              {MAPPING_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {TYPE_CHIPS[t].long}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </td>
        <td className="px-3 py-1.5 align-middle">
          {mapping.type === "FUNCTION" ? (
            <span className="text-2xs italic text-muted-foreground">
              función, sin origen
            </span>
          ) : (
            <Input
              mono
              value={mapping.source?.field ?? ""}
              placeholder="campo_origen"
              className="h-7 border-0 bg-transparent px-1 hover:bg-paper/80 focus:bg-paper rounded-sm"
              onChange={(e) =>
                patch((m) => {
                  if (!m.source) m.source = { field: "" };
                  m.source.field = e.target.value;
                })
              }
            />
          )}
        </td>
        <td className="px-1 py-1.5 align-middle text-center">
          <ArrowRightToLine className="inline size-3 text-muted-foreground/50" />
        </td>
        <td className="px-3 py-1.5 align-middle">
          <Input
            mono
            value={mapping.destination.field}
            placeholder="campo_destino"
            className="h-7 border-0 bg-transparent px-1 hover:bg-paper/80 focus:bg-paper rounded-sm"
            onChange={(e) =>
              patch((m) => (m.destination.field = e.target.value))
            }
          />
        </td>
        <td className="px-3 py-1.5 align-middle">
          <Input
            mono
            value={mapping.destination.type}
            placeholder="VARCHAR(50)"
            className="h-7 border-0 bg-transparent px-1 hover:bg-paper/80 focus:bg-paper rounded-sm text-xs"
            onChange={(e) =>
              patch((m) => (m.destination.type = e.target.value))
            }
          />
        </td>
        <td className="px-3 py-1.5 align-middle">
          <div className="flex items-center gap-1">
            {mapping.destination.isKey && (
              <span title="Es clave">
                <Key className="size-3 text-bronze" />
              </span>
            )}
            {mapping.destination.nullable === false && (
              <span
                className="text-[10px] uppercase tracking-label text-muted-foreground border border-line-strong rounded-sm px-1"
                title="Not null"
              >
                NN
              </span>
            )}
          </div>
        </td>
        <td className="px-3 py-1.5 align-middle text-right">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => removeMapping(layer, stepId, mapping.id)}
            aria-label="Eliminar mapping"
          >
            <Trash2 />
          </Button>
        </td>
      </tr>
      {open && (
        <tr className="bg-paper/30">
          <td colSpan={8} className="px-6 py-5 border-b border-line">
            <MappingDetails
              layer={layer}
              stepId={stepId}
              mapping={mapping}
              isBronze={isBronze}
            />
          </td>
        </tr>
      )}
    </>
  );
}

function MappingDetails({
  layer,
  stepId,
  mapping,
  isBronze,
}: {
  layer: Layer;
  stepId: number;
  mapping: Mapping;
  isBronze: boolean;
}) {
  const updateMapping = useProcessStore((s) => s.updateMapping);
  const patch = (mut: (m: Mapping) => void) =>
    updateMapping(layer, stepId, mapping.id, mut);

  return (
    <div className="grid grid-cols-12 gap-x-6 gap-y-5">
      {/* SOURCE details (extended for Bronze) */}
      {mapping.type !== "FUNCTION" && (
        <div className="col-span-12 md:col-span-6 border-l-2 border-bronze/30 pl-5">
          <div className="label-eyebrow mb-3">Campo de origen</div>
          <div className="grid grid-cols-6 gap-x-4 gap-y-4">
            <FieldSmall className="col-span-3" label="Tipo">
              <Input
                mono
                value={mapping.source?.type ?? ""}
                placeholder="CHARACTER"
                onChange={(e) =>
                  patch((m) => {
                    if (!m.source) m.source = { field: "" };
                    m.source.type = e.target.value;
                  })
                }
              />
            </FieldSmall>
            {isBronze && (
              <>
                <FieldSmall className="col-span-3" label="Longitud">
                  <Input
                    mono
                    type="number"
                    value={mapping.source?.length ?? ""}
                    onChange={(e) =>
                      patch((m) => {
                        if (!m.source) m.source = { field: "" };
                        m.source.length = e.target.value
                          ? Number(e.target.value)
                          : undefined;
                      })
                    }
                  />
                </FieldSmall>
                <FieldSmall className="col-span-3" label="Idx inicio">
                  <Input
                    mono
                    type="number"
                    value={mapping.source?.indexStart ?? ""}
                    onChange={(e) =>
                      patch((m) => {
                        if (!m.source) m.source = { field: "" };
                        m.source.indexStart = e.target.value
                          ? Number(e.target.value)
                          : undefined;
                      })
                    }
                  />
                </FieldSmall>
                <FieldSmall className="col-span-3" label="Idx fin">
                  <Input
                    mono
                    type="number"
                    value={mapping.source?.indexEnd ?? ""}
                    onChange={(e) =>
                      patch((m) => {
                        if (!m.source) m.source = { field: "" };
                        m.source.indexEnd = e.target.value
                          ? Number(e.target.value)
                          : undefined;
                      })
                    }
                  />
                </FieldSmall>
                <FieldSmall className="col-span-3" label="Nº col (delim)">
                  <Input
                    mono
                    type="number"
                    value={mapping.source?.number ?? ""}
                    onChange={(e) =>
                      patch((m) => {
                        if (!m.source) m.source = { field: "" };
                        m.source.number = e.target.value
                          ? Number(e.target.value)
                          : undefined;
                      })
                    }
                  />
                </FieldSmall>
              </>
            )}
            <FieldSmall className="col-span-6" label="Descripción">
              <Input
                value={mapping.source?.description ?? ""}
                placeholder="Identificador único"
                onChange={(e) =>
                  patch((m) => {
                    if (!m.source) m.source = { field: "" };
                    m.source.description = e.target.value;
                  })
                }
              />
            </FieldSmall>
            {isBronze && (
              <>
                <FieldSmall className="col-span-3" label="Nullable">
                  <Switch
                    checked={mapping.source?.nullable ?? false}
                    onCheckedChange={(v) =>
                      patch((m) => {
                        if (!m.source) m.source = { field: "" };
                        m.source.nullable = Boolean(v);
                      })
                    }
                  />
                </FieldSmall>
                <FieldSmall className="col-span-3" label="Multibyte">
                  <Switch
                    checked={mapping.source?.isMultibyte ?? false}
                    onCheckedChange={(v) =>
                      patch((m) => {
                        if (!m.source) m.source = { field: "" };
                        m.source.isMultibyte = Boolean(v);
                      })
                    }
                  />
                </FieldSmall>
              </>
            )}
          </div>
        </div>
      )}

      {/* DESTINATION details */}
      <div
        className={cn(
          "col-span-12 border-l-2 border-ink/30 pl-5",
          mapping.type !== "FUNCTION" ? "md:col-span-6" : "md:col-span-6"
        )}
      >
        <div className="label-eyebrow mb-3">Campo de destino</div>
        <div className="grid grid-cols-6 gap-x-4 gap-y-4">
          <FieldSmall className="col-span-3" label="Nullable">
            <Switch
              checked={mapping.destination.nullable ?? true}
              onCheckedChange={(v) =>
                patch((m) => (m.destination.nullable = Boolean(v)))
              }
            />
          </FieldSmall>
          <FieldSmall className="col-span-3" label="Es clave (PK)">
            <Switch
              checked={mapping.destination.isKey ?? false}
              onCheckedChange={(v) =>
                patch((m) => (m.destination.isKey = Boolean(v)))
              }
            />
          </FieldSmall>
          <FieldSmall
            className="col-span-6"
            label={
              <span className="inline-flex items-center gap-1.5">
                Descripción
                <Badge variant="outline" className="normal-case py-0 text-[10px]">
                  diferido
                </Badge>
              </span>
            }
          >
            <Input
              value={mapping.destination.description ?? ""}
              placeholder="(opcional, no se exporta todavía)"
              onChange={(e) =>
                patch((m) => (m.destination.description = e.target.value))
              }
            />
          </FieldSmall>
        </div>
      </div>

      {/* TRANSFORMATION editor */}
      {mapping.type === "TRANSFORMATION" && (
        <div className="col-span-12 border-t border-line pt-5">
          <TransformationEditor mapping={mapping} patch={patch} />
        </div>
      )}

      {/* FUNCTION editor */}
      {mapping.type === "FUNCTION" && (
        <div className="col-span-12 border-t border-line pt-5">
          <Label>
            <Sparkles className="inline size-3 mr-1" />
            Función
          </Label>
          <Input
            value={mapping.function ?? ""}
            placeholder="ODATE fecha del proceso"
            mono
            onChange={(e) => patch((m) => (m.function = e.target.value))}
          />
          <p className="mt-2 text-2xs text-muted-foreground">
            Se traducir&aacute; a:{" "}
            <span className="mono text-ink/70">
              {translateFunction(mapping.function ?? "")}
            </span>
          </p>
        </div>
      )}

      {/* VALIDATIONS */}
      <div className="col-span-12 border-t border-line pt-5">
        <Label>Validaciones</Label>
        <div className="grid grid-cols-3 gap-3">
          <ValidationToggle
            label="Formato"
            checked={mapping.validations?.format ?? false}
            onChange={(v) =>
              patch((m) => ((m.validations ??= {}).format = v))
            }
          />
          <ValidationToggle
            label="No null / vacío"
            checked={mapping.validations?.nullOrEmpty ?? false}
            onChange={(v) =>
              patch((m) => ((m.validations ??= {}).nullOrEmpty = v))
            }
          />
          <ValidationToggle
            label="Código válido"
            checked={mapping.validations?.validCode ?? false}
            deferred
            onChange={(v) =>
              patch((m) => ((m.validations ??= {}).validCode = v))
            }
          />
        </div>
      </div>
    </div>
  );
}

function TransformationEditor({
  mapping,
  patch,
}: {
  mapping: Mapping;
  patch: (mut: (m: Mapping) => void) => void;
}) {
  const [mode, setMode] = useState<"form" | "expr">(() =>
    inferMode(mapping.transformation ?? "")
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <Label className="m-0">Transformación</Label>
        <div className="flex items-center rounded-sm border border-line-strong text-2xs">
          <button
            onClick={() => setMode("form")}
            className={cn(
              "px-2 py-1 uppercase tracking-label transition-colors",
              mode === "form"
                ? "bg-ink text-paper"
                : "text-muted-foreground hover:text-ink"
            )}
          >
            Form
          </button>
          <button
            onClick={() => setMode("expr")}
            className={cn(
              "px-2 py-1 uppercase tracking-label transition-colors border-l border-line-strong",
              mode === "expr"
                ? "bg-ink text-paper"
                : "text-muted-foreground hover:text-ink"
            )}
          >
            <Code2 className="inline size-3 mr-1" />
            Expresión
          </button>
        </div>
      </div>

      {mode === "form" ? (
        <TransformationForm mapping={mapping} patch={patch} />
      ) : (
        <TransformationExpression mapping={mapping} patch={patch} />
      )}
    </div>
  );
}

type SubKind = "passthrough" | "constant" | "conditional" | "hash" | "freeform";

function inferMode(expr: string): "form" | "expr" {
  // Si tiene SI...ENTONCES y es relativamente complejo, mostrarlo como expresión
  if (/\bSI\b.*\bENTONCES\b/i.test(expr)) return "expr";
  return "form";
}

function inferSubKind(expr: string): SubKind {
  if (!expr.trim()) return "passthrough";
  if (/^constante\s*=/i.test(expr.trim())) return "constant";
  if (/\bSI\b.*\bENTONCES\b/i.test(expr)) return "conditional";
  if (/\b(hash|md5|clave\s+subrogada)\s*\(/i.test(expr)) return "hash";
  return "freeform";
}

function TransformationForm({
  mapping,
  patch,
}: {
  mapping: Mapping;
  patch: (mut: (m: Mapping) => void) => void;
}) {
  const current = mapping.transformation ?? "";
  const [kind, setKind] = useState<SubKind>(inferSubKind(current));

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        {(
          [
            ["passthrough", "Asignación directa"],
            ["constant", "Constante"],
            ["conditional", "Condicional"],
            ["hash", "Clave subrogada"],
            ["freeform", "Libre"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => {
              setKind(k);
              // si pasa a passthrough, vaciamos la transformation
              if (k === "passthrough") patch((m) => (m.transformation = ""));
            }}
            className={cn(
              "px-2.5 py-1 rounded-sm border text-2xs uppercase tracking-label font-medium transition-colors",
              kind === k
                ? "border-ink bg-ink text-paper"
                : "border-line-strong text-muted-foreground hover:text-ink"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {kind === "passthrough" && (
        <p className="text-sm text-muted-foreground italic">
          Sin transformación. El campo de origen se copia tal cual al destino.
        </p>
      )}

      {kind === "constant" && (
        <div>
          <Label>Valor constante</Label>
          <Input
            mono
            value={parseConstant(current)}
            placeholder="'TEXTO' o 123"
            onChange={(e) =>
              patch((m) => (m.transformation = `constante = ${e.target.value}`))
            }
          />
        </div>
      )}

      {kind === "conditional" && (
        <ConditionalBuilder
          value={current}
          onChange={(v) => patch((m) => (m.transformation = v))}
        />
      )}

      {kind === "hash" && (
        <div>
          <Label>Columnas para el hash (separadas por coma)</Label>
          <Input
            mono
            placeholder="num_clie, sucursal_cod"
            value={parseHash(current)}
            onChange={(e) =>
              patch((m) => (m.transformation = `hash(${e.target.value})`))
            }
          />
        </div>
      )}

      {kind === "freeform" && (
        <Textarea
          mono
          value={current}
          placeholder="Escrib&iacute; una expresión SQL o DSL libre..."
          onChange={(e) => patch((m) => (m.transformation = e.target.value))}
        />
      )}
    </div>
  );
}

function ConditionalBuilder({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  // Builder simple: una condición y dos ramas.
  // Si el DSL existente tiene múltiples SI anidados, ofrecemos editar como expresión.
  const ifCount = (value.match(/\bSI\b/gi) ?? []).length;
  if (ifCount > 1) {
    return (
      <div className="text-sm text-muted-foreground italic border-l-2 border-line pl-4">
        Esta condicional tiene múltiples ramas anidadas. Para editarla, cambi&aacute; a
        modo <span className="text-ink font-medium">Expresión</span>.
        <div className="mt-2 mono text-2xs text-ink/70 whitespace-pre-wrap">
          {value}
        </div>
      </div>
    );
  }
  const parsed = parseSingleIf(value);
  return (
    <div className="space-y-3">
      <Label>Si</Label>
      <Input
        mono
        value={parsed.condition}
        placeholder="num_clie IS NULL"
        onChange={(e) =>
          onChange(
            `SI ${e.target.value} ENTONCES ${parsed.thenExpr} SINO ${parsed.elseExpr}`
          )
        }
      />
      <Label>Entonces</Label>
      <Input
        mono
        value={parsed.thenExpr}
        placeholder="'N/A'"
        onChange={(e) =>
          onChange(
            `SI ${parsed.condition} ENTONCES ${e.target.value} SINO ${parsed.elseExpr}`
          )
        }
      />
      <Label>Sino</Label>
      <Input
        mono
        value={parsed.elseExpr}
        placeholder="num_clie"
        onChange={(e) =>
          onChange(
            `SI ${parsed.condition} ENTONCES ${parsed.thenExpr} SINO ${e.target.value}`
          )
        }
      />
    </div>
  );
}

function TransformationExpression({
  mapping,
  patch,
}: {
  mapping: Mapping;
  patch: (mut: (m: Mapping) => void) => void;
}) {
  const value = mapping.transformation ?? "";
  const { sql, notes } = translateExpression(value);
  return (
    <div className="space-y-3">
      <Textarea
        mono
        rows={5}
        value={value}
        placeholder="SI num_clie IS NULL ENTONCES 'N/A' SINO UPPER(num_clie)"
        onChange={(e) => patch((m) => (m.transformation = e.target.value))}
      />
      <div className="rounded-md border border-line bg-paper/40 p-3">
        <div className="label-eyebrow mb-2">Vista previa SQL</div>
        <pre className="mono text-xs leading-relaxed text-ink whitespace-pre-wrap break-words">
          {sql || (
            <span className="text-muted-foreground italic">
              Escribí una expresión para verla traducida.
            </span>
          )}
        </pre>
        {notes.length > 0 && (
          <div className="mt-2 text-2xs text-danger">
            {notes.map((n, i) => (
              <div key={i}>· {n}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ValidationToggle({
  label,
  checked,
  onChange,
  deferred,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  deferred?: boolean;
}) {
  return (
    <label className="flex items-center gap-2 border border-line rounded-md p-3 hover:border-line-strong transition-colors cursor-pointer">
      <Switch checked={checked} onCheckedChange={onChange} />
      <span className="text-sm flex-1">{label}</span>
      {deferred && (
        <Badge variant="outline" className="normal-case py-0 text-[10px]">
          diferido
        </Badge>
      )}
    </label>
  );
}

function FieldSmall({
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
      <Label className="text-[10px] mb-1">{label}</Label>
      {children}
    </div>
  );
}

// -------- pequeños parsers de UI ----------
function parseConstant(s: string): string {
  const m = /^constante\s*=\s*(.+)$/i.exec(s.trim());
  return m?.[1] ?? "";
}

function parseHash(s: string): string {
  const m = /\b(?:hash|md5)\s*\(([^)]*)\)/i.exec(s);
  return m?.[1].trim() ?? "";
}

function parseSingleIf(s: string): {
  condition: string;
  thenExpr: string;
  elseExpr: string;
} {
  const m = /^SI\s+(.+?)\s+ENTONCES\s+(.+?)\s+SINO\s+(.+)$/i.exec(s.trim());
  return {
    condition: m?.[1] ?? "",
    thenExpr: m?.[2] ?? "",
    elseExpr: m?.[3] ?? "",
  };
}

// -------- type chips ----------
const TYPE_CHIPS: Record<
  MappingType,
  { badge: "bronze" | "ink" | "silver"; short: string; long: string; icon: React.ReactNode }
> = {
  DIRECT_MAPPING: {
    badge: "silver",
    short: "Directo",
    long: "Asignación directa",
    icon: <ArrowRightToLine className="size-3" />,
  },
  TRANSFORMATION: {
    badge: "ink",
    short: "Transf.",
    long: "Transformación",
    icon: <Code2 className="size-3" />,
  },
  FUNCTION: {
    badge: "bronze",
    short: "Función",
    long: "Función",
    icon: <Sparkles className="size-3" />,
  },
};
