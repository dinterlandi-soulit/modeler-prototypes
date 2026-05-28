import { useEffect } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useProcessStore } from "@/store/process-store";
import { ProcessHeader } from "./process-header";
import { NotebookView } from "./notebook-view";
import { StepIndex } from "./step-index";
import { LAYERS, type Layer, LAYER_LABEL } from "@/types/process";

export function ProcessWorkspace() {
  const process = useProcessStore((s) => s.process)!;
  const activeLayer = useProcessStore((s) => s.activeLayer);
  const setLayer = useProcessStore((s) => s.setLayer);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "1") {
        e.preventDefault();
        setLayer("bronze");
      } else if ((e.ctrlKey || e.metaKey) && e.key === "2") {
        e.preventDefault();
        setLayer("silver");
      } else if ((e.ctrlKey || e.metaKey) && e.key === "3") {
        e.preventDefault();
        setLayer("gold");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setLayer]);

  return (
    <Tabs
      value={activeLayer}
      onValueChange={(v) => setLayer(v as Layer)}
    >
      <div className="mx-auto max-w-[1280px] px-8 pt-10">
        <ProcessHeader />
      </div>

      {/* Sticky tab-bar full-bleed: el bg y border se extienden a todo el viewport. */}
      <div className="sticky top-14 z-30 mt-12 bg-paper/85 backdrop-blur-md border-b border-line">
        <div className="mx-auto max-w-[1280px] px-8">
          <TabsList className="px-1 border-b-0">
            {LAYERS.map((layer) => {
              const count = process.stages[layer].length;
              return (
                <TabsTrigger key={layer} value={layer}>
                  <span className="inline-flex items-center gap-2">
                    <span
                      className={`size-1.5 rounded-full ${
                        layer === "bronze"
                          ? "bg-bronze"
                          : layer === "silver"
                            ? "bg-silver"
                            : "bg-gold"
                      }`}
                    />
                    {LAYER_LABEL[layer]}
                    <Badge variant="outline" className="ml-1 normal-case">
                      {count}
                    </Badge>
                  </span>
                </TabsTrigger>
              );
            })}
            <span className="ml-auto label-eyebrow text-muted-foreground/70 pb-3">
              ⌘1 / ⌘2 / ⌘3
            </span>
          </TabsList>
        </div>
      </div>

      <div className="mx-auto max-w-[1280px] px-8 pb-24">
        {LAYERS.map((layer) => (
          <TabsContent key={layer} value={layer} className="mt-8">
            <NotebookView layer={layer} />
          </TabsContent>
        ))}
      </div>

      <StepIndex />
    </Tabs>
  );
}
