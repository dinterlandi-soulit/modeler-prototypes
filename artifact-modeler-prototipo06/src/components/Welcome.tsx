import { useRef, useState } from 'react';
import { FileUp, FilePlus2, Moon, Sun, TableProperties } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useProcessStore } from '@/store/process';
import { useUiStore } from '@/store/ui';
import { parseProcessJson } from '@/domain/importJson';
import { emptyProcess, emptyStep } from '@/domain/types';

export function Welcome() {
  const setProcess = useProcessStore((s) => s.setProcess);
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);

  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  function handleFile(file: File) {
    setError(null);
    file.text().then((txt) => {
      try {
        const proc = parseProcessJson(txt);
        setProcess(proc);
      } catch (e) {
        setError((e as Error).message);
      }
    });
  }

  function startEmpty() {
    const p = emptyProcess('Nuevo proceso');
    p.steps.push(emptyStep('silver', 'silver_step_1'));
    setProcess(p);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="flex items-center justify-between px-6 py-4 border-b border-border">
        <div className="flex items-center gap-2">
          <TableProperties className="h-5 w-5 text-primary" />
          <span className="font-semibold tracking-tight">Artifact Modeler</span>
          <span className="text-xs uppercase tracking-widest text-muted-foreground ml-2">
            Prototipo 06
          </span>
        </div>
        <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
      </header>

      <main className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight mb-2">
            Modelá el proceso. Generá el dbt.
          </h1>
          <p className="text-muted-foreground mb-10 text-base">
            Esta versión spreadsheet-first te deja editar mappings de Bronze → Silver → Gold
            como una planilla. Importá un <code className="bg-muted px-1 py-0.5 rounded">process.json</code>{' '}
            existente o empezá vacío.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              onClick={() => fileRef.current?.click()}
              className="group flex flex-col items-start gap-3 rounded-lg border border-border bg-card p-6 text-left hover:border-primary hover:bg-accent/40 transition-colors"
            >
              <FileUp className="h-6 w-6 text-primary" />
              <div>
                <div className="font-medium mb-1">Importar JSON</div>
                <div className="text-sm text-muted-foreground">
                  Cargar un process.json del repo o de un proceso existente.
                </div>
              </div>
            </button>

            <button
              onClick={startEmpty}
              className="group flex flex-col items-start gap-3 rounded-lg border border-border bg-card p-6 text-left hover:border-primary hover:bg-accent/40 transition-colors"
            >
              <FilePlus2 className="h-6 w-6 text-primary" />
              <div>
                <div className="font-medium mb-1">Empezar vacío</div>
                <div className="text-sm text-muted-foreground">
                  Proceso nuevo con un step de Silver listo para editar.
                </div>
              </div>
            </button>
          </div>

          {error && (
            <div className="mt-6 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = '';
            }}
          />
        </div>
      </main>
    </div>
  );
}
