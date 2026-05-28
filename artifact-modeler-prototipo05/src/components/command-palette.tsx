import { create } from "zustand";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
} from "@/components/ui/command";
import { useProcessStore } from "@/store/process-store";
import {
  type Layer,
  type BronzeStep,
  type SilverGoldStep,
} from "@/types/process";

type PickResult = { schema: string; table: string };

type Options = {
  forLayer: Layer;
  onPick: (sel: PickResult) => void;
};

type PaletteState = {
  open: boolean;
  options: Options | null;
  show: (opts: Options) => void;
  hide: () => void;
};

const usePalette = create<PaletteState>((set) => ({
  open: false,
  options: null,
  show: (opts) => set({ open: true, options: opts }),
  hide: () => set({ open: false, options: null }),
}));

export function useCommandPalette() {
  return usePalette((s) => s.show);
}

export function CommandPalette() {
  const open = usePalette((s) => s.open);
  const options = usePalette((s) => s.options);
  const hide = usePalette((s) => s.hide);

  const process = useProcessStore((s) => s.process);
  const setLayer = useProcessStore((s) => s.setLayer);
  const [query, setQuery] = useState("");

  // global Cmd+K
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (process) {
          usePalette.getState().show({
            forLayer: "silver",
            onPick: () => {}, // default no-op; comando palette global
          });
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [process]);

  const upstreamTables = useMemo(() => {
    if (!process || !options) return [];
    return collectUpstream(process, options.forLayer);
  }, [process, options]);

  if (!process || !options) {
    // Aún así renderizamos el wrapper para el atajo
    return (
      <CommandDialog open={open} onOpenChange={(v) => !v && hide()}>
        <CommandInput placeholder="Buscar..." />
        <CommandList>
          <CommandEmpty>Cargá un proceso primero.</CommandEmpty>
        </CommandList>
      </CommandDialog>
    );
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          hide();
          setQuery("");
        }
      }}
    >
      <CommandInput
        placeholder="Buscar tabla o campo upstream..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>Nada coincide con tu búsqueda.</CommandEmpty>

        {upstreamTables.length > 0 && (
          <CommandGroup heading="Tablas upstream">
            {upstreamTables.map((t) => (
              <CommandItem
                key={`${t.layer}:${t.schema}.${t.table}`}
                value={`${t.schema}.${t.table} ${t.layer} ${t.fields.join(" ")}`}
                onSelect={() => {
                  options.onPick({ schema: t.schema, table: t.table });
                  hide();
                  setQuery("");
                }}
              >
                <span
                  className={`layer-chip layer-chip--${t.layer} mr-2`}
                >
                  {t.layer}
                </span>
                <span className="mono text-sm">
                  {t.schema}.<span className="text-ink">{t.table}</span>
                </span>
                <CommandShortcut>{t.fields.length} cols</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        <CommandGroup heading="Navegar">
          <CommandItem
            value="ir bronze"
            onSelect={() => {
              setLayer("bronze");
              hide();
            }}
          >
            <ArrowRight />
            Ir a Bronze
            <CommandShortcut>⌘1</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="ir silver"
            onSelect={() => {
              setLayer("silver");
              hide();
            }}
          >
            <ArrowRight />
            Ir a Silver
            <CommandShortcut>⌘2</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="ir gold"
            onSelect={() => {
              setLayer("gold");
              hide();
            }}
          >
            <ArrowRight />
            Ir a Gold
            <CommandShortcut>⌘3</CommandShortcut>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

type UpstreamTable = {
  layer: Layer;
  schema: string;
  table: string;
  fields: string[];
};

function collectUpstream(
  process: ReturnType<typeof useProcessStore.getState>["process"],
  forLayer: Layer
): UpstreamTable[] {
  if (!process) return [];
  const out: UpstreamTable[] = [];
  const allowed: Layer[] =
    forLayer === "silver"
      ? ["bronze"]
      : forLayer === "gold"
        ? ["bronze", "silver"]
        : []; // bronze no tiene upstream

  for (const l of allowed) {
    const steps = process.stages[l] as Array<BronzeStep | SilverGoldStep>;
    for (const s of steps) {
      out.push({
        layer: l,
        schema: s.destination.schema,
        table: s.destination.table,
        fields: s.mappings.map((m) => m.destination.field),
      });
    }
  }
  return out;
}
