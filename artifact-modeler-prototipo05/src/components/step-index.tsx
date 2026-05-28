import { useEffect, useState } from "react";
import { useProcessStore } from "@/store/process-store";
import { cn, pad2 } from "@/lib/utils";

export function StepIndex() {
  const process = useProcessStore((s) => s.process);
  const activeLayer = useProcessStore((s) => s.activeLayer);
  const steps = process?.stages[activeLayer] ?? [];
  const [activeId, setActiveId] = useState<number | null>(null);

  // Calcula el step "activo" como aquél cuyo article contiene la línea sensora
  // ubicada justo debajo de los sticky bars (≈ 120px del top del viewport).
  useEffect(() => {
    const layer = activeLayer;
    if (steps.length === 0) {
      setActiveId(null);
      return;
    }

    const SENSOR_Y = 120;
    let rafId: number | null = null;

    function checkActive() {
      rafId = null;
      let chosen: number | null = null;

      // El step activo es el primero cuyo article está cruzando la línea sensora.
      for (const step of steps) {
        const el = document.getElementById(`step-${layer}-${step.id}`);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= SENSOR_Y && rect.bottom > SENSOR_Y) {
          chosen = step.id;
          break;
        }
      }

      // Fallback: arriba de todos → primero; abajo de todos → último.
      if (chosen === null) {
        const firstEl = document.getElementById(
          `step-${layer}-${steps[0].id}`
        );
        const firstRect = firstEl?.getBoundingClientRect();
        if (firstRect && firstRect.top > SENSOR_Y) {
          chosen = steps[0].id;
        } else {
          chosen = steps[steps.length - 1].id;
        }
      }
      setActiveId(chosen);
    }

    function onScrollOrResize() {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(checkActive);
    }

    // Cálculo inicial — diferido un frame para que el DOM esté montado.
    rafId = requestAnimationFrame(checkActive);
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [steps, activeLayer]);

  function scrollTo(id: number) {
    const el = document.getElementById(`step-${activeLayer}-${id}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (steps.length <= 1) return null;

  return (
    <aside
      aria-label="Índice de steps"
      className="
        hidden md:block
        fixed top-[8.5rem] left-3 z-40
        w-60
        bg-paper/95 backdrop-blur-md
        border border-line rounded-md
        py-3
        shadow-[0_10px_28px_-14px_hsl(var(--ink)/0.22)]
        max-h-[calc(100vh-10rem)] overflow-y-auto scrollbar-clean
      "
    >
      <div className="label-eyebrow px-3 mb-2 text-muted-foreground/80 flex items-center justify-between">
        <span>Steps · {activeLayer}</span>
        <span className="num-display text-2xs text-muted-foreground/50">
          {steps.length}
        </span>
      </div>
      <ol className="border-l border-line ml-3 mr-2 space-y-px">
        {steps.map((step) => {
          const isActive = activeId === step.id;
          const schema = step.destination.schema || "?";
          const table = step.destination.table || "?";
          return (
            <li key={step.id} className="relative">
              {isActive && (
                <span className="absolute -left-px top-1 bottom-1 w-px bg-ink" />
              )}
              <button
                onClick={() => scrollTo(step.id)}
                title={`${schema}.${table}`}
                className={cn(
                  "w-full text-left flex items-start gap-2.5 pl-3 pr-2 py-1.5 transition-colors rounded-r-sm",
                  isActive
                    ? "text-ink"
                    : "text-muted-foreground hover:text-ink hover:bg-muted/50"
                )}
              >
                <span
                  className={cn(
                    "num-display text-xs tabular-nums shrink-0 leading-none pt-0.5",
                    isActive ? "text-ink/70" : "text-muted-foreground/50"
                  )}
                >
                  {pad2(step.id)}
                </span>
                <span className="flex flex-col min-w-0 leading-tight">
                  <span
                    className={cn(
                      "mono text-[10px] tracking-tight truncate",
                      isActive
                        ? "text-muted-foreground"
                        : "text-muted-foreground/60"
                    )}
                  >
                    {schema}
                  </span>
                  <span
                    className={cn(
                      "mono text-xs truncate",
                      isActive ? "text-ink font-medium" : ""
                    )}
                  >
                    {table}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
