import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Copy, Check } from 'lucide-react';
import { useUiStore } from '@/store/ui';
import { useProcessStore } from '@/store/process';
import { Button } from '@/components/ui/button';
import { stepToSql } from '@/lib/generate';
import { highlightTo } from '@/lib/shiki';
import { cn } from '@/lib/utils';

export function SqlPanel() {
  const setOpen = useUiStore((s) => s.setSqlPanelOpen);
  const sqlPanelWidth = useUiStore((s) => s.sqlPanelWidth);
  const setSqlPanelWidth = useUiStore((s) => s.setSqlPanelWidth);
  const theme = useUiStore((s) => s.theme);

  const proc = useProcessStore((s) => s.proc);
  const activeStepId = useProcessStore((s) => s.activeStepId);
  const step = proc?.steps.find((s) => s.id === activeStepId);

  const sql = useMemo(() => (step ? stepToSql(step) : ''), [step]);
  const lang = step?.stage === 'bronze' ? 'yaml' : 'sql';
  const [html, setHtml] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Resize handle
  const resizeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = resizeRef.current;
    if (!el) return;
    let startX = 0;
    let startWidth = sqlPanelWidth;
    function onDown(e: MouseEvent) {
      startX = e.clientX;
      startWidth = sqlPanelWidth;
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
      e.preventDefault();
    }
    function onMove(e: MouseEvent) {
      const delta = startX - e.clientX;
      setSqlPanelWidth(startWidth + delta);
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }
    el.addEventListener('mousedown', onDown);
    return () => el.removeEventListener('mousedown', onDown);
  }, [sqlPanelWidth, setSqlPanelWidth]);

  useEffect(() => {
    let cancelled = false;
    setHtml(null);
    if (!sql) return;
    highlightTo(sql, lang === 'yaml' ? 'yaml' : 'sql', theme === 'dark' ? 'github-dark' : 'github-light')
      .then((h) => {
        if (!cancelled) setHtml(h);
      })
      .catch(() => {
        if (!cancelled) setHtml(null);
      });
    return () => {
      cancelled = true;
    };
  }, [sql, lang, theme]);

  function copy() {
    if (!sql) return;
    navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <>
      <div
        ref={resizeRef}
        className="absolute left-[-3px] top-0 bottom-0 w-1.5 cursor-ew-resize hover:bg-primary/20 z-10"
        title="Arrastrar para redimensionar"
      />
      <div className="flex items-center justify-between h-9 px-3 border-b border-border bg-card/40 shrink-0">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-muted-foreground">
          {lang === 'yaml' ? 'sources.yml preview' : 'SQL preview'}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={copy} title="Copiar">
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setOpen(false)} title="Cerrar panel">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-3 text-xs">
        {step ? (
          html ? (
            <div className={cn('shiki-wrap text-[12px] leading-5')} dangerouslySetInnerHTML={{ __html: html }} />
          ) : (
            <pre className="font-mono whitespace-pre-wrap text-foreground/80">{sql}</pre>
          )
        ) : (
          <div className="text-muted-foreground text-sm">Sin step seleccionado.</div>
        )}
      </div>
    </>
  );
}
