import { useRef } from "react";
import { toast } from "sonner";
import { Upload, FilePlus2, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProcessStore } from "@/store/process-store";
import { readJsonFile } from "@/lib/import-export";
import examplePayload from "@/data/example-process.json";

export function EmptyState() {
  const fileRef = useRef<HTMLInputElement>(null);
  const loadProcess = useProcessStore((s) => s.loadProcess);
  const newEmpty = useProcessStore((s) => s.newEmpty);

  async function handlePick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const json = await readJsonFile(f);
      loadProcess(json as never);
      toast.success("Proceso importado", { description: f.name });
    } catch (err) {
      toast.error("No pude leer el JSON", {
        description: err instanceof Error ? err.message : String(err),
      });
    }
    e.target.value = "";
  }

  function loadExample() {
    try {
      loadProcess(examplePayload as never);
      toast.success("Ejemplo cargado: Clientes Empresas");
    } catch (err) {
      toast.error("Error cargando ejemplo", {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return (
    <div className="relative min-h-[calc(100vh-3.5rem)] bg-paper">
      {/* dot grid texture */}
      <div
        className="absolute inset-0 bg-dotgrid opacity-30 pointer-events-none"
        style={{ maskImage: "radial-gradient(circle at 50% 35%, black 0%, transparent 70%)" }}
      />

      <div className="relative mx-auto max-w-[1100px] px-8 pt-24 pb-16">
        <div className="grid grid-cols-12 gap-8">
          {/* HERO column */}
          <div className="col-span-12 md:col-span-7 animate-fade-up">
            <div className="label-eyebrow mb-6 inline-flex items-center gap-2">
              <span className="inline-block size-1.5 rounded-full bg-ink" />
              Prototipo 05 · Banco Galicia
            </div>
            <h1 className="font-serif text-[58px] leading-[1.02] tracking-tightest text-balance text-ink">
              Modelá tus pipelines{" "}
              <span className="italic font-normal text-muted-foreground">dbt</span>
              <br />
              desde una sola página.
            </h1>
            <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground max-w-md text-balance">
              Reemplaz&aacute; el Excel y el script Python. Defin&iacute; las
              capas <span className="text-ink">Bronze, Silver y Gold</span> en
              un notebook, ver&eacute;s el SQL y los YAML que dbt va a recibir,
              en vivo.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-3">
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handlePick}
              />
              <Button onClick={() => fileRef.current?.click()} size="lg">
                <Upload />
                Importar process.json
              </Button>
              <Button onClick={() => newEmpty()} variant="outline" size="lg">
                <FilePlus2 />
                Proceso vacío
              </Button>
              <Button onClick={loadExample} variant="ghost" size="lg">
                <Sparkles />
                Cargar ejemplo
                <ArrowRight className="opacity-60" />
              </Button>
            </div>
          </div>

          {/* SIDE: editorial info-card */}
          <aside className="col-span-12 md:col-span-5 md:pl-6 md:border-l md:border-line animate-fade-up [animation-delay:120ms]">
            <div className="space-y-6 max-w-sm">
              <div>
                <div className="label-eyebrow mb-2">El recorrido</div>
                <ol className="space-y-3">
                  <Step
                    n={1}
                    title="Bronze"
                    body="Declar&aacute; fuentes externas (archivos, DBs) con sus campos y formato."
                    chip="bronze"
                  />
                  <Step
                    n={2}
                    title="Silver"
                    body="Limpiá y conformá: traduc&iacute; transformaciones en español a SQL real."
                    chip="silver"
                  />
                  <Step
                    n={3}
                    title="Gold"
                    body="Modelos finales (facts y dimensions). Listo para dbt run."
                    chip="gold"
                  />
                </ol>
              </div>

              <div className="border-t border-line pt-5 text-xs text-muted-foreground space-y-1.5">
                <div className="flex justify-between">
                  <span>Persistencia</span>
                  <span className="text-ink/80 mono">localStorage</span>
                </div>
                <div className="flex justify-between">
                  <span>Output</span>
                  <span className="text-ink/80 mono">dbt artifacts · ZIP</span>
                </div>
                <div className="flex justify-between">
                  <span>Atajo</span>
                  <span className="text-ink/80 mono">⌘K · pickear fuente</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Step({
  n,
  title,
  body,
  chip,
}: {
  n: number;
  title: string;
  body: string;
  chip: "bronze" | "silver" | "gold";
}) {
  return (
    <li className="flex gap-4 items-start">
      <span className="num-display text-3xl text-ink/30 -mt-1.5 w-8 shrink-0">
        0{n}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className={`layer-chip layer-chip--${chip}`}>{title}</span>
        </div>
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          {body}
        </p>
      </div>
    </li>
  );
}
