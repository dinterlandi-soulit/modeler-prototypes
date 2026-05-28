import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useProcessStore } from '@/state/store'
import type {
  BronzeStep,
  Layer,
  NonBronzeStep,
} from '@/types/process'
import { BeforeTab } from './BeforeTab'
import { DestinationTab } from './DestinationTab'
import { DocOrigenTab } from './DocOrigenTab'
import { MappingsTab } from './MappingsTab'
import { PreviewPane } from './PreviewPane'
import { BronzeSourceTab, NonBronzeSourceTab } from './SourceTab'

const LAYER_LABEL: Record<Layer, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
}

export default function StepModal() {
  const selected = useProcessStore((s) => s.selected)
  const selectStep = useProcessStore((s) => s.selectStep)

  const step = useProcessStore((s) => {
    if (!s.selected) return null
    return (
      s.process.stages[s.selected.layer].find(
        (x) => x.id === s.selected!.id,
      ) ?? null
    )
  })

  if (!selected || !step) return null
  const { layer } = selected
  const isBronze = layer === 'bronze'

  const title = step.destination.table || 'Step sin nombre'

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) selectStep(null)
      }}
    >
      <DialogContent className="flex h-[95vh] w-[95vw] max-w-[95vw] flex-col gap-0 p-0 sm:max-w-[95vw]">
        <header className="flex items-center gap-3 border-b px-6 py-4">
          <DialogTitle className="text-base font-medium">{title}</DialogTitle>
          <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            {LAYER_LABEL[layer]}
          </span>
          {step.destination.schema ? (
            <span className="text-xs text-muted-foreground">
              {step.destination.schema}
              {step.destination.table ? `.${step.destination.table}` : ''}
            </span>
          ) : null}
        </header>

        <Tabs
          defaultValue={isBronze ? 'docOrigen' : 'source'}
          className="flex min-h-0 flex-1 flex-col gap-0"
        >
          <div className="border-b px-4">
            <TabsList className="bg-transparent p-0">
              {isBronze ? (
                <TabsTrigger value="docOrigen">
                  Documentación origen
                </TabsTrigger>
              ) : null}
              <TabsTrigger value="source">Source</TabsTrigger>
              <TabsTrigger value="destination">Destination</TabsTrigger>
              <TabsTrigger value="mappings">
                Mappings
                <span className="ml-1.5 text-[10px] text-muted-foreground">
                  {step.mappings.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="before">
                Before
                <span className="ml-1.5 text-[10px] text-muted-foreground">
                  {step.before.length}
                </span>
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-[1fr_minmax(0,420px)]">
            <div className="flex min-h-0 flex-col">
              <TabsContent
                value="source"
                className="min-h-0 overflow-auto p-6"
              >
                {isBronze ? (
                  <BronzeSourceTab step={step as BronzeStep} />
                ) : (
                  <NonBronzeSourceTab
                    step={step as NonBronzeStep}
                    layer={layer as 'silver' | 'gold'}
                  />
                )}
              </TabsContent>
              {isBronze ? (
                <TabsContent
                  value="docOrigen"
                  className="min-h-0 overflow-auto p-6"
                >
                  <DocOrigenTab step={step as BronzeStep} />
                </TabsContent>
              ) : null}
              <TabsContent
                value="destination"
                className="min-h-0 overflow-auto p-6"
              >
                <DestinationTab step={step} layer={layer} />
              </TabsContent>
              <TabsContent value="mappings" className="min-h-0 overflow-hidden">
                <MappingsTab step={step} layer={layer} />
              </TabsContent>
              <TabsContent
                value="before"
                className="min-h-0 overflow-auto p-6"
              >
                <BeforeTab step={step} layer={layer} />
              </TabsContent>
            </div>

            <PreviewPane step={step} layer={layer} />
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
