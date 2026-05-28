import { Suspense, lazy, useEffect } from 'react';
import { Header } from './Header';
import { StepTabs } from './StepTabs';
import { StepView } from './StepView';
import { useProcessStore } from '@/store/process';
import { useUiStore } from '@/store/ui';

// SqlPanel + Shiki es ~3MB de bundle (highlighter + grammars). Lazy-load para
// no bloquear el primer paint de la app.
const SqlPanel = lazy(() => import('./SqlPanel').then((m) => ({ default: m.SqlPanel })));

export function Workspace() {
  const proc = useProcessStore((s) => s.proc);
  const activeStepId = useProcessStore((s) => s.activeStepId);
  const setActiveStep = useProcessStore((s) => s.setActiveStep);
  const undo = useProcessStore((s) => s.undo);
  const redo = useProcessStore((s) => s.redo);
  const sqlOpen = useUiStore((s) => s.sqlPanelOpen);
  const sqlWidth = useUiStore((s) => s.sqlPanelWidth);

  // Si el step activo dejó de existir, seleccionar el primero.
  useEffect(() => {
    if (!proc) return;
    if (!activeStepId || !proc.steps.find((s) => s.id === activeStepId)) {
      setActiveStep(proc.steps[0]?.id ?? null);
    }
  }, [proc, activeStepId, setActiveStep]);

  // Atajos de teclado globales: Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tgt = e.target as HTMLElement | null;
      const inField =
        tgt &&
        (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.isContentEditable);
      if (inField) return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        ((e.shiftKey && e.key.toLowerCase() === 'z') || e.key.toLowerCase() === 'y')
      ) {
        e.preventDefault();
        redo();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  if (!proc) return null;

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div className="flex-1 overflow-hidden">
            <StepView />
          </div>
          <StepTabs />
        </div>
        {sqlOpen && (
          <aside
            className="relative border-l border-border bg-card flex flex-col overflow-hidden"
            style={{ width: sqlWidth }}
          >
            <Suspense
              fallback={
                <div className="flex-1 flex items-center justify-center text-xs text-muted-foreground">
                  Cargando highlighter…
                </div>
              }
            >
              <SqlPanel />
            </Suspense>
          </aside>
        )}
      </div>
    </div>
  );
}
