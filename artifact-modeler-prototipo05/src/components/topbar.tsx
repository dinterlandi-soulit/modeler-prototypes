import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  Check,
  Download,
  FileJson,
  FilePlus2,
  Upload,
  MoreHorizontal,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ThemeToggle } from "./theme-toggle";
import { useProcessStore } from "@/store/process-store";
import {
  exportAndDownload,
  downloadProcessJson,
  readJsonFile,
} from "@/lib/import-export";

function useAutosaveLabel(lastSavedAt: number | null) {
  if (!lastSavedAt) return "Sin cambios";
  const diff = Math.round((Date.now() - lastSavedAt) / 1000);
  if (diff < 5) return "Guardado";
  if (diff < 60) return `Guardado hace ${diff}s`;
  return `Guardado hace ${Math.round(diff / 60)} min`;
}

export function TopBar() {
  const process = useProcessStore((s) => s.process);
  const lastSavedAt = useProcessStore((s) => s.lastSavedAt);
  const updateProcessMeta = useProcessStore((s) => s.updateProcessMeta);
  const loadProcess = useProcessStore((s) => s.loadProcess);
  const clearProcess = useProcessStore((s) => s.clearProcess);
  const newEmpty = useProcessStore((s) => s.newEmpty);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [nameDraft, setNameDraft] = useState<string | null>(null);

  async function handleImportPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const json = await readJsonFile(file);
      loadProcess(json as never);
      toast.success("Proceso importado", { description: file.name });
    } catch (err) {
      toast.error("No pude importar el JSON", {
        description: err instanceof Error ? err.message : String(err),
      });
    }
    e.target.value = "";
  }

  async function handleExport() {
    if (!process) return;
    try {
      await exportAndDownload(process);
      toast.success("Artefactos dbt exportados", {
        description: `${process.name}.zip`,
      });
    } catch (err) {
      toast.error("Error al exportar", {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return (
    <header className="sticky top-0 z-40 bg-paper/85 backdrop-blur-md border-b border-line">
      <div className="mx-auto max-w-[1280px] px-8 h-14 flex items-center gap-4">
        <div className="flex items-center gap-2 shrink-0">
          <div className="size-6 rounded-sm bg-ink grid place-items-center">
            <span className="font-mono text-2xs text-paper tracking-tighter">
              AM
            </span>
          </div>
          <span className="label-eyebrow text-ink/80">Artifact&nbsp;Modeler</span>
          <span className="label-eyebrow text-muted-foreground">/ p05</span>
        </div>

        <div className="flex-1 flex items-center justify-center">
          {process ? (
            <div className="flex items-center gap-3 max-w-md w-full">
              {nameDraft !== null ? (
                <Input
                  autoFocus
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onBlur={() => {
                    if (nameDraft.trim())
                      updateProcessMeta({ name: nameDraft.trim() });
                    setNameDraft(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                    if (e.key === "Escape") setNameDraft(null);
                  }}
                  className="h-8 text-sm font-medium text-center"
                />
              ) : (
                <button
                  className="text-sm font-medium text-ink hover:bg-muted/60 rounded-sm px-2 py-1 transition-colors"
                  onClick={() => setNameDraft(process.name)}
                  title="Click para renombrar"
                >
                  {process.name}
                </button>
              )}
              <SaveStatus lastSavedAt={lastSavedAt} />
            </div>
          ) : (
            <span className="label-eyebrow text-muted-foreground">
              Sin proceso cargado
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleImportPick}
          />
          <TooltipProvider delayDuration={250}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Importar"
                >
                  <Upload />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Importar JSON</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <Button
            variant="default"
            size="sm"
            disabled={!process}
            onClick={handleExport}
          >
            <Download />
            Exportar
          </Button>

          <ThemeToggle />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Más acciones">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[200px]">
              <DropdownMenuItem onSelect={() => newEmpty()}>
                <FilePlus2 />
                Nuevo proceso vacío
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!process}
                onSelect={() => process && downloadProcessJson(process)}
              >
                <FileJson />
                Descargar solo JSON
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={!process}
                onSelect={() => {
                  if (confirm("¿Descartar el proceso actual?")) clearProcess();
                }}
              >
                <Trash2 />
                Cerrar proceso
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

function SaveStatus({ lastSavedAt }: { lastSavedAt: number | null }) {
  const label = useAutosaveLabel(lastSavedAt);
  return (
    <span className="label-eyebrow text-muted-foreground inline-flex items-center gap-1.5 shrink-0">
      <Check className="size-3 text-success" />
      {label}
    </span>
  );
}
