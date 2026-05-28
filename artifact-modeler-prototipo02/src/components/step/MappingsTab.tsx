import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useProcessStore } from '@/state/store'
import type { BronzeStep, Layer, NonBronzeStep } from '@/types/process'
import { MappingDetail } from './MappingDetail'
import { MappingsList } from './MappingsList'

type StepLike = BronzeStep | NonBronzeStep

export function MappingsTab({
  step,
  layer,
}: {
  step: StepLike
  layer: Layer
}) {
  const addMapping = useProcessStore((s) => s.addMapping)
  const removeMapping = useProcessStore((s) => s.removeMapping)
  const insertMapping = useProcessStore((s) => s.insertMapping)

  const [selectedId, setSelectedId] = useState<number | null>(
    step.mappings[0]?.id ?? null,
  )

  // Si el selectedId desaparece (borrado), caer al primero disponible.
  useEffect(() => {
    if (selectedId !== null && !step.mappings.find((m) => m.id === selectedId)) {
      setSelectedId(step.mappings[0]?.id ?? null)
    }
  }, [step.mappings, selectedId])

  const handleAdd = () => {
    const newId = addMapping(layer, step.id)
    if (newId !== null) setSelectedId(newId)
  }

  const handleRemove = (mappingId: number) => {
    const idx = step.mappings.findIndex((m) => m.id === mappingId)
    if (idx === -1) return
    const snapshot = step.mappings[idx]!
    removeMapping(layer, step.id, mappingId)
    toast(`Mapping #${mappingId} borrado`, {
      action: {
        label: 'Deshacer',
        onClick: () => {
          insertMapping(layer, step.id, snapshot, idx)
          setSelectedId(mappingId)
        },
      },
      duration: 6000,
    })
  }

  const selectedMapping =
    step.mappings.find((m) => m.id === selectedId) ?? null

  return (
    <div className="grid h-full min-h-0 grid-cols-[260px_1fr]">
      <MappingsList
        layer={layer}
        stepId={step.id}
        mappings={step.mappings}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onAdd={handleAdd}
        onRemove={handleRemove}
      />
      <MappingDetail
        layer={layer}
        stepId={step.id}
        mapping={selectedMapping}
      />
    </div>
  )
}
