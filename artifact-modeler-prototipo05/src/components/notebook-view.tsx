import { Plus } from "lucide-react";
import { useProcessStore } from "@/store/process-store";
import { type Layer } from "@/types/process";
import { Button } from "@/components/ui/button";
import { StepCell } from "./step-cell";

export function NotebookView({ layer }: { layer: Layer }) {
  const steps = useProcessStore((s) => s.process?.stages[layer] ?? []);
  const addStep = useProcessStore((s) => s.addStep);

  return (
    <div className="space-y-16">
      {steps.length === 0 && (
        <div className="border border-dashed border-line-strong rounded-md py-20 px-8 text-center bg-paper/40">
          <div className="num-display text-5xl text-ink/15 mb-3">00</div>
          <h3 className="text-base font-semibold text-ink mb-1">
            Esta capa todavía no tiene steps
          </h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
            Agreg&aacute; el primer step para empezar a modelar transformaciones.
          </p>
          <Button onClick={() => addStep(layer)}>
            <Plus />
            Agregar primer step
          </Button>
        </div>
      )}

      {steps.map((step, idx) => (
        <StepCell key={step.id} layer={layer} stepId={step.id} index={idx} />
      ))}

      {steps.length > 0 && (
        <div className="flex justify-center pt-2">
          <Button onClick={() => addStep(layer)} variant="outline" size="sm">
            <Plus />
            Agregar otro step
          </Button>
        </div>
      )}
    </div>
  );
}
