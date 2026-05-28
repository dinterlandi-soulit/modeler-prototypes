import { useRef } from 'react';
import {
  Download,
  Moon,
  Sun,
  TableProperties,
  Undo2,
  Redo2,
  Code2,
  Home,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useProcessStore } from '@/store/process';
import { useUiStore } from '@/store/ui';
import { parseProcessJson } from '@/domain/importJson';
import { downloadBlob, exportProcessZip } from '@/lib/export';

export function Header() {
  const proc = useProcessStore((s) => s.proc);
  const setProcess = useProcessStore((s) => s.setProcess);
  const undo = useProcessStore((s) => s.undo);
  const redo = useProcessStore((s) => s.redo);
  const canUndo = useProcessStore((s) => s.canUndo());
  const canRedo = useProcessStore((s) => s.canRedo());
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const toggleSql = useUiStore((s) => s.toggleSqlPanel);
  const sqlOpen = useUiStore((s) => s.sqlPanelOpen);

  const fileRef = useRef<HTMLInputElement>(null);

  function handleImport(file: File) {
    file.text().then((txt) => {
      try {
        setProcess(parseProcessJson(txt));
      } catch (e) {
        alert('JSON inválido: ' + (e as Error).message);
      }
    });
  }

  async function doExport() {
    if (!proc) return;
    try {
      const { blob, filename } = await exportProcessZip(proc);
      downloadBlob(blob, filename);
    } catch (e) {
      alert('Error al exportar: ' + (e as Error).message);
    }
  }

  function backToWelcome() {
    if (confirm('Volver al inicio? Vas a perder el estado actual no exportado.')) {
      setProcess(null);
    }
  }

  return (
    <header className="flex items-center justify-between px-4 h-12 border-b border-border bg-card">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={backToWelcome}
          className="flex items-center gap-2 hover:opacity-80"
          title="Volver al inicio"
        >
          <TableProperties className="h-4 w-4 text-primary" />
          <span className="font-semibold text-sm tracking-tight">Artifact Modeler</span>
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Proto 06
          </span>
        </button>
        <span className="text-muted-foreground">/</span>
        <span className="text-sm font-medium truncate">{proc?.name}</span>
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={undo}
          disabled={!canUndo}
          title="Deshacer (Ctrl+Z)"
        >
          <Undo2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={redo}
          disabled={!canRedo}
          title="Rehacer (Ctrl+Y)"
        >
          <Redo2 className="h-4 w-4" />
        </Button>
        <div className="w-px h-5 bg-border mx-1" />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => fileRef.current?.click()}
          title="Importar JSON"
        >
          <Upload className="h-4 w-4" />
          <span className="hidden md:inline">Importar</span>
        </Button>
        <Button variant="ghost" size="sm" onClick={doExport} title="Exportar artefactos dbt">
          <Download className="h-4 w-4" />
          <span className="hidden md:inline">Exportar</span>
        </Button>
        <div className="w-px h-5 bg-border mx-1" />
        <Button
          variant={sqlOpen ? 'secondary' : 'ghost'}
          size="icon"
          onClick={toggleSql}
          title="Mostrar/ocultar panel de SQL"
        >
          <Code2 className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={toggleTheme} title="Cambiar tema">
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
        <Button variant="ghost" size="icon" onClick={backToWelcome} title="Inicio">
          <Home className="h-4 w-4" />
        </Button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleImport(f);
          e.target.value = '';
        }}
      />
    </header>
  );
}
